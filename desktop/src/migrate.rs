//! أول تشغيل بعد نسخة Electron (1.0 إلى 1.2): ينسخ التقدّم والإعدادات والبودكاست المحمّل كما هي.
//! الاثنان Chromium ونفس العنوان، فالملفات نفسها تشتغل. الأصل يبقى مكانه ولا يُحذف.

use std::{
    fs, io,
    os::windows::fs::OpenOptionsExt,
    path::{Path, PathBuf},
};

const PARTS: [&str; 5] = ["IndexedDB", "Local Storage", "WebStorage", "Service Worker", "File System"];

pub enum Outcome {
    Nothing,
    Moved,
    /// النسخة القديمة مفتوحة الآن وتكتب في الملفات
    Busy,
}

pub fn run(data_dir: &Path) -> io::Result<Outcome> {
    let Some(old) = std::env::var_os("APPDATA").map(|p| PathBuf::from(p).join("Masar")) else { return Ok(Outcome::Nothing) };
    let new = data_dir.join("EBWebView");
    let db = old.join("IndexedDB").join("http_masar.localhost_0.indexeddb.leveldb");
    if new.exists() || !db.is_dir() {
        return Ok(Outcome::Nothing);
    }
    let lock = db.join("LOCK");
    if lock.exists() && fs::OpenOptions::new().read(true).write(true).share_mode(0).open(&lock).is_err() {
        return Ok(Outcome::Busy);
    }
    // النسخ إلى مجلد مؤقت ثم تغيير اسمه: لو انقطع في النص يعيد من البداية المرة الجاية
    let tmp = data_dir.join("EBWebView.moving");
    if tmp.exists() {
        fs::remove_dir_all(&tmp)?;
    }
    for part in PARTS {
        copy(&old.join(part), &tmp.join("Default").join(part))?;
    }
    fs::rename(&tmp, &new)?;
    Ok(Outcome::Moved)
}

fn copy(from: &Path, to: &Path) -> io::Result<()> {
    if !from.is_dir() {
        return Ok(());
    }
    fs::create_dir_all(to)?;
    for item in fs::read_dir(from)? {
        let item = item?;
        let target = to.join(item.file_name());
        if item.file_type()?.is_dir() {
            copy(&item.path(), &target)?;
        } else if item.file_name() != "LOCK" {
            fs::copy(item.path(), target)?;
        }
    }
    Ok(())
}
