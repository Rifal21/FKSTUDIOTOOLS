//! Bagian yang dipakai semua tool desktop: hasil, pembatalan, progres, dan validasi jalur.
//!
//! Jalur file selalu datang dari dialog pilih-file di sisi antarmuka. Setiap perintah
//! tetap memvalidasi jalurnya sendiri: harus file biasa, ekstensinya dikenal, dan hasil
//! tidak boleh menimpa file lain.

use crate::engines::{display_name, find_engine, install_hint};
use serde::Serialize;
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, LazyLock, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter};

/// Pesan yang dikenali antarmuka sebagai pembatalan oleh pengguna, bukan kegagalan.
pub const CANCELLED: &str = "Proses dibatalkan.";

#[derive(Serialize, Debug)]
pub struct OutputItem {
    pub path: String,
    pub bytes_in: u64,
    pub bytes_out: u64,
}

#[derive(Serialize, Debug)]
pub struct ItemError {
    pub input: String,
    pub message: String,
}

/// Hasil semua tool: satu file untuk tool tunggal, banyak untuk tool batch.
#[derive(Serialize, Debug, Default)]
pub struct JobResult {
    pub outputs: Vec<OutputItem>,
    pub errors: Vec<ItemError>,
    /// Catatan untuk pengguna yang bukan galat, mis. "berkas ini diperbaiki".
    pub notes: Vec<String>,
}

static JOBS: LazyLock<Mutex<HashMap<String, Arc<AtomicBool>>>> =
    LazyLock::new(|| Mutex::new(HashMap::new()));

#[derive(Serialize, Clone)]
struct Progress<'a> {
    id: &'a str,
    percent: f64,
}

/// Konteks satu pekerjaan: id untuk progres dan pembatalan. Terdaftar selama hidup.
pub struct Ctx {
    app: Option<AppHandle>,
    id: Option<String>,
    cancel: Arc<AtomicBool>,
}

impl Ctx {
    pub fn new(app: AppHandle, id: Option<String>) -> Self {
        let cancel = Arc::new(AtomicBool::new(false));
        if let Some(id) = &id {
            JOBS.lock().unwrap().insert(id.clone(), cancel.clone());
        }
        Self { app: Some(app), id, cancel }
    }

    /// Tanpa jendela, untuk tes.
    #[cfg(test)]
    pub fn detached() -> Self {
        Self { app: None, id: None, cancel: Arc::new(AtomicBool::new(false)) }
    }

    pub fn cancel_flag(&self) -> Arc<AtomicBool> {
        self.cancel.clone()
    }

    pub fn is_cancelled(&self) -> bool {
        self.cancel.load(Ordering::Relaxed)
    }

    /// Kirim persentase 0-100 ke antarmuka.
    pub fn progress(&self, percent: f64) {
        if let (Some(app), Some(id)) = (&self.app, &self.id) {
            let _ = app.emit("job-progress", Progress { id, percent: percent.clamp(0.0, 100.0) });
        }
    }

    /// Pengirim progres yang bisa dipindah ke thread lain (untuk keluaran ffmpeg).
    pub fn progress_sender(&self) -> impl Fn(f64) + Send + 'static {
        let app = self.app.clone();
        let id = self.id.clone();
        move |percent: f64| {
            if let (Some(app), Some(id)) = (&app, &id) {
                let _ = app.emit("job-progress", Progress { id, percent: percent.clamp(0.0, 100.0) });
            }
        }
    }
}

impl Drop for Ctx {
    fn drop(&mut self) {
        if let Some(id) = &self.id {
            JOBS.lock().unwrap().remove(id);
        }
    }
}

#[tauri::command]
pub fn cancel_job(id: String) {
    if let Some(flag) = JOBS.lock().unwrap().get(&id) {
        flag.store(true, Ordering::Relaxed);
    }
}

pub fn require(id: &str) -> Result<PathBuf, String> {
    find_engine(id).ok_or_else(|| {
        format!(
            "{} belum terpasang di komputer ini. Pasang paketnya, lalu coba lagi: {}",
            display_name(id),
            install_hint(id)
        )
    })
}

/// Program pendamping di folder yang sama dengan program utama, mis. `pdfimages` di samping `pdftoppm`.
pub fn require_sibling(id: &str, bin: &str) -> Result<PathBuf, String> {
    let main = require(id)?;
    main.parent()
        .map(|d| d.join(bin))
        .filter(|p| p.is_file())
        .ok_or_else(|| {
            format!(
                "{bin} tidak ditemukan di samping {}. Pasang ulang paketnya: {}",
                display_name(id),
                install_hint(id)
            )
        })
}

pub fn ext_of(p: &Path) -> String {
    p.extension().map(|e| e.to_string_lossy().to_lowercase()).unwrap_or_default()
}

