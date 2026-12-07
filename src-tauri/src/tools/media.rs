//! Video dan audio memakai ffmpeg asli di komputer: jauh lebih cepat dari versi WebAssembly.

use crate::common::*;
use crate::engines::{find, find_engine};
use crate::proc::{capture, run_ex, RunOpts};
use std::path::{Path, PathBuf};
use std::time::Duration;
use tauri::AppHandle;

const IN_EXT: &[&str] = &[
    "mp4", "mkv", "webm", "mov", "avi", "flv", "wmv", "m4v", "mpg", "mpeg", "3gp", "ts", "gif", "mp3",
    "m4a", "aac", "ogg", "opus", "flac", "wav", "wma", "aiff",
];
const VIDEO_OUT: &[&str] = &["mp4", "mkv", "webm", "gif"];
const AUDIO_OUT: &[&str] = &["mp3", "m4a", "ogg", "opus", "flac", "wav"];

fn level(quality: &str) -> Result<usize, String> {
    match quality {
        "tinggi" => Ok(0),
        "seimbang" => Ok(1),
        "kecil" => Ok(2),
        other => Err(format!("Tingkat kualitas tidak dikenal: {other}.")),
    }
}

/// Susun argumen ffmpeg. Fungsi murni supaya mudah diuji tanpa menjalankan ffmpeg.
pub fn ffmpeg_args(
    input: &Path,
    output: &Path,
    format: &str,
    quality: &str,
    max_height: u32,
) -> Result<Vec<String>, String> {
    let q = level(quality)?;
    if !VIDEO_OUT.contains(&format) && !AUDIO_OUT.contains(&format) {
        return Err(format!("Format tujuan tidak dikenal: {format}."));
    }
    if max_height > 8000 {
        return Err("Tinggi maksimum terlalu besar.".into());
    }
    let mut a: Vec<String> = ["-hide_banner", "-nostdin", "-y", "-loglevel", "error", "-i"]
        .iter()
        .map(|s| s.to_string())
        .collect();
    a.push(input.display().to_string());

    let s = |v: &[&str]| v.iter().map(|x| x.to_string()).collect::<Vec<_>>();
    let scale = (max_height > 0).then(|| format!("scale=-2:'min({max_height},ih)'"));
    match format {
        "mp4" | "mkv" => {
            a.extend(s(&["-map", "0:v:0?", "-map", "0:a:0?", "-sn", "-dn"]));
            if let Some(f) = &scale {
                a.extend(["-vf".into(), f.clone()]);
            }
            let crf = ["20", "23", "28"][q];
            let ab = ["192k", "128k", "96k"][q];
            a.extend(s(&["-c:v", "libx264", "-preset", "medium", "-crf", crf, "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", ab]));
            if format == "mp4" {
                a.extend(s(&["-movflags", "+faststart"]));
            }
        }
        "webm" => {
            a.extend(s(&["-map", "0:v:0?", "-map", "0:a:0?", "-sn", "-dn"]));
            if let Some(f) = &scale {
                a.extend(["-vf".into(), f.clone()]);
            }
            let crf = ["28", "32", "38"][q];
            let ab = ["160k", "128k", "96k"][q];
            a.extend(s(&["-c:v", "libvpx-vp9", "-crf", crf, "-b:v", "0", "-deadline", "good", "-cpu-used", "4", "-row-mt", "1", "-c:a", "libopus", "-b:a", ab]));
        }
        "gif" => {
            let width = [640, 480, 320][q];
            let vf = format!(
                "fps=12,scale='min({width},iw)':-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse"
            );
            a.extend(s(&["-map", "0:v:0", "-an", "-vf"]));
            a.push(vf);
            a.extend(s(&["-loop", "0"]));
        }
        audio => {
            a.extend(s(&["-vn", "-map", "0:a:0"]));
            match audio {
                "mp3" => a.extend(s(&["-c:a", "libmp3lame", "-q:a", ["0", "2", "5"][q]])),
                "m4a" => a.extend(s(&["-c:a", "aac", "-b:a", ["256k", "192k", "128k"][q]])),
                "ogg" => a.extend(s(&["-c:a", "libvorbis", "-q:a", ["6", "4", "2"][q]])),
                "opus" => a.extend(s(&["-c:a", "libopus", "-b:a", ["160k", "128k", "96k"][q]])),
                "flac" => a.extend(s(&["-c:a", "flac"])),
                _ => a.extend(s(&["-c:a", "pcm_s16le"])),
            }
        }
    }
    a.extend(s(&["-progress", "pipe:1", "-nostats"]));
    a.push(output.display().to_string());
    Ok(a)
}

/// Persentase dari baris `out_time_us=...` / `out_time_ms=...` (keduanya mikrodetik) keluaran -progress.
pub fn parse_progress(line: &str, duration_secs: f64) -> Option<f64> {
    if duration_secs <= 0.0 {
        return None;
    }
    let (_, v) = line.split_once('=')?;
    if !(line.starts_with("out_time_us=") || line.starts_with("out_time_ms=")) {
        return None;
    }
    let micros: f64 = v.trim().parse().ok()?;
    Some((micros / 1_000_000.0 / duration_secs * 100.0).clamp(0.0, 99.0))
}

