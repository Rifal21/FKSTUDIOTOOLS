//! Tool PDF: kompres (Ghostscript), kunci, buka kunci, dan perbaiki (qpdf), PDF ke gambar dan ekstrak gambar (Poppler).

use crate::common::*;
use crate::proc::{run_ex, RunOpts};
use std::fs;
use std::io::Write;
use std::path::Path;
use std::time::Duration;
use tauri::AppHandle;

const PRESETS: &[&str] = &["screen", "ebook", "printer"];

fn opts(ctx: &Ctx) -> RunOpts {
    RunOpts { cancel: Some(ctx.cancel_flag()), on_stdout_line: None }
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

pub fn compress_pdf(ctx: &Ctx, input: &str, output: &str, preset: &str) -> Result<JobResult, String> {
    if !PRESETS.contains(&preset) {
        return Err(format!("Tingkat kompresi tidak dikenal: {preset}."));
    }
    let input = check_input(input, &["pdf"])?;
    let output = check_output(&input, output, "pdf")?;
    let gs = require("ghostscript")?;
    let tmp = TempDir::new()?;
    let produced = tmp.path().join("hasil.pdf");
    let res = run_ex(&gs, &gs_args(preset, &input, &produced), Duration::from_secs(900), opts(ctx))?;
    if res.cancelled {
        return Err(CANCELLED.into());
    }
    if !res.success() {
        return Err(format!(
            "Ghostscript gagal memproses PDF ini (mungkin terenkripsi atau rusak). {}",
            tail(&res.stderr)
        ));
    }
    finish(&produced, &input, &output).map(single)
}

// ---------- Kunci dan buka kunci (qpdf) ----------

/// Tulis argumen qpdf ke berkas 0600 di folder sementara. Kata sandi tidak boleh ada di
/// baris perintah karena terlihat oleh pengguna lain lewat daftar proses.
fn write_args_file(dir: &Path, lines: &[String]) -> Result<std::path::PathBuf, String> {
    let path = dir.join("args.txt");
    let mut opts = fs::OpenOptions::new();
    opts.write(true).create_new(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        opts.mode(0o600);
    }
    let mut f = opts.open(&path).map_err(|e| format!("Tidak bisa menyiapkan argumen: {e}"))?;
    f.write_all(lines.join("\n").as_bytes()).map_err(|e| e.to_string())?;
    Ok(path)
}

/// Versi qpdf (mayor, minor) dari keluaran `qpdf --version`.
fn parse_qpdf_version(text: &str) -> Option<(u32, u32)> {
    let ver = text.split_whitespace().find(|w| w.chars().next().is_some_and(|c| c.is_ascii_digit()))?;
    let mut it = ver.split('.');
    Some((it.next()?.parse().ok()?, it.next()?.parse().ok()?))
}

/// Bentuk `--user-password=...` baru ada sejak qpdf 11.7. Bentuk lama menaruh kata sandi
/// sebagai argumen posisional, sehingga kata sandi berawalan "-" dibaca sebagai opsi.
fn qpdf_has_password_flags(qpdf: &Path) -> bool {
    crate::proc::first_line(qpdf, "--version")
        .and_then(|l| parse_qpdf_version(&l))
        .is_some_and(|v| v >= (11, 7))
}

fn random_hex(bytes: usize) -> Result<String, String> {
    let mut buf = vec![0u8; bytes];
    getrandom::fill(&mut buf).map_err(|e| format!("Pembangkit acak sistem gagal: {e}"))?;
    Ok(buf.iter().map(|b| format!("{b:02x}")).collect())
}

pub fn pdf_protect_inner(
    ctx: &Ctx,
    input: &str,
    output: &str,
    password: &str,
    mode: &str,
) -> Result<JobResult, String> {
    if password.is_empty() {
        return Err("Kata sandi tidak boleh kosong.".into());
    }
    if password.contains(['\n', '\r', '\0']) {
        return Err("Kata sandi tidak boleh berisi baris baru.".into());
    }
    let input = check_input(input, &["pdf"])?;
    let output = check_output(&input, output, "pdf")?;
    let qpdf = require("qpdf")?;
    let tmp = TempDir::new()?;
    let produced = tmp.path().join("hasil.pdf");

    let lines: Vec<String> = match mode {
        // Kata sandi pemilik dibuat acak: kalau sama dengan kata sandi buka, qpdf menganggapnya lemah.
        "lock" => {
            let owner = random_hex(16)?;
            let mut l: Vec<String> = if qpdf_has_password_flags(&qpdf) {
                vec!["--encrypt".into(), format!("--user-password={password}"), format!("--owner-password={owner}"), "--bits=256".into(), "--".into()]
            } else if password.starts_with('-') {
                return Err("qpdf di komputer ini versi lama: kata sandi tidak boleh diawali tanda minus. Pakai kata sandi lain atau perbarui qpdf.".into());
            } else {
                vec!["--encrypt".into(), password.into(), owner, "256".into(), "--".into()]
            };
            l.push(input.display().to_string());
            l.push(produced.display().to_string());
            l
        }
        "unlock" => vec![
            format!("--password={password}"),
            "--decrypt".into(),
            input.display().to_string(),
            produced.display().to_string(),
        ],
        other => return Err(format!("Mode tidak dikenal: {other}.")),
    };
    let args_file = write_args_file(tmp.path(), &lines)?;
    let res = run_ex(
        &qpdf,
        &[format!("@{}", args_file.display())],
        Duration::from_secs(300),
        opts(ctx),
    )?;
    if res.cancelled {
        return Err(CANCELLED.into());
    }
    // Kode 3 berarti selesai dengan peringatan; hasilnya tetap sah.
    let usable = matches!(res.code, Some(0) | Some(3)) && produced.is_file();
    if !usable {
        let low = res.stderr.to_lowercase();
        return Err(if low.contains("invalid password") {
            "Kata sandi salah.".to_string()
        } else {
            format!("qpdf gagal memproses PDF ini. {}", tail(&res.stderr))
        });
    }
    finish(&produced, &input, &output).map(single)
}

// ---------- PDF ke gambar (Poppler) ----------

fn pdftoppm_args(
    format: &str,
    dpi: u32,
    first: Option<u32>,
    last: Option<u32>,
    input: &Path,
    prefix: &Path,
) -> Vec<String> {
    let mut a = vec!["-r".to_string(), dpi.to_string()];
    if format == "jpeg" {
        a.extend(["-jpeg".into(), "-jpegopt".into(), "quality=92".into()]);
    } else {
        a.push("-png".into());
    }
    if let Some(f) = first {
        a.extend(["-f".into(), f.to_string()]);
    }
    if let Some(l) = last {
        a.extend(["-l".into(), l.to_string()]);
    }
    a.push(input.display().to_string());
    a.push(prefix.display().to_string());
    a
}

pub fn pdf_to_images_inner(
    ctx: &Ctx,
    input: &str,
    out_dir: &str,
    format: &str,
    dpi: u32,
    first: Option<u32>,
    last: Option<u32>,
) -> Result<JobResult, String> {
    if !["png", "jpeg"].contains(&format) {
        return Err(format!("Format gambar tidak dikenal: {format}."));
    }
    if !(50..=600).contains(&dpi) {
        return Err("Resolusi harus antara 50 dan 600 dpi.".into());
    }
    let first = first.filter(|n| *n > 0);
    let last = last.filter(|n| *n > 0);
    if let (Some(f), Some(l)) = (first, last) {
        if f > l {
            return Err("Halaman awal tidak boleh lebih besar dari halaman akhir.".into());
        }
    }
    let input = check_input(input, &["pdf"])?;
    let out_dir = check_dir(out_dir)?;
    let pdftoppm = require("poppler")?;

    let stem = input.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_else(|| "dokumen".into());
    let sub = unique_dir(&out_dir, &format!("{stem}-gambar"));
    fs::create_dir_all(&sub).map_err(|e| format!("Tidak bisa membuat folder hasil: {e}"))?;

    let args = pdftoppm_args(format, dpi, first, last, &input, &sub.join("halaman"));
    let run = run_ex(&pdftoppm, &args, Duration::from_secs(1800), opts(ctx));
    let cleanup = |sub: &Path| {
        let _ = fs::remove_dir_all(sub);
    };
    let res = match run {
        Ok(r) => r,
        Err(e) => {
            cleanup(&sub);
            return Err(e);
        }
    };
    if res.cancelled {
        cleanup(&sub);
        return Err(CANCELLED.into());
    }
    if !res.success() {
        cleanup(&sub);
        return Err(format!("Poppler gagal membaca PDF ini. {}", tail(&res.stderr)));
    }
    let mut files: Vec<_> = fs::read_dir(&sub)
        .map_err(|e| e.to_string())?
        .filter_map(|e| e.ok().map(|e| e.path()))
        .filter(|p| p.is_file())
        .collect();
    files.sort();
    if files.is_empty() {
        cleanup(&sub);
        return Err("Tidak ada halaman yang dihasilkan. Periksa rentang halamannya.".into());
    }
    let outputs = files
        .iter()
        .map(|p| OutputItem { path: p.display().to_string(), bytes_in: 0, bytes_out: file_len(p) })
        .collect();
    Ok(JobResult { outputs, ..Default::default() })
}


// ---------- Perbaiki dan optimalkan (qpdf) ----------

pub fn pdf_repair_inner(
    ctx: &Ctx,
    input: &str,
    output: &str,
    linearize: bool,
    compact: bool,
) -> Result<JobResult, String> {
    let input = check_input(input, &["pdf"])?;
    let output = check_output(&input, output, "pdf")?;
    let qpdf = require("qpdf")?;
    let tmp = TempDir::new()?;
    let produced = tmp.path().join("hasil.pdf");

    let mut args: Vec<String> = Vec::new();
    if linearize {
        args.push("--linearize".into());
    }
    if compact {
        args.extend(["--object-streams=generate".into(), "--compress-streams=y".into(), "--recompress-flate".into()]);
    }
    args.push(input.display().to_string());
    args.push(produced.display().to_string());

    let res = run_ex(&qpdf, &args, Duration::from_secs(600), opts(ctx))?;
    if res.cancelled {
        return Err(CANCELLED.into());
    }
    // Kode 3 = selesai dengan peringatan (qpdf menemukan dan memperbaiki sesuatu).
    if !(matches!(res.code, Some(0) | Some(3)) && produced.is_file()) {
        let low = res.stderr.to_lowercase();
        return Err(if low.contains("password") {
            "PDF ini dikunci dengan kata sandi. Buka kuncinya dulu lewat tool Kunci dan Buka Kunci PDF.".to_string()
        } else {
            format!("PDF ini rusak terlalu parah untuk diperbaiki. {}", tail(&res.stderr))
        });
    }
    let mut result = single(finish(&produced, &input, &output)?);
    result.notes.push(if res.code == Some(3) {
        format!("qpdf menemukan masalah pada berkas ini dan memperbaikinya. Catatan dari qpdf: {}", tail(&res.stderr))
    } else {
        "Tidak ada kerusakan yang ditemukan. Struktur berkas ditulis ulang dengan rapi.".to_string()
    });
    Ok(result)
}

// ---------- Ekstrak gambar (Poppler: pdfimages) ----------

pub fn pdf_extract_images_inner(
    ctx: &Ctx,
    input: &str,
    out_dir: &str,
    format: &str,
    first: Option<u32>,
    last: Option<u32>,
) -> Result<JobResult, String> {
    let fmt_flag = match format {
        "original" => "-all",
        "png" => "-png",
        other => return Err(format!("Format tidak dikenal: {other}.")),
    };
    let first = first.filter(|n| *n > 0);
    let last = last.filter(|n| *n > 0);
    if let (Some(f), Some(l)) = (first, last) {
        if f > l {
            return Err("Halaman awal tidak boleh lebih besar dari halaman akhir.".into());
        }
    }
    let input = check_input(input, &["pdf"])?;
    let out_dir = check_dir(out_dir)?;
    let pdfimages = require_sibling("poppler", "pdfimages")?;

    let stem = input.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_else(|| "dokumen".into());
    let sub = unique_dir(&out_dir, &format!("{stem}-gambar-tersemat"));
    fs::create_dir_all(&sub).map_err(|e| format!("Tidak bisa membuat folder hasil: {e}"))?;
    let cleanup = |sub: &Path| {
        let _ = fs::remove_dir_all(sub);
    };

    let mut args = vec![fmt_flag.to_string()];
    if let Some(f) = first {
        args.extend(["-f".into(), f.to_string()]);
    }
    if let Some(l) = last {
        args.extend(["-l".into(), l.to_string()]);
    }
    args.push(input.display().to_string());
    args.push(sub.join("gambar").display().to_string());

    let res = match run_ex(&pdfimages, &args, Duration::from_secs(900), opts(ctx)) {
        Ok(r) => r,
        Err(e) => {
            cleanup(&sub);
            return Err(e);
        }
    };
    if res.cancelled {
        cleanup(&sub);
        return Err(CANCELLED.into());
    }
    if !res.success() {
        cleanup(&sub);
        return Err(format!("Poppler gagal membaca PDF ini. {}", tail(&res.stderr)));
    }
    let mut files: Vec<_> = fs::read_dir(&sub)
        .map_err(|e| e.to_string())?
        .filter_map(|e| e.ok().map(|e| e.path()))
        .filter(|p| p.is_file())
        .collect();
    files.sort();
    if files.is_empty() {
        cleanup(&sub);
        return Err("PDF ini tidak berisi gambar tersemat. Halaman hasil scan atau grafik vektor tidak dihitung sebagai gambar. Untuk halaman utuh, pakai PDF ke Gambar.".into());
    }
    let outputs = files
        .iter()
        .map(|p| OutputItem { path: p.display().to_string(), bytes_in: 0, bytes_out: file_len(p) })
        .collect();
    Ok(JobResult { outputs, ..Default::default() })
}

#[tauri::command]
pub async fn pdf_compress(
    app: AppHandle,
    input: String,
    output: String,
    preset: String,
    job_id: Option<String>,
) -> Result<JobResult, String> {
    blocking(move || {
        let ctx = Ctx::new(app, job_id);
        compress_pdf(&ctx, &input, &output, &preset)
    })
    .await
}

#[tauri::command]
pub async fn pdf_protect(
    app: AppHandle,
    input: String,
    output: String,
    password: String,
    mode: String,
    job_id: Option<String>,
) -> Result<JobResult, String> {
    blocking(move || {
        let ctx = Ctx::new(app, job_id);
        pdf_protect_inner(&ctx, &input, &output, &password, &mode)
    })
    .await
}

#[tauri::command]
#[allow(clippy::too_many_arguments)]
pub async fn pdf_to_images(
    app: AppHandle,
    input: String,
    out_dir: String,
    format: String,
    dpi: u32,
    first: Option<u32>,
    last: Option<u32>,
    job_id: Option<String>,
) -> Result<JobResult, String> {
    blocking(move || {
        let ctx = Ctx::new(app, job_id);
        pdf_to_images_inner(&ctx, &input, &out_dir, &format, dpi, first, last)
    })
    .await
}

#[tauri::command]
pub async fn pdf_repair(
    app: AppHandle,
    input: String,
    output: String,
    linearize: bool,
    compact: bool,
    job_id: Option<String>,
) -> Result<JobResult, String> {
    blocking(move || {
        let ctx = Ctx::new(app, job_id);
        pdf_repair_inner(&ctx, &input, &output, linearize, compact)
    })
    .await
}

#[tauri::command]
pub async fn pdf_extract_images(
    app: AppHandle,
    input: String,
    out_dir: String,
    format: String,
    first: Option<u32>,
    last: Option<u32>,
    job_id: Option<String>,
) -> Result<JobResult, String> {
    blocking(move || {
        let ctx = Ctx::new(app, job_id);
        pdf_extract_images_inner(&ctx, &input, &out_dir, &format, first, last)
    })
    .await
}

#[cfg(test)]
pub mod tests_support {
    use crate::engines::find_engine;
    use crate::proc::run;
    use std::path::{Path, PathBuf};
    use std::time::Duration;

    /// PDF contoh dua halaman, dibuat dengan Ghostscript. Gagal keras bila Ghostscript ada tetapi tidak berhasil.
    pub fn make_pdf(dir: &Path) -> PathBuf {
        let gs = find_engine("ghostscript").expect("Ghostscript dibutuhkan untuk tes ini");
        let out = dir.join("asal.pdf");
        let ps = "/Helvetica findfont 24 scalefont setfont \
                  50 700 moveto (Halo FKStudio halaman satu) show showpage \
                  /Helvetica findfont 24 scalefont setfont \
                  50 700 moveto (Halaman dua) show showpage";
        let args = vec![
            "-sDEVICE=pdfwrite".to_string(),
            "-dNOPAUSE".into(),
            "-dBATCH".into(),
            "-dQUIET".into(),
            format!("-sOutputFile={}", out.display()),
            "-c".into(),
            ps.into(),
        ];
        let r = run(&gs, &args, Duration::from_secs(60)).expect("Ghostscript tidak bisa dijalankan");
        assert!(r.success() && out.is_file(), "Ghostscript gagal membuat PDF contoh: {}", r.stderr);
        out
    }
}

#[cfg(test)]
mod tests {
    use super::tests_support::make_pdf;
    use super::*;
    use crate::engines::find_engine;
    use crate::proc::run;

    fn qpdf_check(file: &Path, password: Option<&str>) -> bool {
        let qpdf = find_engine("qpdf").unwrap();
        let mut args = vec!["--check".to_string()];
        if let Some(p) = password {
            args.push(format!("--password={p}"));
        }
        args.push(file.display().to_string());
        run(&qpdf, &args, Duration::from_secs(30)).unwrap().success()
    }

    #[test]
    fn qpdf_version_parsing() {
        assert_eq!(parse_qpdf_version("qpdf version 12.4.2"), Some((12, 4)));
        assert_eq!(parse_qpdf_version("qpdf version 10.6.3"), Some((10, 6)));
        assert!(parse_qpdf_version("qpdf version 11.7.0").unwrap() >= (11, 7));
        assert!(parse_qpdf_version("tidak jelas").is_none());
    }

    #[test]
    fn gs_args_carry_preset_and_paths() {
        let a = gs_args("ebook", Path::new("/a/in.pdf"), Path::new("/b/out.pdf"));
        assert!(a.contains(&"-dPDFSETTINGS=/ebook".to_string()));
        assert!(a.contains(&"-sOutputFile=/b/out.pdf".to_string()));
        assert_eq!(a.last().unwrap(), "/a/in.pdf");
    }

    #[test]
    fn pdftoppm_args_pick_format_and_range() {
        let a = pdftoppm_args("jpeg", 300, Some(2), Some(4), Path::new("/i.pdf"), Path::new("/o/h"));
        assert!(a.windows(2).any(|w| w == ["-r", "300"]));
        assert!(a.contains(&"-jpeg".to_string()));
        assert!(a.windows(2).any(|w| w == ["-f", "2"]) && a.windows(2).any(|w| w == ["-l", "4"]));
        let b = pdftoppm_args("png", 150, None, None, Path::new("/i.pdf"), Path::new("/o/h"));
        assert!(b.contains(&"-png".to_string()) && !b.contains(&"-f".to_string()));
    }

    #[test]
    fn validation_happens_before_any_program_runs() {
        let c = Ctx::detached();
        assert!(compress_pdf(&c, "/x.pdf", "/y.pdf", "ultra").unwrap_err().contains("tidak dikenal"));
        assert!(pdf_protect_inner(&c, "/x.pdf", "/y.pdf", "", "lock").unwrap_err().contains("kosong"));
        assert!(pdf_protect_inner(&c, "/x.pdf", "/y.pdf", "a\nb", "lock").unwrap_err().contains("baris baru"));
        assert!(pdf_to_images_inner(&c, "/x.pdf", "/tmp", "png", 10, None, None).unwrap_err().contains("50 dan 600"));
        assert!(pdf_to_images_inner(&c, "/x.pdf", "/tmp", "bmp", 150, None, None).unwrap_err().contains("tidak dikenal"));
        assert!(pdf_to_images_inner(&c, "/x.pdf", "/tmp", "png", 150, Some(5), Some(2)).unwrap_err().contains("lebih besar"));
    }

    #[test]
    fn rejects_missing_unsupported_and_overwriting() {
        let t = TempDir::new().unwrap();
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
    fn unique_names_never_overwrite() {
        let t = TempDir::new().unwrap();
        let a = unique_path(t.path(), "foto", "png");
        assert_eq!(a.file_name().unwrap(), "foto.png");
        fs::write(&a, b"x").unwrap();
        let b = unique_path(t.path(), "foto", "png");
        assert_eq!(b.file_name().unwrap(), "foto-1.png");
        fs::write(&b, b"x").unwrap();
        assert_eq!(unique_path(t.path(), "foto", "png").file_name().unwrap(), "foto-2.png");
    }

    #[test]
    fn tail_never_splits_a_character() {
        assert!(tail(&"é".repeat(500)).chars().all(|c| c == 'é'));
    }

    #[test]
    fn ghostscript_compresses_a_real_pdf() {
        if find_engine("ghostscript").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let src = make_pdf(t.path());
        let dst = t.path().join("kecil.pdf");
        let r = compress_pdf(&Ctx::detached(), src.to_str().unwrap(), dst.to_str().unwrap(), "screen").unwrap();
        assert!(fs::read(&dst).unwrap().starts_with(b"%PDF"));
        assert_eq!(r.outputs[0].bytes_out, file_len(&dst));
    }

    #[test]
    fn qpdf_locks_and_unlocks_with_awkward_passwords() {
        if find_engine("qpdf").is_none() || find_engine("ghostscript").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let src = make_pdf(t.path());
        let ctx = Ctx::detached();
        // Spasi, tanda kutip, dan awalan "--" harus sampai ke qpdf apa adanya.
        let pw = "--rahasia \"dan\" 'aneh' é";
        let locked = t.path().join("terkunci.pdf");
        pdf_protect_inner(&ctx, src.to_str().unwrap(), locked.to_str().unwrap(), pw, "lock").unwrap();
        assert!(!qpdf_check(&locked, None), "PDF terkunci seharusnya menolak tanpa kata sandi");
        assert!(qpdf_check(&locked, Some(pw)), "kata sandi yang benar seharusnya membuka");

        let wrong = t.path().join("salah.pdf");
        let err = pdf_protect_inner(&ctx, locked.to_str().unwrap(), wrong.to_str().unwrap(), "keliru", "unlock").unwrap_err();
        assert!(err.contains("salah"), "{err}");
        assert!(!wrong.exists(), "tidak boleh menulis hasil bila kata sandi salah");

        let open = t.path().join("terbuka.pdf");
        pdf_protect_inner(&ctx, locked.to_str().unwrap(), open.to_str().unwrap(), pw, "unlock").unwrap();
        assert!(qpdf_check(&open, None), "hasil buka kunci seharusnya bisa dibuka tanpa kata sandi");
    }

    #[test]
    fn password_never_appears_in_the_process_arguments() {
        let lines = vec!["--encrypt".to_string(), "rahasia123".into()];
        let t = TempDir::new().unwrap();
        let f = write_args_file(t.path(), &lines).unwrap();
        // Yang dikirim ke qpdf hanya "@jalur-berkas", bukan kata sandinya.
        let arg = format!("@{}", f.display());
        assert!(!arg.contains("rahasia123"));
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            assert_eq!(fs::metadata(&f).unwrap().permissions().mode() & 0o777, 0o600);
        }
    }

    #[test]
    fn poppler_renders_each_page_into_a_fresh_folder() {
        if find_engine("poppler").is_none() || find_engine("ghostscript").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let src = make_pdf(t.path());
        let ctx = Ctx::detached();
        let r = pdf_to_images_inner(&ctx, src.to_str().unwrap(), t.path().to_str().unwrap(), "png", 72, None, None).unwrap();
        assert_eq!(r.outputs.len(), 2);
        assert!(r.outputs.iter().all(|o| fs::read(&o.path).unwrap().starts_with(b"\x89PNG")));
        let folder = Path::new(&r.outputs[0].path).parent().unwrap().to_path_buf();
        // Dijalankan lagi, folder baru dibuat; yang lama tidak disentuh.
        let r2 = pdf_to_images_inner(&ctx, src.to_str().unwrap(), t.path().to_str().unwrap(), "jpeg", 72, Some(2), Some(2)).unwrap();
        assert_eq!(r2.outputs.len(), 1);
        assert_ne!(Path::new(&r2.outputs[0].path).parent().unwrap(), folder);
        assert!(folder.is_dir());
    }

    fn magick() -> Option<std::path::PathBuf> {
        find_engine("imagemagick")
    }

    #[test]
    fn repair_rebuilds_a_pdf_with_a_broken_index_and_says_so() {
        if find_engine("qpdf").is_none() || find_engine("ghostscript").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let good = make_pdf(t.path());
        // Rusak: tabel referensi silang diarahkan ke tempat yang salah.
        let mut bytes = fs::read(&good).unwrap();
        let at = bytes.windows(9).rposition(|w| w == b"startxref").unwrap() + 10;
        for b in bytes[at..].iter_mut().take_while(|b| b.is_ascii_digit()) {
            *b = b'9';
        }
        let broken = t.path().join("rusak.pdf");
        fs::write(&broken, &bytes).unwrap();
        assert!(!qpdf_check(&broken, None), "berkas contoh seharusnya rusak");

        let out = t.path().join("baik.pdf");
        let r = pdf_repair_inner(&Ctx::detached(), broken.to_str().unwrap(), out.to_str().unwrap(), false, false).unwrap();
        assert!(qpdf_check(&out, None), "hasil harus lolos qpdf --check");
        assert!(r.notes[0].contains("memperbaikinya"), "{:?}", r.notes);
    }

    #[test]
    fn repair_of_a_healthy_pdf_reports_nothing_wrong_and_can_linearize() {
        if find_engine("qpdf").is_none() || find_engine("ghostscript").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let good = make_pdf(t.path());
        let out = t.path().join("cepat.pdf");
        let r = pdf_repair_inner(&Ctx::detached(), good.to_str().unwrap(), out.to_str().unwrap(), true, true).unwrap();
        assert!(r.notes[0].contains("Tidak ada kerusakan"), "{:?}", r.notes);
        assert!(fs::read(&out).unwrap().windows(11).any(|w| w == b"/Linearized"), "harus terlinearisasi");
        assert!(qpdf_check(&out, None));
    }

    #[test]
    fn repair_refuses_to_overwrite_the_source() {
        if find_engine("qpdf").is_none() || find_engine("ghostscript").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let good = make_pdf(t.path());
        let e = pdf_repair_inner(&Ctx::detached(), good.to_str().unwrap(), good.to_str().unwrap(), false, false).unwrap_err();
        assert!(e.contains("menimpa"), "{e}");
    }

    fn pdf_with_image(dir: &Path) -> Option<std::path::PathBuf> {
        let m = magick()?;
        let jpg = dir.join("foto.jpg");
        let pdf = dir.join("berfoto.pdf");
        let r = run(&m, &["-size".into(), "64x48".into(), "gradient:red-blue".into(), jpg.display().to_string()], Duration::from_secs(30)).ok()?;
        if !r.success() {
            return None;
        }
        let r = run(&m, &[jpg.display().to_string(), pdf.display().to_string()], Duration::from_secs(30)).ok()?;
        (r.success() && pdf.is_file()).then_some(pdf)
    }

    #[test]
    fn extract_images_keeps_the_original_jpeg_or_converts_to_png() {
        if find_engine("poppler").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let Some(pdf) = pdf_with_image(t.path()) else { return };
        let out = t.path().join("o");
        fs::create_dir(&out).unwrap();
        let ctx = Ctx::detached();

        let r = pdf_extract_images_inner(&ctx, pdf.to_str().unwrap(), out.to_str().unwrap(), "original", None, None).unwrap();
        assert_eq!(r.outputs.len(), 1);
        let first = &r.outputs[0].path;
        assert!(first.ends_with(".jpg"), "gambar JPEG harus tetap JPEG: {first}");
        assert!(fs::read(first).unwrap().starts_with(&[0xFF, 0xD8]));

        let r = pdf_extract_images_inner(&ctx, pdf.to_str().unwrap(), out.to_str().unwrap(), "png", None, None).unwrap();
        assert!(r.outputs[0].path.ends_with(".png"));
        assert!(fs::read(&r.outputs[0].path).unwrap().starts_with(b"\x89PNG"));
        // Dua proses ke folder yang sama membuat dua subfolder, tidak saling timpa.
        assert_eq!(fs::read_dir(&out).unwrap().count(), 2);
    }

    #[test]
    fn extract_images_from_a_text_only_pdf_explains_instead_of_producing_nothing() {
        if find_engine("poppler").is_none() || find_engine("ghostscript").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let pdf = make_pdf(t.path());
        let out = t.path().join("o");
        fs::create_dir(&out).unwrap();
        let e = pdf_extract_images_inner(&Ctx::detached(), pdf.to_str().unwrap(), out.to_str().unwrap(), "original", None, None).unwrap_err();
        assert!(e.contains("tidak berisi gambar"), "{e}");
        assert_eq!(fs::read_dir(&out).unwrap().count(), 0, "folder kosong tidak boleh ditinggalkan");
    }

    #[test]
    fn extract_images_rejects_bad_arguments() {
        let c = Ctx::detached();
        assert!(pdf_extract_images_inner(&c, "/a.pdf", "/tmp", "gif", None, None).unwrap_err().contains("tidak dikenal"));
        assert!(pdf_extract_images_inner(&c, "/a.pdf", "/tmp", "png", Some(5), Some(2)).unwrap_err().contains("Halaman awal"));
    }
}
