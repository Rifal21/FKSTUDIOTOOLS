//! Konversi gambar lengkap (HEIC, AVIF, TIFF, ICO, dan lainnya) lewat ImageMagick, dengan mode batch.

use crate::common::*;
use crate::proc::{run_ex, RunOpts};
use std::path::Path;
use std::time::Duration;
use tauri::AppHandle;

const IN_EXT: &[&str] = &[
    "jpg", "jpeg", "png", "webp", "gif", "bmp", "tif", "tiff", "heic", "heif", "avif", "ico", "svg",
    "psd", "jxl",
];
const OUT_EXT: &[&str] = &["png", "jpg", "webp", "avif", "heic", "tiff", "bmp", "gif", "ico", "pdf"];
const MAX_FILES: usize = 500;

#[derive(Debug, Clone, Default)]
pub struct ImageOpts {
    /// Format hasil, atau "same" untuk mengikuti format tiap gambar asal.
    pub format: String,
    pub quality: u8,
    /// Lebar maksimum dalam piksel; 0 berarti tidak diubah. Gambar kecil tidak diperbesar.
    pub max_width: u32,
    /// Buang metadata (EXIF, lokasi GPS, profil kamera).
    pub strip: bool,
    /// Geometri `-resize` bebas (mis. "800x>"); menggantikan `max_width` bila ada.
    pub geometry: Option<String>,
    /// Akhiran nama file hasil, mis. "-800w".
    pub suffix: String,
}

/// Format hasil untuk mode "same": format asal bila bisa ditulis, selain itu PNG.
fn resolve_format(input: &Path, wanted: &str) -> String {
    if wanted != "same" {
        return wanted.to_string();
    }
    match ext_of(input).as_str() {
        "jpg" | "jpeg" => "jpg".into(),
        "tif" | "tiff" => "tiff".into(),
        "heif" => "heic".into(),
        e if OUT_EXT.contains(&e) => e.into(),
        _ => "png".into(),
    }
}

fn magick_args(input: &Path, output: &Path, o: &ImageOpts) -> Vec<String> {
    // Frame pertama saja, kecuali GIF ke GIF yang harus tetap beranimasi.
    let spec = if o.format == "gif" && ext_of(input) == "gif" {
        input.display().to_string()
    } else {
        format!("{}[0]", input.display())
    };
    let mut a = vec![spec, "-auto-orient".to_string()];
    if o.strip {
        a.push("-strip".into());
    }
    if o.format == "ico" {
        // Ikon maksimal 256 piksel; satu berkas memuat beberapa ukuran.
        a.extend(["-resize".into(), "256x256>".into(), "-define".into(), "icon:auto-resize=256,128,64,48,32,16".into()]);
    } else if let Some(g) = &o.geometry {
        a.extend(["-resize".into(), g.clone()]);
    } else if o.max_width > 0 {
        a.extend(["-resize".into(), format!("{}x>", o.max_width)]);
    }
    if matches!(o.format.as_str(), "jpg" | "bmp" | "pdf") {
        // Format tanpa transparansi: latar putih, bukan hitam.
        a.extend(["-background".into(), "white".into(), "-alpha".into(), "remove".into(), "-alpha".into(), "off".into()]);
    }
    if matches!(o.format.as_str(), "avif" | "heic") {
        // ImageMagick menulis HEIC/AVIF 12-bit secara bawaan; 8-bit terbuka di jauh lebih banyak penampil.
        a.extend(["-depth".into(), "8".into()]);
    }
    if matches!(o.format.as_str(), "jpg" | "webp" | "avif" | "heic") {
        a.extend(["-quality".into(), o.quality.to_string()]);
    }
    a.push(output.display().to_string());
    a
}