fn ffprobe_path(ffmpeg: &Path) -> Option<PathBuf> {
    let sibling = ffmpeg.with_file_name("ffprobe");
    if sibling.is_file() { Some(sibling) } else { find(&["ffprobe"]) }
}

fn duration_of(ffmpeg: &Path, input: &Path) -> f64 {
    ffprobe_path(ffmpeg)
        .and_then(|p| {
            capture(&p, &["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", &input.display().to_string()])
        })
        .and_then(|s| s.trim().parse::<f64>().ok())
        .unwrap_or(0.0)
}

pub fn media_convert_inner(
    ctx: &Ctx,
    input: &str,
    output: &str,
    format: &str,
    quality: &str,
    max_height: u32,
) -> Result<JobResult, String> {
    let input = check_input(input, IN_EXT)?;
    let output = check_output(&input, output, format)?;
    let tmp = TempDir::new()?;
    let produced = tmp.path().join(format!("hasil.{format}"));
    let args = ffmpeg_args(&input, &produced, format, quality, max_height)?;
    let ffmpeg = require("ffmpeg")?;
    let duration = duration_of(&ffmpeg, &input);

    let send = ctx.progress_sender();
    let res = run_ex(
        &ffmpeg,
        &args,
        Duration::from_secs(4 * 3600),
        RunOpts {
            cancel: Some(ctx.cancel_flag()),
            on_stdout_line: Some(Box::new(move |line| {
                if let Some(p) = parse_progress(line, duration) {
                    send(p);
                }
            })),
        },
    )?;
    if res.cancelled {
        return Err(CANCELLED.into());
    }
    if !res.success() {
        return Err(format!(
            "ffmpeg gagal mengubah file ini (mungkin formatnya rusak atau codec belum terpasang). {}",
            tail(&res.stderr)
        ));
    }
    ctx.progress(100.0);
    finish(&produced, &input, &output).map(single)
}

pub fn ffmpeg_available() -> bool {
    find_engine("ffmpeg").is_some()
}

