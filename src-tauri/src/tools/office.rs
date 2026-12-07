//! Dokumen Office dan PDF ke Word lewat LibreOffice.

use crate::common::*;
use crate::proc::{run_ex, RunOpts};
use std::fs;
use std::path::Path;
use std::time::Duration;
use tauri::AppHandle;

const WRITER_IN: &[&str] = &["doc", "docx", "odt", "rtf", "txt"];
const CALC_IN: &[&str] = &["xls", "xlsx", "ods", "csv"];
const IMPRESS_IN: &[&str] = &["ppt", "pptx", "odp"];

/// Format tujuan yang masuk akal untuk jenis dokumen asal.
pub fn targets_for(ext: &str) -> &'static [&'static str] {
    if WRITER_IN.contains(&ext) {
        &["docx", "odt", "rtf", "txt", "pdf"]
    } else if CALC_IN.contains(&ext) {
        &["xlsx", "ods", "csv", "pdf"]
    } else if IMPRESS_IN.contains(&ext) {
        &["pptx", "odp", "pdf"]
    } else {
        &[]
    }
}

/// Nilai --convert-to LibreOffice; nama filter dipakai bila ekstensi saja ambigu.
fn convert_to(target: &str) -> &'static str {
    match target {
        "docx" => "docx:MS Word 2007 XML",
        "odt" => "odt",
        "rtf" => "rtf",
        "txt" => "txt:Text",
        "pdf" => "pdf",
        "xlsx" => "xlsx:Calc MS Excel 2007 XML",
        "ods" => "ods",
        "csv" => "csv:Text - txt - csv (StarCalc)",
        "pptx" => "pptx:Impress MS PowerPoint 2007 XML",
        "odp" => "odp",
        _ => "pdf",
    }
}

fn lo_args(
    profile: &Path,
    outdir: &Path,
    input: &Path,
    target: &str,
    infilter: Option<&str>,
) -> Vec<String> {
    let profile_uri = format!("file://{}", profile.display().to_string().replace(' ', "%20"));
    let mut a = vec![
        format!("-env:UserInstallation={profile_uri}"),
        "--headless".into(),
        "--norestore".into(),
        "--nolockcheck".into(),
    ];
    if let Some(f) = infilter {
        a.push(format!("--infilter={f}"));
    }
    a.extend([
        "--convert-to".into(),
        convert_to(target).into(),
        "--outdir".into(),
        outdir.display().to_string(),
        input.display().to_string(),
    ]);
    a
}

fn lo_convert(
    ctx: &Ctx,
    input: &Path,
    output: &Path,
    target: &str,
    infilter: Option<&str>,
) -> Result<OutputItem, String> {
    let soffice = require("libreoffice")?;
    let tmp = TempDir::new()?;
    // Profil terpisah agar tidak bentrok dengan LibreOffice yang sedang terbuka.
    lo_convert_in(ctx, &soffice, &tmp.path().join("profile"), tmp.path(), input, output, target, infilter)
}

/// Satu konversi memakai profil dan folder kerja yang diberikan. Batch memakai ulang profil yang
/// sama supaya LibreOffice tidak menyiapkan profil baru untuk setiap file.
#[allow(clippy::too_many_arguments)]
fn lo_convert_in(
    ctx: &Ctx,
    soffice: &Path,
    profile: &Path,
    work: &Path,
    input: &Path,
    output: &Path,
    target: &str,
    infilter: Option<&str>,
) -> Result<OutputItem, String> {
    let outdir = work.join("out");
    let _ = fs::remove_dir_all(&outdir);
    fs::create_dir_all(&outdir).map_err(|e| e.to_string())?;
    let args = lo_args(profile, &outdir, input, target, infilter);
    let res = run_ex(
        soffice,
        &args,
        Duration::from_secs(300),
        RunOpts { cancel: Some(ctx.cancel_flag()), on_stdout_line: None },
    )?;
    if res.cancelled {
        return Err(CANCELLED.into());
    }
    let stem = input.file_stem().ok_or("Nama file asal kosong.")?;
    let produced = outdir.join(stem).with_extension(target);
    if !res.success() && !produced.is_file() {
        return Err(format!("LibreOffice gagal mengubah file ini. {}", tail(&res.stderr)));
    }
    finish(&produced, input, output)
}

