mod engines;
mod proc;
mod tools;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            engines::engines,
            tools::office_to_pdf,
            tools::pdf_compress,
        ])
        .run(tauri::generate_context!())
        .expect("FKStudio Tools gagal dijalankan");
}
