//! Mendeteksi program sistem yang dipakai tool khusus aplikasi desktop.

use crate::proc::first_line;
use serde::Serialize;
use std::path::PathBuf;

struct Spec {
    id: &'static str,
    name: &'static str,
    bins: &'static [&'static str],
    version_arg: &'static str,
    /// Nama paket di distro umum, ditampilkan bila program belum terpasang.
    install: &'static str,
}

const SPECS: &[Spec] = &[
    Spec {
        id: "libreoffice",
        name: "LibreOffice",
        bins: &["soffice", "libreoffice"],
        version_arg: "--version",
        install: "libreoffice (Debian/Ubuntu: libreoffice-writer libreoffice-calc libreoffice-impress)",
    },
    Spec {
        id: "ghostscript",
        name: "Ghostscript",
        bins: &["gs"],
        version_arg: "--version",
        install: "ghostscript",
    },
    Spec {
        id: "qpdf",
        name: "qpdf",
        bins: &["qpdf"],
        version_arg: "--version",
        install: "qpdf",
    },
    Spec {
        id: "ffmpeg",
        name: "ffmpeg",
        bins: &["ffmpeg"],
        version_arg: "-version",
        install: "ffmpeg",
    },
    Spec {
        id: "imagemagick",
        name: "ImageMagick",
        bins: &["magick", "convert"],
        version_arg: "-version",
        install: "imagemagick (untuk HEIC dan AVIF juga perlu libheif)",
    },
    Spec {
        id: "poppler",
        name: "Poppler (pdftoppm)",
        bins: &["pdftoppm"],
        version_arg: "-v",
        install: "poppler-utils (Arch: poppler)",
    },
];

/// Cari program di PATH. Mengembalikan jalur absolut pertama yang bisa dieksekusi.
pub fn find(bins: &[&str]) -> Option<PathBuf> {
    let path = std::env::var_os("PATH")?;
    for dir in std::env::split_paths(&path) {
        for bin in bins {
            let candidate = dir.join(bin);
            if is_executable(&candidate) {
                return Some(candidate);
            }
        }
    }
    None
}

#[cfg(unix)]
fn is_executable(p: &std::path::Path) -> bool {
    use std::os::unix::fs::PermissionsExt;
    p.metadata().map(|m| m.is_file() && m.permissions().mode() & 0o111 != 0).unwrap_or(false)
}

#[cfg(not(unix))]
fn is_executable(p: &std::path::Path) -> bool {
    p.is_file()
}

pub fn find_engine(id: &str) -> Option<PathBuf> {
    SPECS.iter().find(|s| s.id == id).and_then(|s| find(s.bins))
}

pub fn install_hint(id: &str) -> &'static str {
    SPECS.iter().find(|s| s.id == id).map(|s| s.install).unwrap_or("")
}

pub fn display_name(id: &str) -> &'static str {
    SPECS.iter().find(|s| s.id == id).map(|s| s.name).unwrap_or("")
}

#[derive(Serialize)]
pub struct EngineStatus {
    id: &'static str,
    name: &'static str,
    found: bool,
    path: Option<String>,
    version: Option<String>,
    install: &'static str,
}

#[tauri::command]
pub async fn engines() -> Vec<EngineStatus> {
    tauri::async_runtime::spawn_blocking(|| {
        SPECS
            .iter()
            .map(|s| {
                let path = find(s.bins);
                let version = path.as_ref().and_then(|p| first_line(p, s.version_arg));
                EngineStatus {
                    id: s.id,
                    name: s.name,
                    found: path.is_some(),
                    path: path.map(|p| p.display().to_string()),
                    version,
                    install: s.install,
                }
            })
            .collect()
    })
    .await
    .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_a_binary_that_exists_everywhere() {
        assert!(find(&["sh"]).is_some());
    }

    #[test]
    fn missing_binary_is_none() {
        assert!(find(&["fkstudio-program-yang-tidak-ada"]).is_none());
    }

    #[test]
    fn unknown_engine_has_no_path() {
        assert!(find_engine("tidak-ada").is_none());
    }
}