#[tauri::command]
pub async fn media_convert(
    app: AppHandle,
    input: String,
    output: String,
    format: String,
    quality: String,
    max_height: u32,
    job_id: Option<String>,
) -> Result<JobResult, String> {
    blocking(move || {
        let ctx = Ctx::new(app, job_id);
        media_convert_inner(&ctx, &input, &output, &format, &quality, max_height)
    })
    .await
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::proc::run;
    use std::fs;
    use std::sync::atomic::Ordering;

    fn flag(args: &[String], key: &str) -> Option<String> {
        args.windows(2).find(|w| w[0] == key).map(|w| w[1].clone())
    }

    #[test]
    fn args_pick_codecs_per_format_and_quality() {
        let i = Path::new("/a/in.mov");
        let o = Path::new("/b/out");
        let mp4 = ffmpeg_args(i, o, "mp4", "kecil", 720).unwrap();
        assert_eq!(flag(&mp4, "-c:v").as_deref(), Some("libx264"));
        assert_eq!(flag(&mp4, "-crf").as_deref(), Some("28"));
        assert!(mp4.contains(&"scale=-2:'min(720,ih)'".to_string()));
        assert!(mp4.contains(&"+faststart".to_string()));
        let hi = ffmpeg_args(i, o, "mp4", "tinggi", 0).unwrap();
        assert_eq!(flag(&hi, "-crf").as_deref(), Some("20"));
        assert!(!hi.iter().any(|x| x.starts_with("scale=")));
        let webm = ffmpeg_args(i, o, "webm", "seimbang", 0).unwrap();
        assert_eq!(flag(&webm, "-c:v").as_deref(), Some("libvpx-vp9"));
        let mp3 = ffmpeg_args(i, o, "mp3", "seimbang", 0).unwrap();
        assert!(mp3.contains(&"-vn".to_string()));
        assert_eq!(flag(&mp3, "-q:a").as_deref(), Some("2"));
        let gif = ffmpeg_args(i, o, "gif", "tinggi", 0).unwrap();
        assert!(gif.contains(&"-an".to_string()));
        assert!(gif.iter().any(|x| x.contains("palettegen") && x.contains("min(640,iw)")));
        assert_eq!(mp4.last().unwrap(), "/b/out");
    }

    #[test]
    fn args_reject_unknown_settings() {
        let i = Path::new("/a/in.mp4");
        let o = Path::new("/b/out");
        assert!(ffmpeg_args(i, o, "exe", "kecil", 0).is_err());
        assert!(ffmpeg_args(i, o, "mp4", "ultra", 0).is_err());
        assert!(ffmpeg_args(i, o, "mp4", "kecil", 99_999).is_err());
    }

    #[test]
    fn progress_lines_become_percentages() {
        assert_eq!(parse_progress("out_time_us=5000000", 10.0), Some(50.0));
        assert_eq!(parse_progress("out_time_ms=2500000", 10.0), Some(25.0));
        assert_eq!(parse_progress("out_time_us=99000000", 10.0), Some(99.0), "tidak melebihi 99 sebelum selesai");
        assert_eq!(parse_progress("out_time_us=N/A", 10.0), None);
        assert_eq!(parse_progress("frame=12", 10.0), None);
        assert_eq!(parse_progress("out_time_us=1000", 0.0), None, "durasi tak diketahui: tanpa persentase");
    }

    fn sample_video(dir: &Path) -> PathBuf {
        let ffmpeg = find_engine("ffmpeg").expect("ffmpeg");
        let out = dir.join("contoh.mp4");
        let args: Vec<String> = [
            "-y", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc=duration=2:size=320x240:rate=15", "-f", "lavfi",
            "-i", "sine=frequency=440:duration=2", "-shortest", "-pix_fmt", "yuv420p",
        ]
        .iter()
        .map(|s| s.to_string())
        .chain([out.display().to_string()])
        .collect();
        let r = run(&ffmpeg, &args, Duration::from_secs(60)).unwrap();
        assert!(r.success() && out.is_file(), "ffmpeg gagal membuat video contoh: {}", r.stderr);
        out
    }

    #[test]
    fn ffmpeg_converts_to_every_format_with_the_right_signature() {
        if !ffmpeg_available() {
            return;
        }
        let t = TempDir::new().unwrap();
        let src = sample_video(t.path());
        for fmt in VIDEO_OUT.iter().chain(AUDIO_OUT) {
            let dst = t.path().join(format!("hasil.{fmt}"));
            let q = if *fmt == "webm" { "kecil" } else { "seimbang" };
            media_convert_inner(&Ctx::detached(), src.to_str().unwrap(), dst.to_str().unwrap(), fmt, q, 0)
                .unwrap_or_else(|e| panic!("{fmt}: {e}"));
            let b = fs::read(&dst).unwrap();
            let ok = match *fmt {
                "mp4" | "m4a" => &b[4..8] == b"ftyp",
                "mkv" | "webm" => b.starts_with(&[0x1A, 0x45, 0xDF, 0xA3]),
                "gif" => b.starts_with(b"GIF8"),
                "mp3" => b.starts_with(b"ID3") || b.starts_with(&[0xFF]),
                "ogg" | "opus" => b.starts_with(b"OggS"),
                "flac" => b.starts_with(b"fLaC"),
                "wav" => b.starts_with(b"RIFF"),
                _ => false,
            };
            assert!(ok, "tanda tangan berkas {fmt} salah");
        }
    }

    #[test]
    fn downscaling_only_shrinks() {
        if !ffmpeg_available() {
            return;
        }
        let t = TempDir::new().unwrap();
        let src = sample_video(t.path());
        let ffprobe = ffprobe_path(&find_engine("ffmpeg").unwrap()).expect("ffprobe");
        let height = |f: &Path| {
            capture(&ffprobe, &["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=height", "-of", "csv=p=0", &f.display().to_string()])
                .unwrap()
                .trim()
                .to_string()
        };
        let small = t.path().join("kecil.mp4");
        media_convert_inner(&Ctx::detached(), src.to_str().unwrap(), small.to_str().unwrap(), "mp4", "kecil", 120).unwrap();
        assert_eq!(height(&small), "120");
        let big = t.path().join("besar.mp4");
        media_convert_inner(&Ctx::detached(), src.to_str().unwrap(), big.to_str().unwrap(), "mp4", "kecil", 1080).unwrap();
        assert_eq!(height(&big), "240", "tidak boleh diperbesar melebihi aslinya");
    }

    #[test]
    fn a_cancelled_job_stops_and_leaves_no_output() {
        if !ffmpeg_available() {
            return;
        }
        let t = TempDir::new().unwrap();
        let src = sample_video(t.path());
        let dst = t.path().join("batal.mp4");
        let ctx = Ctx::detached();
        ctx.cancel_flag().store(true, Ordering::Relaxed);
        let err = media_convert_inner(&ctx, src.to_str().unwrap(), dst.to_str().unwrap(), "mp4", "seimbang", 0).unwrap_err();
        assert_eq!(err, CANCELLED);
        assert!(!dst.exists());
    }

    #[test]
    fn a_broken_file_reports_ffmpegs_reason() {
        if !ffmpeg_available() {
            return;
        }
        let t = TempDir::new().unwrap();
        let bad = t.path().join("rusak.mp4");
        fs::write(&bad, b"bukan video").unwrap();
        let err = media_convert_inner(&Ctx::detached(), bad.to_str().unwrap(), t.path().join("x.mp3").to_str().unwrap(), "mp3", "seimbang", 0).unwrap_err();
        assert!(err.contains("ffmpeg gagal"), "{err}");
    }
}