pub fn image_convert_inner(
    ctx: &Ctx,
    inputs: &[String],
    out_dir: &str,
    o: &ImageOpts,
) -> Result<JobResult, String> {
    if o.format != "same" && !OUT_EXT.contains(&o.format.as_str()) {
        return Err(format!("Format tujuan tidak dikenal: {}.", o.format));
    }
    if !(1..=100).contains(&o.quality) {
        return Err("Kualitas harus antara 1 dan 100.".into());
    }
    if o.max_width > 20_000 {
        return Err("Lebar maksimum terlalu besar.".into());
    }
    if inputs.is_empty() {
        return Err("Belum ada gambar yang dipilih.".into());
    }
    if inputs.len() > MAX_FILES {
        return Err(format!("Maksimal {MAX_FILES} gambar sekali proses."));
    }
    let out_dir = check_dir(out_dir)?;
    let magick = require("imagemagick")?;
    let tmp = TempDir::new()?;
    let mut result = JobResult::default();

    for (i, raw) in inputs.iter().enumerate() {
        if ctx.is_cancelled() {
            return Err(CANCELLED.into());
        }
        let fail = |result: &mut JobResult, message: String| {
            result.errors.push(ItemError { input: raw.clone(), message });
        };
        let input = match check_input(raw, IN_EXT) {
            Ok(p) => p,
            Err(e) => {
                fail(&mut result, e);
                ctx.progress((i + 1) as f64 / inputs.len() as f64 * 100.0);
                continue;
            }
        };
        let stem = input.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_else(|| "gambar".into());
        let fmt = resolve_format(&input, &o.format);
        let per_file = ImageOpts { format: fmt.clone(), ..o.clone() };
        let produced = tmp.path().join(format!("hasil-{i}.{fmt}"));
        let args = magick_args(&input, &produced, &per_file);
        let res = run_ex(
            &magick,
            &args,
            Duration::from_secs(180),
            RunOpts { cancel: Some(ctx.cancel_flag()), on_stdout_line: None },
        );
        match res {
            Ok(r) if r.cancelled => return Err(CANCELLED.into()),
            Ok(r) if r.success() && produced.is_file() => {
                let dest = unique_path(&out_dir, &format!("{stem}{}", o.suffix), &fmt);
                match finish(&produced, &input, &dest) {
                    Ok(item) => result.outputs.push(item),
                    Err(e) => fail(&mut result, e),
                }
            }
            Ok(r) => fail(&mut result, format!("ImageMagick gagal membaca atau menulis gambar ini. {}", tail(&r.stderr))),
            Err(e) => fail(&mut result, e),
        }
        let _ = std::fs::remove_file(&produced);
        ctx.progress((i + 1) as f64 / inputs.len() as f64 * 100.0);
    }
    Ok(result)
}

/// Ubah ukuran banyak gambar sekaligus. `mode`: width, height, percent, atau box (muat di dalam kotak).
#[allow(clippy::too_many_arguments)]
pub fn image_resize_inner(
    ctx: &Ctx,
    inputs: &[String],
    out_dir: &str,
    mode: &str,
    width: u32,
    height: u32,
    percent: u32,
    no_upscale: bool,
    format: &str,
    quality: u8,
    strip: bool,
) -> Result<JobResult, String> {
    let shrink = if no_upscale { ">" } else { "" };
    let (geometry, label) = match mode {
        "width" if (1..=20_000).contains(&width) => (format!("{width}x{shrink}"), format!("{width}w")),
        "height" if (1..=20_000).contains(&height) => (format!("x{height}{shrink}"), format!("{height}h")),
        "percent" if (1..=1000).contains(&percent) => {
            // Persen di atas 100 adalah memperbesar, jadi tidak dilakukan bila dilarang.
            let g = if no_upscale && percent > 100 { "100%".to_string() } else { format!("{percent}%") };
            (g, format!("{percent}persen"))
        }
        "box" if (1..=20_000).contains(&width) && (1..=20_000).contains(&height) => {
            (format!("{width}x{height}{shrink}"), format!("{width}x{height}"))
        }
        "width" | "height" | "percent" | "box" => {
            return Err("Isi ukuran yang valid (lebih dari 0 dan tidak terlalu besar).".into())
        }
        other => return Err(format!("Cara menentukan ukuran tidak dikenal: {other}.")),
    };
    image_convert_inner(
        ctx,
        inputs,
        out_dir,
        &ImageOpts {
            format: format.to_string(),
            quality,
            max_width: 0,
            strip,
            geometry: Some(geometry),
            suffix: format!("-{label}"),
        },
    )
}