pub fn document_convert_inner(
    ctx: &Ctx,
    input: &str,
    output: &str,
    target: &str,
) -> Result<JobResult, String> {
    let all: Vec<&str> = [WRITER_IN, CALC_IN, IMPRESS_IN].concat();
    let input = check_input(input, &all)?;
    let ext = ext_of(&input);
    if !targets_for(&ext).contains(&target) {
        return Err(format!(
            "Dokumen .{ext} tidak bisa diubah ke .{target}. Pilihan: {}.",
            targets_for(&ext).iter().map(|t| format!(".{t}")).collect::<Vec<_>>().join(", ")
        ));
    }
    let output = check_output(&input, output, target)?;
    lo_convert(ctx, &input, &output, target, None).map(single)
}

const MAX_BATCH: usize = 200;

/// Ubah banyak dokumen Office sekaligus menjadi PDF. Satu file gagal tidak menghentikan sisanya.
pub fn documents_to_pdf_inner(ctx: &Ctx, inputs: &[String], out_dir: &str) -> Result<JobResult, String> {
    if inputs.is_empty() {
        return Err("Belum ada dokumen yang dipilih.".into());
    }
    if inputs.len() > MAX_BATCH {
        return Err(format!("Maksimal {MAX_BATCH} dokumen sekali proses."));
    }
    let out_dir = check_dir(out_dir)?;
    let soffice = require("libreoffice")?;
    let tmp = TempDir::new()?;
    let profile = tmp.path().join("profile");
    let all: Vec<&str> = [WRITER_IN, CALC_IN, IMPRESS_IN].concat();
    let mut result = JobResult::default();

    for (i, raw) in inputs.iter().enumerate() {
        if ctx.is_cancelled() {
            return Err(CANCELLED.into());
        }
        let outcome = check_input(raw, &all).and_then(|input| {
            let stem = input.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_else(|| "dokumen".into());
            let dest = unique_path(&out_dir, &stem, "pdf");
            lo_convert_in(ctx, &soffice, &profile, tmp.path(), &input, &dest, "pdf", None)
        });
        match outcome {
            Ok(item) => result.outputs.push(item),
            Err(e) if e == CANCELLED => return Err(e),
            Err(message) => result.errors.push(ItemError { input: raw.clone(), message }),
        }
        ctx.progress((i + 1) as f64 / inputs.len() as f64 * 100.0);
    }
    Ok(result)
}

pub fn pdf_to_word_inner(ctx: &Ctx, input: &str, output: &str) -> Result<JobResult, String> {
    let input = check_input(input, &["pdf"])?;
    let output = check_output(&input, output, "docx")?;
    lo_convert(ctx, &input, &output, "docx", Some("writer_pdf_import")).map(single)
}

#[tauri::command]
pub async fn document_convert(
    app: AppHandle,
    input: String,
    output: String,
    target: String,
    job_id: Option<String>,
) -> Result<JobResult, String> {
    blocking(move || {
        let ctx = Ctx::new(app, job_id);
        document_convert_inner(&ctx, &input, &output, &target)
    })
    .await
}

#[tauri::command]
pub async fn documents_to_pdf(
    app: AppHandle,
    inputs: Vec<String>,
    out_dir: String,
    job_id: Option<String>,
) -> Result<JobResult, String> {
    blocking(move || {
        let ctx = Ctx::new(app, job_id);
        documents_to_pdf_inner(&ctx, &inputs, &out_dir)
    })
    .await
}

