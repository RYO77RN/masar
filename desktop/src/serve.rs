//! يرد على http://masar.localhost/ بملفات التطبيق من داخل العملية: لا خادم ولا منفذ مفتوح.
//! نفس عنوان نسخة Electron السابقة، فالتقدّم المحفوظ (IndexedDB) يبقى مربوطاً به.

use std::{
    sync::{mpsc, Arc, Mutex},
    thread,
};

use tauri::{
    http::{header, HeaderValue, Method, Request, Response, StatusCode},
    UriSchemeResponder,
};

use crate::{pack::Pack, shell};

pub const SCHEME: &str = "masar";
pub const ORIGIN: &str = "http://masar.localhost";

/// السكربتات من التطبيق فقط (wasm للصوت الطبيعي). البودكاست من خوادم الناشرين، والاتصال https فقط،
/// ومعه المكالمة المباشرة مع Gemini (wss). والإطار الوحيد المسموح: مشغّل يوتيوب للقطات الألعاب.
const CSP: &str = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; \
style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; \
connect-src 'self' https: wss://generativelanguage.googleapis.com; font-src 'self'; frame-src https://www.youtube-nocookie.com; \
object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'";

/// محرّك الصوت يشغّل أنويته من نسخة في الذاكرة (blob)، انظر natural.worker.js. بقية الصفحات تبقى على القيد الأشد.
const VOICE_WORKER: &str = "src/services/natural.worker.js";
const VOICE_CSP: &str = "default-src 'none'; script-src 'self' blob: 'wasm-unsafe-eval'; worker-src blob:; connect-src 'self'";

type Job = (Request<Vec<u8>>, UriSchemeResponder);

pub struct Server(mpsc::Sender<Job>);

impl Server {
    /// القراءة وفك الضغط خارج خيط النافذة حتى لا تتجمّد الواجهة
    pub fn start(pack: Arc<Pack>) -> Self {
        let (tx, rx) = mpsc::channel::<Job>();
        let rx = Arc::new(Mutex::new(rx));
        for _ in 0..4 {
            let (pack, rx) = (pack.clone(), rx.clone());
            thread::spawn(move || loop {
                let job = rx.lock().unwrap().recv();
                let Ok((req, responder)) = job else { return };
                responder.respond(answer(&pack, &req));
            });
        }
        Self(tx)
    }

    pub fn handle(&self, req: Request<Vec<u8>>, responder: UriSchemeResponder) {
        let _ = self.0.send((req, responder));
    }
}

fn empty(status: StatusCode) -> Response<Vec<u8>> {
    let mut res = Response::new(Vec::new());
    *res.status_mut() = status;
    res
}

fn answer(pack: &Pack, req: &Request<Vec<u8>>) -> Response<Vec<u8>> {
    let path = req.uri().path();
    if req.method() == Method::POST && path == "/__app/language-settings" {
        shell::open("ms-settings:regionlanguage");
        return empty(StatusCode::NO_CONTENT);
    }
    if req.method() != Method::GET && req.method() != Method::HEAD {
        return empty(StatusCode::METHOD_NOT_ALLOWED);
    }
    let Some(mut name) = decode(path.trim_start_matches('/')) else { return empty(StatusCode::BAD_REQUEST) };
    if name.is_empty() || name.ends_with('/') {
        name.push_str("index.html");
    }
    match pack.get(&name) {
        None => empty(StatusCode::NOT_FOUND),
        Some(Err(_)) => empty(StatusCode::INTERNAL_SERVER_ERROR),
        Some(Ok(data)) => {
            let mut res = Response::new(if req.method() == Method::HEAD { Vec::new() } else { data });
            let h = res.headers_mut();
            h.insert(header::CONTENT_TYPE, HeaderValue::from_static(mime(&name)));
            h.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-cache"));
            h.insert(header::X_CONTENT_TYPE_OPTIONS, HeaderValue::from_static("nosniff"));
            h.insert(header::CONTENT_SECURITY_POLICY, HeaderValue::from_static(if name == VOICE_WORKER { VOICE_CSP } else { CSP }));
            h.insert("cross-origin-opener-policy", HeaderValue::from_static("same-origin"));
            h.insert("cross-origin-embedder-policy", HeaderValue::from_static("credentialless"));
            res
        }
    }
}

fn mime(name: &str) -> &'static str {
    match name.rsplit('.').next().unwrap_or("") {
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "text/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "webmanifest" => "application/manifest+json; charset=utf-8",
        "txt" => "text/plain; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "ico" => "image/x-icon",
        "mp4" => "video/mp4",
        "woff2" => "font/woff2",
        "wasm" => "application/wasm",
        _ => "application/octet-stream",
    }
}

fn decode(s: &str) -> Option<String> {
    let mut out = Vec::with_capacity(s.len());
    let mut bytes = s.bytes();
    while let Some(b) = bytes.next() {
        if b != b'%' {
            out.push(b);
            continue;
        }
        let hex = |c: u8| (c as char).to_digit(16);
        out.push((hex(bytes.next()?)? * 16 + hex(bytes.next()?)?) as u8);
    }
    String::from_utf8(out).ok()
}
