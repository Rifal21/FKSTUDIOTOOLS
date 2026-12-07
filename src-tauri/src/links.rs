//! Membuka tautan di browser bawaan sistem. Webview aplikasi tidak boleh berpindah ke situs
//! luar, jadi tautan keluar dibuka lewat `xdg-open` dan hanya untuk alamat yang dikenal.

use std::process::{Command, Stdio};

/// Alamat yang boleh dibuka dari dalam aplikasi: situs pembuat dan repositori proyek.
const ALLOWED: [&str; 2] = ["https://fkstudio.id", "https://github.com/Rifal21/FKSTUDIOTOOLS"];

/// Cocok bila persis alamat itu, atau dilanjutkan dengan `/`, `?`, atau `#`. Awalan saja tidak
/// cukup: `https://fkstudio.id.evil.test` tidak boleh lolos.
pub fn is_allowed(url: &str) -> bool {
    ALLOWED.iter().any(|base| {
        url == *base
            || url
                .strip_prefix(base)
                .is_some_and(|rest| matches!(rest.chars().next(), Some('/' | '?' | '#')))
    }) && !url.chars().any(|c| c.is_whitespace() || c.is_control())
}

#[tauri::command]
pub fn open_external(url: String) -> Result<(), String> {
    if !is_allowed(&url) {
        return Err("Tautan ini tidak boleh dibuka dari aplikasi.".into());
    }
    let mut cmd = Command::new("xdg-open");
    cmd.arg(&url)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());
    crate::proc::clean_env(&mut cmd);
    cmd.spawn()
        .map(|_| ())
        .map_err(|_| "Browser tidak bisa dibuka. Salin alamat ini ke browser: ".to_string() + &url)
}

#[cfg(test)]
mod tests {
    use super::is_allowed;

    #[test]
    fn menerima_alamat_yang_dikenal() {
        assert!(is_allowed("https://fkstudio.id"));
        assert!(is_allowed("https://fkstudio.id/"));
        assert!(is_allowed("https://fkstudio.id/tentang?a=1#b"));
        assert!(is_allowed("https://github.com/Rifal21/FKSTUDIOTOOLS/releases"));
    }

    #[test]
    fn menolak_penyamaran_dan_skema_lain() {
        for bad in [
            "https://fkstudio.id.evil.test",
            "https://fkstudio.idx",
            "http://fkstudio.id",
            "https://evil.test/https://fkstudio.id",
            "https://fkstudio.id@evil.test",
            "https://fkstudio.id/ a",
            "https://fkstudio.id/\n--help",
            "file:///etc/passwd",
            "javascript:alert(1)",
            "--version",
            "",
        ] {
            assert!(!is_allowed(bad), "seharusnya ditolak: {bad:?}");
        }
    }
}
