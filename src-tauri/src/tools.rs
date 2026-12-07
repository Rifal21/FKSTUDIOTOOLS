//! Tool khusus aplikasi desktop: memakai program yang sudah terpasang di sistem.
//!
//! Jalur file selalu datang dari dialog pilih-file di sisi antarmuka. Setiap perintah
//! tetap memvalidasi jalurnya sendiri: harus file biasa, ekstensinya dikenal, dan hasil
//! tidak boleh menimpa file asal.

use crate::engines::{display_name, find_engine, install_hint};
use crate::proc::run;
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

#[derive(Serialize, Debug)]
pub struct Converted {
    output: String,
    bytes_in: u64,
    bytes_out: u64,
}

const OFFICE_EXT: &[&str] = &[
    "doc", "docx", "odt", "rtf", "txt", "xls", "xlsx", "ods", "csv", "ppt", "pptx", "odp",
];
const PRESETS: &[&str] = &["screen", "ebook", "printer"];

fn require(id: &str) -> Result<PathBuf, String> {
    find_engine(id).ok_or_else(|| {
        format!(
            "{} belum terpasang di komputer ini. Pasang paketnya, lalu coba lagi: {}",
            display_name(id),
            install_hint(id)
        )
    })
}

fn ext_of(p: &Path) -> String {
    p.extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default()
}