#[tauri::command]
pub async fn pdf_to_word(
    app: AppHandle,
    input: String,
    output: String,
    job_id: Option<String>,
) -> Result<JobResult, String> {
    blocking(move || {
        let ctx = Ctx::new(app, job_id);
        pdf_to_word_inner(&ctx, &input, &output)
    })
    .await
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::engines::find_engine;

    #[test]
    fn targets_follow_the_document_family() {
        assert!(targets_for("docx").contains(&"odt"));
        assert!(!targets_for("docx").contains(&"xlsx"));
        assert!(targets_for("csv").contains(&"xlsx"));
        assert!(targets_for("pptx").contains(&"pdf"));
        assert!(targets_for("exe").is_empty());
    }

    #[test]
    fn libreoffice_profile_path_is_url_safe() {
        let a = lo_args(Path::new("/tmp/a b/p"), Path::new("/o"), Path::new("/i.docx"), "pdf", None);
        assert_eq!(a[0], "-env:UserInstallation=file:///tmp/a%20b/p");
    }

    #[test]
    fn infilter_goes_before_convert_to() {
        let a = lo_args(Path::new("/p"), Path::new("/o"), Path::new("/i.pdf"), "docx", Some("writer_pdf_import"));
        let f = a.iter().position(|x| x == "--infilter=writer_pdf_import").unwrap();
        let c = a.iter().position(|x| x == "--convert-to").unwrap();
        assert!(f < c);
        assert_eq!(a[c + 1], "docx:MS Word 2007 XML");
    }

    #[test]
    fn rejects_impossible_target_before_running_anything() {
        let t = TempDir::new().unwrap();
        let f = t.path().join("a.docx");
        fs::write(&f, b"x").unwrap();
        let err = document_convert_inner(&Ctx::detached(), f.to_str().unwrap(), "/tmp/x.xlsx", "xlsx").unwrap_err();
        assert!(err.contains("tidak bisa diubah"), "{err}");
    }

    fn lo() -> bool {
        find_engine("libreoffice").is_some()
    }

    #[test]
    fn libreoffice_converts_text_through_several_formats() {
        if !lo() {
            return;
        }
        let t = TempDir::new().unwrap();
        let ctx = Ctx::detached();
        let txt = t.path().join("catatan.txt");
        fs::write(&txt, "Halo dari FKStudio Tools\nBaris kedua").unwrap();
        for target in ["pdf", "docx", "odt", "rtf"] {
            let out = t.path().join(format!("catatan-hasil.{target}"));
            document_convert_inner(&ctx, txt.to_str().unwrap(), out.to_str().unwrap(), target)
                .unwrap_or_else(|e| panic!("{target}: {e}"));
            let head = fs::read(&out).unwrap();
            let magic: &[u8] = match target {
                "pdf" => b"%PDF",
                "rtf" => b"{\\rtf",
                _ => b"PK",
            };
            assert!(head.starts_with(magic), "{target} bukan format yang benar");
        }
    }

    #[test]
    fn libreoffice_turns_csv_into_xlsx() {
        if !lo() {
            return;
        }
        let t = TempDir::new().unwrap();
        let csv = t.path().join("data.csv");
        fs::write(&csv, "nama,nilai\nA,1\nB,2\n").unwrap();
        let out = t.path().join("data.xlsx");
        document_convert_inner(&Ctx::detached(), csv.to_str().unwrap(), out.to_str().unwrap(), "xlsx").unwrap();
        assert!(fs::read(&out).unwrap().starts_with(b"PK"));
    }

    #[test]
    fn libreoffice_imports_a_pdf_into_docx() {
        if !lo() || find_engine("ghostscript").is_none() {
            return;
        }
        let t = TempDir::new().unwrap();
        let pdf = crate::tools::pdf::tests_support::make_pdf(t.path());
        let out = t.path().join("hasil.docx");
        pdf_to_word_inner(&Ctx::detached(), pdf.to_str().unwrap(), out.to_str().unwrap()).unwrap();
        assert!(fs::read(&out).unwrap().starts_with(b"PK"));
    }

    #[test]
    fn batch_to_pdf_converts_each_file_and_reports_the_broken_one() {
        if !lo() {
            return;
        }
        let t = TempDir::new().unwrap();
        let a = t.path().join("satu.txt");
        let b = t.path().join("dua.csv");
        fs::write(&a, "Halo satu").unwrap();
        fs::write(&b, "x,y\n1,2\n").unwrap();
        let bad = t.path().join("rusak.exe");
        fs::write(&bad, b"bukan dokumen").unwrap();
        let out = t.path().join("hasil");
        fs::create_dir(&out).unwrap();
        let inputs: Vec<String> = [&a, &bad, &b].iter().map(|p| p.display().to_string()).collect();
        let r = documents_to_pdf_inner(&Ctx::detached(), &inputs, out.to_str().unwrap()).unwrap();
        assert_eq!(r.outputs.len(), 2, "{:?}", r.errors);
        assert_eq!(r.errors.len(), 1);
        assert!(r.errors[0].input.ends_with("rusak.exe"));
        for o in &r.outputs {
            assert!(fs::read(&o.path).unwrap().starts_with(b"%PDF"));
        }
        // Dijalankan lagi ke folder yang sama: nama baru, tidak menimpa.
        let again = documents_to_pdf_inner(&Ctx::detached(), &inputs[..1], out.to_str().unwrap()).unwrap();
        assert!(again.outputs[0].path.ends_with("satu-1.pdf"), "{}", again.outputs[0].path);
    }

    #[test]
    fn batch_to_pdf_rejects_empty_and_oversized_lists() {
        let c = Ctx::detached();
        assert!(documents_to_pdf_inner(&c, &[], "/tmp").unwrap_err().contains("Belum ada"));
        let many: Vec<String> = (0..=MAX_BATCH).map(|i| format!("/x{i}.docx")).collect();
        assert!(documents_to_pdf_inner(&c, &many, "/tmp").unwrap_err().contains("Maksimal"));
    }
}
