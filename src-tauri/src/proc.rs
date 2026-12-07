//! Menjalankan program eksternal dengan batas waktu dan lingkungan yang bersih.

use std::io::Read;
use std::path::Path;
use std::process::{Command, Stdio};
use std::time::{Duration, Instant};

pub struct Outcome {
    pub success: bool,
    pub stderr: String,
}

/// Di dalam AppImage, LD_LIBRARY_PATH menunjuk ke pustaka milik aplikasi. Program
/// sistem seperti LibreOffice harus memakai pustaka sistem, jadi variabel itu dibuang.
fn clean_env(cmd: &mut Command) {
    if std::env::var_os("APPIMAGE").is_some() {
        cmd.env_remove("LD_LIBRARY_PATH");
        cmd.env_remove("LD_PRELOAD");
        cmd.env_remove("GTK_PATH");
        cmd.env_remove("GIO_MODULE_DIR");
    }
}

pub fn run(program: &Path, args: &[String], timeout: Duration) -> Result<Outcome, String> {
    let mut cmd = Command::new(program);
    cmd.args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::piped());
    clean_env(&mut cmd);
    let mut child = cmd
        .spawn()
        .map_err(|e| format!("Tidak bisa menjalankan {}: {e}", program.display()))?;

    // Baca stderr di thread lain agar pipa tidak penuh dan memblokir proses.
    let mut pipe = child.stderr.take().expect("stderr dipipa");
    let reader = std::thread::spawn(move || {
        let mut buf = Vec::new();
        let _ = pipe.by_ref().take(64 * 1024).read_to_end(&mut buf);
        // Kuras sisanya supaya proses tidak tertahan menulis.
        let _ = std::io::copy(&mut pipe, &mut std::io::sink());
        String::from_utf8_lossy(&buf).into_owned()
    });

    let start = Instant::now();
    let status = loop {
        match child.try_wait() {
            Ok(Some(s)) => break s,
            Ok(None) if start.elapsed() > timeout => {
                let _ = child.kill();
                let _ = child.wait();
                return Err(format!(
                    "Proses melewati batas waktu {} detik dan dihentikan.",
                    timeout.as_secs()
                ));
            }
            Ok(None) => std::thread::sleep(Duration::from_millis(80)),
            Err(e) => return Err(format!("Gagal memantau proses: {e}")),
        }
    };
    let stderr = reader.join().unwrap_or_default();
    Ok(Outcome { success: status.success(), stderr })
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
