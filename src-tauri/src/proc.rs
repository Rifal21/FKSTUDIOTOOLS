//! Menjalankan program eksternal dengan batas waktu, pembatalan, dan lingkungan yang bersih.

use std::io::{BufRead, BufReader, Read};
use std::path::Path;
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};

pub struct Outcome {
    /// Kode keluar proses; None bila proses dihentikan paksa.
    pub code: Option<i32>,
    pub stderr: String,
    pub cancelled: bool,
}

impl Outcome {
    pub fn success(&self) -> bool {
        self.code == Some(0)
    }
}

/// Opsi tambahan untuk proses yang lama: tombol batal dan pembacaan keluaran per baris.
#[derive(Default)]
pub struct RunOpts {
    pub cancel: Option<Arc<AtomicBool>>,
    pub on_stdout_line: Option<Box<dyn Fn(&str) + Send>>,
}

/// Di dalam AppImage, LD_LIBRARY_PATH menunjuk ke pustaka milik aplikasi. Program
/// sistem seperti LibreOffice harus memakai pustaka sistem, jadi variabel itu dibuang.
pub fn clean_env(cmd: &mut Command) {
    if std::env::var_os("APPIMAGE").is_some() {
        cmd.env_remove("LD_LIBRARY_PATH");
        cmd.env_remove("LD_PRELOAD");
        cmd.env_remove("GTK_PATH");
        cmd.env_remove("GIO_MODULE_DIR");
    }
}

pub fn run(program: &Path, args: &[String], timeout: Duration) -> Result<Outcome, String> {
    run_ex(program, args, timeout, RunOpts::default())
}

pub fn run_ex(
    program: &Path,
    args: &[String],
    timeout: Duration,
    opts: RunOpts,
) -> Result<Outcome, String> {
    let mut cmd = Command::new(program);
    cmd.args(args).stdin(Stdio::null()).stderr(Stdio::piped());
    cmd.stdout(if opts.on_stdout_line.is_some() { Stdio::piped() } else { Stdio::null() });
    clean_env(&mut cmd);
    let mut child = cmd
        .spawn()
        .map_err(|e| format!("Tidak bisa menjalankan {}: {e}", program.display()))?;

    // Baca stderr di thread lain agar pipa tidak penuh dan memblokir proses.
    let mut err_pipe = child.stderr.take().expect("stderr dipipa");
    let err_reader = std::thread::spawn(move || {
        let mut buf = Vec::new();
        let _ = err_pipe.by_ref().take(64 * 1024).read_to_end(&mut buf);
        // Kuras sisanya supaya proses tidak tertahan menulis.
        let _ = std::io::copy(&mut err_pipe, &mut std::io::sink());
        String::from_utf8_lossy(&buf).into_owned()
    });

    let out_reader = match (child.stdout.take(), opts.on_stdout_line) {
        (Some(pipe), Some(cb)) => Some(std::thread::spawn(move || {
            for line in BufReader::new(pipe).lines().map_while(Result::ok) {
                cb(&line);
            }
        })),
        _ => None,
    };

    let start = Instant::now();
    let mut cancelled = false;
    let status = loop {
        if opts.cancel.as_ref().is_some_and(|c| c.load(Ordering::Relaxed)) {
            let _ = child.kill();
            cancelled = true;
            break child.wait().ok();
        }
        match child.try_wait() {
            Ok(Some(s)) => break Some(s),
            Ok(None) if start.elapsed() > timeout => {
                let _ = child.kill();
                let _ = child.wait();
                return Err(format!(
                    "Proses melewati batas waktu {} menit dan dihentikan.",
                    (timeout.as_secs() / 60).max(1)
                ));
            }
            Ok(None) => std::thread::sleep(Duration::from_millis(80)),
            Err(e) => return Err(format!("Gagal memantau proses: {e}")),
        }
    };
    if let Some(r) = out_reader {
        let _ = r.join();
    }
    let stderr = err_reader.join().unwrap_or_default();
    Ok(Outcome { code: status.and_then(|s| s.code()), stderr, cancelled })
}

/// Jalankan program pendek dan ambil stdout-nya (mis. ffprobe). None bila gagal.
pub fn capture(program: &Path, args: &[&str]) -> Option<String> {
    let mut cmd = Command::new(program);
    cmd.args(args).stdin(Stdio::null()).stderr(Stdio::null());
    clean_env(&mut cmd);
    let out = cmd.output().ok()?;
    out.status.success().then(|| String::from_utf8_lossy(&out.stdout).into_owned())
}

/// Baris pertama keluaran versi, untuk halaman status. Sebagian program (mis. pdftoppm)
/// menulis versinya ke stderr, jadi keduanya diperiksa.
pub fn first_line(program: &Path, arg: &str) -> Option<String> {
    let mut cmd = Command::new(program);
    cmd.arg(arg).stdin(Stdio::null());
    clean_env(&mut cmd);
    let out = cmd.output().ok()?;
    let first = |buf: &[u8]| {
        String::from_utf8_lossy(buf)
            .lines()
            .map(str::trim)
            .find(|l| !l.is_empty())
            .map(str::to_string)
    };
    first(&out.stdout).or_else(|| first(&out.stderr))
}
