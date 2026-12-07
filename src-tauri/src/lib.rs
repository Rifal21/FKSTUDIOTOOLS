mod common;
mod engines;
mod links;
mod proc;
mod tools;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            engines::engines,
            common::cancel_job,
            links::open_external,
            tools::office::document_convert,
            tools::office::documents_to_pdf,
            tools::office::pdf_to_word,
            tools::pdf::pdf_compress,
            tools::pdf::pdf_protect,
            tools::pdf::pdf_to_images,
            tools::pdf::pdf_repair,
            tools::pdf::pdf_extract_images,
            tools::image::image_convert,
            tools::image::image_resize,
            tools::media::media_convert,
        ])
        .run(tauri::generate_context!())
        .expect("FKStudio Tools gagal dijalankan");
}