pub fn check_input(path: &str, allowed: &[&str]) -> Result<PathBuf, String> {
    let p = Path::new(path);
    if !p.is_file() {
        return Err(format!("File tidak ditemukan: {path}"));
    }
    let ext = ext_of(p);
    if !allowed.contains(&ext.as_str()) {
        return Err(format!(
            "Format .{ext} tidak didukung. Yang bisa dipakai: {}.",
            allowed.iter().map(|e| format!(".{e}")).collect::<Vec<_>>().join(", ")
        ));
    }
    p.canonicalize().map_err(|e| format!("Jalur file tidak valid: {e}"))
}

pub fn check_output(input: &Path, output: &str, ext: &str) -> Result<PathBuf, String> {
    let out = PathBuf::from(output);
    if ext_of(&out) != ext {
        return Err(format!("Nama hasil harus berakhiran .{ext}."));
    }
    let name = out.file_name().ok_or("Nama file hasil kosong.")?.to_owned();
    let parent = out
        .parent()
        .filter(|p| !p.as_os_str().is_empty())
        .ok_or("Folder tujuan tidak jelas.")?;
    let parent = parent
        .canonicalize()
        .map_err(|_| format!("Folder tujuan tidak ada: {}", parent.display()))?;
    let resolved = parent.join(name);
    if resolved == input {
        return Err("Hasil tidak boleh menimpa file asal. Pilih nama atau folder lain.".into());
    }
    Ok(resolved)
}

pub fn check_dir(path: &str) -> Result<PathBuf, String> {
    let p = Path::new(path);
    if !p.is_dir() {
        return Err(format!("Folder tujuan tidak ada: {path}"));
    }
    p.canonicalize().map_err(|e| format!("Jalur folder tidak valid: {e}"))
}

/// Nama baru di dalam folder yang belum dipakai: nama.ext, nama-1.ext, nama-2.ext, ...
/// Hasil batch tidak pernah menimpa file yang sudah ada.
pub fn unique_path(dir: &Path, stem: &str, ext: &str) -> PathBuf {
    let first = dir.join(format!("{stem}.{ext}"));
    if !first.exists() {
        return first;
    }
    (1..)
        .map(|n| dir.join(format!("{stem}-{n}.{ext}")))
        .find(|p| !p.exists())
        .expect("rentang tak terbatas")
}

pub fn unique_dir(parent: &Path, name: &str) -> PathBuf {
    let first = parent.join(name);
    if !first.exists() {
        return first;
    }
    (1..)
        .map(|n| parent.join(format!("{name}-{n}")))
        .find(|p| !p.exists())
        .expect("rentang tak terbatas")
}

/// Folder sementara yang dihapus otomatis, juga saat proses gagal.
pub struct TempDir(PathBuf);

impl TempDir {
    pub fn new() -> Result<Self, String> {
        let nanos = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
        let dir = std::env::temp_dir().join(format!("fkstudio-{}-{nanos}", std::process::id()));
        fs::create_dir_all(&dir).map_err(|e| format!("Tidak bisa membuat folder sementara: {e}"))?;
        Ok(Self(dir))
    }
    pub fn path(&self) -> &Path {
        &self.0
    }
}

impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

pub fn file_len(p: &Path) -> u64 {
    fs::metadata(p).map(|m| m.len()).unwrap_or(0)
}

/// Salin hasil sementara ke tujuan akhir dan laporkan ukurannya.
pub fn finish(tmp_file: &Path, input: &Path, output: &Path) -> Result<OutputItem, String> {
    if !tmp_file.is_file() {
        return Err("Program selesai tetapi tidak menghasilkan file.".into());
    }
    fs::copy(tmp_file, output).map_err(|e| format!("Gagal menyimpan hasil: {e}"))?;
    Ok(OutputItem {
        path: output.display().to_string(),
        bytes_in: file_len(input),
        bytes_out: file_len(output),
    })
}

pub fn single(item: OutputItem) -> JobResult {
    JobResult { outputs: vec![item], ..Default::default() }
}

/// Potong keluaran galat program menjadi ekor yang layak ditampilkan.
pub fn tail(s: &str) -> String {
    let t = s.trim();
    let start = t.len().saturating_sub(400);
    let start = (start..=t.len()).find(|i| t.is_char_boundary(*i)).unwrap_or(t.len());
    t[start..].to_string()
}

/// Bungkus pekerjaan blocking agar tidak menahan UI.
pub async fn blocking<T, F>(f: F) -> Result<T, String>
where
    T: Send + 'static,
    F: FnOnce() -> Result<T, String> + Send + 'static,
{
    tauri::async_runtime::spawn_blocking(f)
        .await
        .map_err(|e| format!("Proses terhenti tiba-tiba: {e}"))?
}