#[tauri::command]
#[allow(clippy::too_many_arguments)]
pub async fn image_resize(
    app: AppHandle,
    inputs: Vec<String>,
    out_dir: String,
    mode: String,
    width: u32,
    height: u32,
    percent: u32,
    no_upscale: bool,
    format: String,
    quality: u8,
    strip: bool,
    job_id: Option<String>,
) -> Result<JobResult, String> {
    blocking(move || {
        let ctx = Ctx::new(app, job_id);
        image_resize_inner(&ctx, &inputs, &out_dir, &mode, width, height, percent, no_upscale, &format, quality, strip)
    })
    .await
}

#[tauri::command]
pub async fn image_convert(
    app: AppHandle,
    inputs: Vec<String>,
    out_dir: String,
    format: String,
    quality: u8,
    max_width: u32,
    strip: bool,
    job_id: Option<String>,
) -> Result<JobResult, String> {
    blocking(move || {
        let ctx = Ctx::new(app, job_id);
        image_convert_inner(
            &ctx,
            &inputs,
            &out_dir,
            &ImageOpts { format, quality, max_width, strip, ..Default::default() },
        )
    })
    .await
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::engines::find_engine;
    use crate::proc::{capture, run};
    use std::fs;

    fn opts(format: &str) -> ImageOpts {
        ImageOpts { format: format.into(), quality: 80, ..Default::default() }
    }

    fn mk(dir: &Path, name: &str, extra: &[&str]) -> std::path::PathBuf {
        let magick = find_engine("imagemagick").unwrap();
        let out = dir.join(name);
        let mut args: Vec<String> = vec!["-size".into(), "80x60".into(), "gradient:red-blue".into()];
        args.extend(extra.iter().map(|s| s.to_string()));
        args.push(out.display().to_string());
        let r = run(&magick, &args, Duration::from_secs(30)).unwrap();
        assert!(r.success(), "ImageMagick gagal membuat gambar contoh: {}", r.stderr);
        out
    }

    fn identify(file: &Path, fmt: &str) -> String {
        let magick = find_engine("imagemagick").unwrap();
        capture(&magick, &["identify", "-format", fmt, &format!("{}[0]", file.display())]).unwrap_or_default()
    }

    #[test]
    fn args_cover_resize_strip_and_alpha_rules() {
        let o = ImageOpts { format: "jpg".into(), quality: 70, max_width: 800, strip: true, ..Default::default() };
        let a = magick_args(Path::new("/a/foto.png"), Path::new("/o/x.jpg"), &o);
        assert_eq!(a[0], "/a/foto.png[0]");
        assert!(a.contains(&"-strip".to_string()));
        assert!(a.windows(2).any(|w| w == ["-resize", "800x>"]));
        assert!(a.windows(2).any(|w| w == ["-alpha", "remove"]));
        assert!(a.windows(2).any(|w| w == ["-quality", "70"]));
        let g = magick_args(Path::new("/a/anim.gif"), Path::new("/o/x.gif"), &opts("gif"));
        assert_eq!(g[0], "/a/anim.gif", "GIF ke GIF tidak boleh dipotong ke frame pertama");
        let h = magick_args(Path::new("/a/f.png"), Path::new("/o/x.heic"), &opts("heic"));
        assert!(h.windows(2).any(|w| w == ["-depth", "8"]), "HEIC harus 8-bit agar kompatibel");
        let i = magick_args(Path::new("/a/logo.png"), Path::new("/o/x.ico"), &opts("ico"));
        assert!(i.iter().any(|x| x.starts_with("icon:auto-resize")));
    }

    #[test]
    fn rejects_bad_settings_before_running() {
        let c = Ctx::detached();
        let mut o = opts("exe");
        assert!(image_convert_inner(&c, &["/a.png".into()], "/tmp", &o).unwrap_err().contains("tidak dikenal"));
        o = opts("png");
        o.quality = 0;
        assert!(image_convert_inner(&c, &["/a.png".into()], "/tmp", &o).unwrap_err().contains("Kualitas"));
        assert!(image_convert_inner(&c, &[], "/tmp", &opts("png")).unwrap_err().contains("Belum ada"));
    }

    #[test]
    fn converts_to_every_output_format_with_the_right_signature() {
        if find_engine("imagemagick").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let src = mk(t.path(), "asal.png", &[]);
        let outdir = t.path().join("hasil");
        fs::create_dir(&outdir).unwrap();
        for fmt in OUT_EXT {
            let r = image_convert_inner(&Ctx::detached(), &[src.display().to_string()], outdir.to_str().unwrap(), &opts(fmt)).unwrap();
            assert!(r.errors.is_empty(), "{fmt}: {:?}", r.errors);
            let bytes = fs::read(&r.outputs[0].path).unwrap();
            let ok = match *fmt {
                "png" => bytes.starts_with(b"\x89PNG"),
                "jpg" => bytes.starts_with(&[0xFF, 0xD8, 0xFF]),
                "webp" => &bytes[8..12] == b"WEBP",
                "avif" => &bytes[4..8] == b"ftyp" && bytes[8..32].windows(4).any(|w| w == b"avif"),
                "heic" => &bytes[4..8] == b"ftyp" && [&b"heic"[..], b"heix", b"mif1"].iter().any(|brand| &bytes[8..12] == *brand),
                "tiff" => bytes.starts_with(b"II*\0") || bytes.starts_with(b"MM\0*"),
                "bmp" => bytes.starts_with(b"BM"),
                "gif" => bytes.starts_with(b"GIF8"),
                "ico" => bytes.starts_with(&[0, 0, 1, 0]),
                "pdf" => bytes.starts_with(b"%PDF"),
                _ => false,
            };
            assert!(ok, "tanda tangan berkas {fmt} salah");
        }
        // Semuanya masuk ke folder tujuan dengan nama berbeda-beda, tidak saling menimpa.
        assert_eq!(fs::read_dir(&outdir).unwrap().count(), OUT_EXT.len());
    }

    #[test]
    fn heic_input_can_be_read_back() {
        if find_engine("imagemagick").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let heic = mk(t.path(), "foto.heic", &[]);
        let out = t.path().join("o");
        fs::create_dir(&out).unwrap();
        let r = image_convert_inner(&Ctx::detached(), &[heic.display().to_string()], out.to_str().unwrap(), &opts("jpg")).unwrap();
        assert!(r.errors.is_empty(), "{:?}", r.errors);
        assert!(fs::read(&r.outputs[0].path).unwrap().starts_with(&[0xFF, 0xD8]));
    }

    #[test]
    fn resize_only_shrinks_and_strip_removes_metadata() {
        if find_engine("imagemagick").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let src = mk(t.path(), "asal.jpg", &["-set", "comment", "RAHASIA-LOKASI"]);
        let out = t.path().join("o");
        fs::create_dir(&out).unwrap();
        let ctx = Ctx::detached();
        let input = vec![src.display().to_string()];

        let mut o = opts("jpg");
        o.max_width = 40;
        let r = image_convert_inner(&ctx, &input, out.to_str().unwrap(), &o).unwrap();
        assert_eq!(identify(Path::new(&r.outputs[0].path), "%w"), "40");

        o.max_width = 4000; // lebih besar dari asli: tidak boleh diperbesar
        let r = image_convert_inner(&ctx, &input, out.to_str().unwrap(), &o).unwrap();
        assert_eq!(identify(Path::new(&r.outputs[0].path), "%w"), "80");
        assert!(identify(Path::new(&r.outputs[0].path), "%c").contains("RAHASIA"), "tanpa strip, komentar harus ikut");

        o.strip = true;
        let r = image_convert_inner(&ctx, &input, out.to_str().unwrap(), &o).unwrap();
        assert!(!identify(Path::new(&r.outputs[0].path), "%c").contains("RAHASIA"), "strip harus membuang metadata");
    }

    #[test]
    fn one_broken_file_does_not_stop_the_batch() {
        if find_engine("imagemagick").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let good = mk(t.path(), "bagus.png", &[]);
        let bad = t.path().join("rusak.png");
        fs::write(&bad, b"ini bukan gambar").unwrap();
        let out = t.path().join("o");
        fs::create_dir(&out).unwrap();
        let r = image_convert_inner(&Ctx::detached(), &[bad.display().to_string(), good.display().to_string()], out.to_str().unwrap(), &opts("webp")).unwrap();
        assert_eq!(r.outputs.len(), 1);
        assert_eq!(r.errors.len(), 1);
        assert!(r.errors[0].input.ends_with("rusak.png"));
    }

    fn dims(file: &Path) -> String {
        identify(file, "%wx%h")
    }

    #[test]
    fn resize_modes_produce_the_expected_dimensions() {
        if find_engine("imagemagick").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let src = mk(t.path(), "asal.png", &[]); // 80 x 60
        let out = t.path().join("o");
        fs::create_dir(&out).unwrap();
        let ctx = Ctx::detached();
        let input = vec![src.display().to_string()];
        let run = |mode: &str, w: u32, h: u32, p: u32, no_up: bool| {
            let r = image_resize_inner(&ctx, &input, out.to_str().unwrap(), mode, w, h, p, no_up, "same", 85, false).unwrap();
            assert!(r.errors.is_empty(), "{mode}: {:?}", r.errors);
            r.outputs[0].path.clone()
        };
        assert_eq!(dims(Path::new(&run("width", 40, 0, 0, false))), "40x30");
        assert_eq!(dims(Path::new(&run("height", 0, 30, 0, false))), "40x30");
        assert_eq!(dims(Path::new(&run("percent", 0, 0, 50, false))), "40x30");
        assert_eq!(dims(Path::new(&run("box", 100, 100, 0, false))), "100x75");
        assert_eq!(dims(Path::new(&run("box", 40, 40, 0, false))), "40x30");
        // Dilarang memperbesar: ukuran asal tetap.
        assert_eq!(dims(Path::new(&run("width", 500, 0, 0, true))), "80x60");
        assert_eq!(dims(Path::new(&run("percent", 0, 0, 300, true))), "80x60");
        // Memperbesar bila diizinkan.
        assert_eq!(dims(Path::new(&run("width", 160, 0, 0, false))), "160x120");
    }

    #[test]
    fn resize_names_say_the_size_and_never_overwrite() {
        if find_engine("imagemagick").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let src = mk(t.path(), "foto.jpg", &[]);
        let out = t.path().join("o");
        fs::create_dir(&out).unwrap();
        let ctx = Ctx::detached();
        let input = vec![src.display().to_string()];
        let a = image_resize_inner(&ctx, &input, out.to_str().unwrap(), "width", 40, 0, 0, false, "same", 85, false).unwrap();
        let b = image_resize_inner(&ctx, &input, out.to_str().unwrap(), "width", 40, 0, 0, false, "same", 85, false).unwrap();
        assert!(a.outputs[0].path.ends_with("foto-40w.jpg"), "{}", a.outputs[0].path);
        assert!(b.outputs[0].path.ends_with("foto-40w-1.jpg"), "{}", b.outputs[0].path);
    }

    #[test]
    fn same_format_keeps_each_input_format_and_converts_unwritable_ones() {
        assert_eq!(resolve_format(Path::new("/a/x.JPEG"), "same"), "jpg");
        assert_eq!(resolve_format(Path::new("/a/x.png"), "same"), "png");
        assert_eq!(resolve_format(Path::new("/a/x.tif"), "same"), "tiff");
        assert_eq!(resolve_format(Path::new("/a/x.svg"), "same"), "png");
        assert_eq!(resolve_format(Path::new("/a/x.png"), "webp"), "webp");
    }

    #[test]
    fn resize_rejects_nonsense_before_running() {
        let c = Ctx::detached();
        let one = vec!["/a.png".to_string()];
        let e = |mode: &str, w, h, p| image_resize_inner(&c, &one, "/tmp", mode, w, h, p, false, "same", 85, false).unwrap_err();
        assert!(e("width", 0, 0, 0).contains("ukuran yang valid"));
        assert!(e("height", 0, 0, 0).contains("ukuran yang valid"));
        assert!(e("percent", 0, 0, 5000).contains("ukuran yang valid"));
        assert!(e("box", 10, 0, 0).contains("ukuran yang valid"));
        assert!(e("diagonal", 10, 10, 10).contains("tidak dikenal"));
    }
}