fn check_input(path: &str, allowed: &[&str]) -> Result<PathBuf, String> {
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

fn check_output(input: &Path, output: &str, ext: &str) -> Result<PathBuf, String> {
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

/// Folder sementara yang dihapus otomatis, juga saat proses gagal.
struct TempDir(PathBuf);

impl TempDir {
    fn new() -> Result<Self, String> {
        let nanos = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
        let dir = std::env::temp_dir().join(format!("fkstudio-{}-{nanos}", std::process::id()));
        fs::create_dir_all(&dir).map_err(|e| format!("Tidak bisa membuat folder sementara: {e}"))?;
        Ok(Self(dir))
    }
    fn path(&self) -> &Path {
        &self.0
    }
}

impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

fn finish(tmp_file: &Path, input: &Path, output: &Path) -> Result<Converted, String> {
    if !tmp_file.is_file() {
        return Err("Program selesai tetapi tidak menghasilkan file.".into());
    }
    fs::copy(tmp_file, output).map_err(|e| format!("Gagal menyimpan hasil: {e}"))?;
    Ok(Converted {
        output: output.display().to_string(),
        bytes_in: fs::metadata(input).map(|m| m.len()).unwrap_or(0),
        bytes_out: fs::metadata(output).map(|m| m.len()).unwrap_or(0),
    })
}

fn tail(s: &str) -> String {
    let t = s.trim();
    let start = t.len().saturating_sub(400);
    let start = (start..=t.len()).find(|i| t.is_char_boundary(*i)).unwrap_or(t.len());
    t[start..].to_string()
}

// ---------- Word, Excel, PowerPoint ke PDF (LibreOffice) ----------

fn lo_args(profile: &Path, outdir: &Path, input: &Path) -> Vec<String> {
    let profile_uri = format!("file://{}", profile.display().to_string().replace(' ', "%20"));
    vec![
        format!("-env:UserInstallation={profile_uri}"),
        "--headless".into(),
        "--norestore".into(),
        "--nolockcheck".into(),
        "--convert-to".into(),
        "pdf".into(),
        "--outdir".into(),
        outdir.display().to_string(),
        input.display().to_string(),
    ]
}

fn convert_office(input: &str, output: &str) -> Result<Converted, String> {
    let input = check_input(input, OFFICE_EXT)?;
    let output = check_output(&input, output, "pdf")?;
    let soffice = require("libreoffice")?;
    let tmp = TempDir::new()?;
    let outdir = tmp.path().join("out");
    fs::create_dir_all(&outdir).map_err(|e| e.to_string())?;
    // Profil terpisah agar tidak bentrok dengan LibreOffice yang sedang terbuka.
    let args = lo_args(&tmp.path().join("profile"), &outdir, &input);
    let res = run(&soffice, &args, Duration::from_secs(240))?;
    let stem = input.file_stem().ok_or("Nama file asal kosong.")?;
    let produced = outdir.join(stem).with_extension("pdf");
    if !res.success && !produced.is_file() {
        return Err(format!("LibreOffice gagal mengubah file ini. {}", tail(&res.stderr)));
    }
    finish(&produced, &input, &output)
}

#[tauri::command]
pub async fn office_to_pdf(input: String, output: String) -> Result<Converted, String> {
    tauri::async_runtime::spawn_blocking(move || convert_office(&input, &output))
        .await
        .map_err(|e| format!("Proses terhenti tiba-tiba: {e}"))?
}

// ---------- Kompres PDF (Ghostscript) ----------

fn gs_args(preset: &str, input: &Path, output: &Path) -> Vec<String> {
    vec![
        "-sDEVICE=pdfwrite".into(),
        "-dCompatibilityLevel=1.5".into(),
        format!("-dPDFSETTINGS=/{preset}"),
        "-dNOPAUSE".into(),
        "-dBATCH".into(),
        "-dQUIET".into(),
        "-dSAFER".into(),
        format!("-sOutputFile={}", output.display()),
        input.display().to_string(),
    ]
}

fn compress_pdf(input: &str, output: &str, preset: &str) -> Result<Converted, String> {
    if !PRESETS.contains(&preset) {
        return Err(format!("Tingkat kompresi tidak dikenal: {preset}."));
    }
    let input = check_input(input, &["pdf"])?;
    let output = check_output(&input, output, "pdf")?;
    let gs = require("ghostscript")?;
    let tmp = TempDir::new()?;
    let produced = tmp.path().join("hasil.pdf");
    let res = run(&gs, &gs_args(preset, &input, &produced), Duration::from_secs(600))?;
    if !res.success {
        return Err(format!(
            "Ghostscript gagal memproses PDF ini (mungkin terenkripsi atau rusak). {}",
            tail(&res.stderr)
        ));
    }
    finish(&produced, &input, &output)
}

#[tauri::command]
pub async fn pdf_compress(input: String, output: String, preset: String) -> Result<Converted, String> {
    tauri::async_runtime::spawn_blocking(move || compress_pdf(&input, &output, &preset))
        .await
        .map_err(|e| format!("Proses terhenti tiba-tiba: {e}"))?
}

#[cfg(test)]
mod tests {
    use super::*;

    fn scratch(name: &str) -> TempDir {
        let t = TempDir::new().unwrap();
        fs::create_dir_all(t.path().join(name)).unwrap();
        t
    }

    #[test]
    fn gs_args_carry_preset_and_paths() {
        let a = gs_args("ebook", Path::new("/a/in.pdf"), Path::new("/b/out.pdf"));
        assert!(a.contains(&"-dPDFSETTINGS=/ebook".to_string()));
        assert!(a.contains(&"-sOutputFile=/b/out.pdf".to_string()));
        assert_eq!(a.last().unwrap(), "/a/in.pdf");
    }

    #[test]
    fn libreoffice_profile_path_is_url_safe() {
        let a = lo_args(Path::new("/tmp/a b/profile"), Path::new("/o"), Path::new("/i.docx"));
        assert_eq!(a[0], "-env:UserInstallation=file:///tmp/a%20b/profile");
    }

    #[test]
    fn rejects_missing_unsupported_and_overwriting() {
        let t = scratch("x");
        assert!(check_input("/tidak/ada.pdf", &["pdf"]).unwrap_err().contains("tidak ditemukan"));
        let exe = t.path().join("a.exe");
        fs::write(&exe, b"x").unwrap();
        assert!(check_input(exe.to_str().unwrap(), &["pdf"]).unwrap_err().contains(".exe"));
        let pdf = t.path().join("a.pdf");
        fs::write(&pdf, b"x").unwrap();
        let input = check_input(pdf.to_str().unwrap(), &["pdf"]).unwrap();
        assert!(check_output(&input, pdf.to_str().unwrap(), "pdf").unwrap_err().contains("menimpa"));
        assert!(check_output(&input, t.path().join("b.txt").to_str().unwrap(), "pdf").is_err());
        assert!(check_output(&input, "/folder/tidak/ada/b.pdf", "pdf").is_err());
    }

    #[test]
    fn unknown_preset_is_rejected_before_touching_files() {
        assert!(compress_pdf("/x.pdf", "/y.pdf", "ultra").unwrap_err().contains("tidak dikenal"));
    }

    #[test]
    fn tail_never_splits_a_character() {
        let s = "é".repeat(500);
        assert!(tail(&s).chars().all(|c| c == 'é'));
    }

    // Uji dengan program sungguhan; dilewati bila belum terpasang di mesin ini.

    fn make_pdf(dir: &Path) -> Option<PathBuf> {
        let gs = find_engine("ghostscript")?;
        let out = dir.join("asal.pdf");
        let ps = "/Helvetica findfont 24 scalefont setfont 50 700 moveto (Halo FKStudio) show showpage";
        let args = vec![
            "-sDEVICE=pdfwrite".to_string(),
            "-dNOPAUSE".into(),
            "-dBATCH".into(),
            "-dQUIET".into(),
            format!("-sOutputFile={}", out.display()),
            "-c".into(),
            ps.into(),
        ];
        run(&gs, &args, Duration::from_secs(60)).ok()?;
        out.is_file().then_some(out)
    }

    #[test]
    fn ghostscript_compresses_a_real_pdf() {
        if find_engine("ghostscript").is_none() {
            return;
        }
        let t = scratch("x");
        let src = make_pdf(t.path()).expect("Ghostscript terpasang tetapi gagal membuat PDF contoh");
        let dst = t.path().join("kecil.pdf");
        let r = compress_pdf(src.to_str().unwrap(), dst.to_str().unwrap(), "screen").unwrap();
        assert!(fs::read(&dst).unwrap().starts_with(b"%PDF"));
        assert_eq!(r.bytes_out, fs::metadata(&dst).unwrap().len());
    }

    #[test]
    fn libreoffice_turns_text_into_pdf() {
        if find_engine("libreoffice").is_none() {
            return;
        }
        let t = scratch("x");
        let src = t.path().join("catatan.txt");
        fs::write(&src, "Halo dari FKStudio Tools\nBaris kedua").unwrap();
        let dst = t.path().join("catatan.pdf");
        convert_office(src.to_str().unwrap(), dst.to_str().unwrap()).unwrap();
        assert!(fs::read(&dst).unwrap().starts_with(b"%PDF"));
    }
}
