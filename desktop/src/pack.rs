//! يقرأ masar.pak (يبنيه tools/pack-app.mjs): ملفات الواجهة كلها في ملف واحد.
//! النسخة المحمولة: الملف ملصوق بآخر exe. النسخة المثبّتة: ملف بجانب exe.

use std::{collections::HashMap, fs::File, io, os::windows::fs::FileExt, path::Path};

const MAGIC: &[u8; 8] = b"MASARPK1";
const TAIL: u64 = 24;

struct Entry {
    at: u64,
    len: usize,
    /// الحجم بعد فك الضغط، وصفر يعني الملف محفوظ بدون ضغط
    raw: usize,
}

pub struct Pack {
    file: File,
    index: HashMap<String, Entry>,
}

fn bad(what: &str) -> io::Error {
    io::Error::new(io::ErrorKind::InvalidData, what)
}

fn read_at(file: &File, at: u64, len: usize) -> io::Result<Vec<u8>> {
    let mut buf = vec![0; len];
    let mut done = 0;
    while done < len {
        match file.seek_read(&mut buf[done..], at + done as u64)? {
            0 => return Err(bad("short read")),
            n => done += n,
        }
    }
    Ok(buf)
}

impl Pack {
    pub fn find() -> io::Result<Self> {
        let exe = std::env::current_exe()?;
        Self::open(&exe).or_else(|_| Self::open(&exe.with_file_name("masar.pak")))
    }

    pub fn open(path: &Path) -> io::Result<Self> {
        let file = File::open(path)?;
        let size = file.metadata()?.len();
        let tail = read_at(&file, size.checked_sub(TAIL).ok_or_else(|| bad("too small"))?, TAIL as usize)?;
        if &tail[16..] != MAGIC {
            return Err(bad("no pack"));
        }
        let num = |i: usize| u64::from_le_bytes(tail[i..i + 8].try_into().unwrap());
        let (index_len, body_len) = (num(0), num(8));
        let index_at = size.checked_sub(TAIL).and_then(|n| n.checked_sub(index_len)).ok_or_else(|| bad("index"))?;
        let base = index_at.checked_sub(body_len).ok_or_else(|| bad("body"))?;
        let json: serde_json::Value = serde_json::from_slice(&read_at(&file, index_at, index_len as usize)?)?;
        let mut index = HashMap::new();
        for (name, v) in json.as_object().ok_or_else(|| bad("index"))? {
            let n = |i: usize| v[i].as_u64().ok_or_else(|| bad("entry"));
            let (at, len, raw) = (n(0)?, n(1)?, n(2)?);
            if at.checked_add(len).is_none_or(|end| end > body_len) {
                return Err(bad("entry range"));
            }
            index.insert(name.clone(), Entry { at: base + at, len: len as usize, raw: raw as usize });
        }
        Ok(Self { file, index })
    }

    /// None: لا يوجد ملف بهذا الاسم. الأسماء من الفهرس فقط، فلا طريق لأي ملف خارج التطبيق.
    pub fn get(&self, name: &str) -> Option<io::Result<Vec<u8>>> {
        let e = self.index.get(name)?;
        Some(read_at(&self.file, e.at, e.len).and_then(|data| {
            if e.raw == 0 {
                return Ok(data);
            }
            miniz_oxide::inflate::decompress_to_vec_with_limit(&data, e.raw).map_err(|_| bad("inflate"))
        }))
    }
}
