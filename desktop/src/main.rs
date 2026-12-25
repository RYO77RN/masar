//! تطبيق مسار لويندوز: نافذة WebView2 بغلاف Rust (Tauri)، والواجهة هي ملفات الموقع نفسها من masar.pak.
//! لا أوامر مكشوفة للصفحة، ولا خادم، ولا منفذ مفتوح.
#![windows_subsystem = "windows"]

mod migrate;
mod pack;
mod serve;
mod shell;

use std::{
    fs,
    path::{Path, PathBuf},
    sync::{Arc, Mutex},
    time::Duration,
};

use serde_json::{json, Value};
use tauri::{
    webview::{Color, NewWindowResponse, PageLoadEvent, PermissionKind, PermissionResponse},
    AppHandle, Manager, Url, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent,
};

const ID: &str = "com.masar.english";

/// كل ما تعرفه الصفحة عن التطبيق: أنه تطبيق سطح مكتب، وزر يفتح إعدادات اللغة في ويندوز
const BRIDGE: &str = "Object.defineProperty(window,'masarDesktop',{value:Object.freeze({\
openLanguageSettings:()=>fetch('/__app/language-settings',{method:'POST'}).then(()=>{})})});";

/// الثلاثة الأولى قيم المكتبة الافتراضية (تضيع لو كتبنا غيرها)، والباقي حتى يكمل الصوت والمكالمة والنافذة مصغّرة
const BROWSER_ARGS: &str = "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection \
--autoplay-policy=no-user-gesture-required --disable-background-timer-throttling \
--disable-renderer-backgrounding --disable-backgrounding-occluded-windows";

fn main() {
    if tauri::webview_version().is_err() {
        if shell::ask("مسار يحتاج مكوّن WebView2 من Microsoft، وهو غير موجود على هذا الجهاز.\n\nاضغط «موافق» لفتح صفحة تحميله المجانية، ثبّته، ثم افتح مسار.") {
            shell::open("https://developer.microsoft.com/microsoft-edge/webview2/#download");
        }
        return;
    }
    let pack = match pack::Pack::find() {
        Ok(p) => Arc::new(p),
        Err(_) => return shell::tell("ملفات مسار ناقصة أو تالفة. حمّل التطبيق من جديد وثبّته، وتقدّمك محفوظ."),
    };
    // --data-dir للاختبار ولمن يريد تقدّمه على فلاش: يفصل البيانات عن النسخة المثبّتة
    let custom = std::env::args().find_map(|a| a.strip_prefix("--data-dir=").map(PathBuf::from));
    let mut app = tauri::Builder::default();
    if custom.is_none() {
        app = app.plugin(tauri_plugin_single_instance::init(|app, _, _| focus(app)));
    }
    let server = serve::Server::start(pack.clone());
    let result = app
        .register_asynchronous_uri_scheme_protocol(serve::SCHEME, move |_, req, res| server.handle(req, res))
        .setup(move |app| {
            let dir = match custom {
                Some(d) => d,
                None => app.path().local_data_dir()?.join(ID),
            };
            fs::create_dir_all(&dir)?;
            match migrate::run(&dir) {
                Ok(migrate::Outcome::Busy) => {
                    shell::tell("النسخة القديمة من مسار مفتوحة الآن. أقفلها ثم افتح النسخة الجديدة، حتى ينتقل تقدّمك كاملاً.");
                    std::process::exit(0);
                }
                Ok(_) => {}
                Err(e) => {
                    shell::tell(&format!("ما قدرنا ننقل تقدّمك من النسخة القديمة ({e}).\nتقدّمك القديم ما زال محفوظاً. أعد تشغيل الجهاز وافتح مسار من جديد."));
                    std::process::exit(1);
                }
            }
            open_window(app.handle(), dir, pack)?;
            Ok(())
        })
        .run(tauri::generate_context!());
    if let Err(e) = result {
        shell::tell(&format!("تعذّر فتح مسار.\n{e}"));
    }
}

fn focus(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

/// الروابط الخارجية تفتح في متصفح المستخدم، والنافذة نفسها لا تغادر التطبيق
fn external(url: &Url) {
    if url.scheme() == "https" {
        shell::open(url.as_str());
    }
}

fn is_app(url: &Url) -> bool {
    url.scheme() == "http" && url.host_str() == Some("masar.localhost") && url.port().is_none()
}

/// نصوص الرخص داخل ملف التطبيق، فننسخ المطلوب إلى مجلد مؤقت ويفتح في المفكرة
fn open_text(pack: &pack::Pack, url: &Url) {
    let name = url.path().trim_start_matches('/');
    let Some(file) = name.rsplit('/').next().filter(|f| f.ends_with(".txt")) else { return };
    if let Some(Ok(data)) = pack.get(name) {
        let to = std::env::temp_dir().join(format!("masar-{file}"));
        if fs::write(&to, data).is_ok() {
            shell::open(&to.to_string_lossy());
        }
    }
}

fn open_window(app: &AppHandle, dir: PathBuf, pack: Arc<pack::Pack>) -> tauri::Result<()> {
    let saved = Saved::load(&dir);
    let window = WebviewWindowBuilder::new(app, "main", WebviewUrl::CustomProtocol(Url::parse(&format!("{}/", serve::ORIGIN)).unwrap()))
        .title("مسار")
        .inner_size(saved.width, saved.height)
        .min_inner_size(380.0, 560.0)
        .prevent_overflow()
        .center()
        .maximized(saved.maximized)
        .visible(false)
        .background_color(Color(0xf5, 0xf5, 0xf3, 0xff))
        .data_directory(dir.clone())
        .additional_browser_args(BROWSER_ARGS)
        .initialization_script(BRIDGE)
        .zoom_hotkeys_enabled(true)
        .general_autofill_enabled(false) // اقتراح الكتابات السابقة يكشف إجابات الإملاء
        .disable_drag_drop_handler() // استرجاع النسخة الاحتياطية من الصفحة نفسها
        .on_navigation(|url| {
            let ours = is_app(url);
            if !ours {
                external(url);
            }
            ours
        })
        .on_new_window(move |url, _| {
            if is_app(&url) {
                open_text(&pack, &url);
            } else {
                external(&url);
            }
            NewWindowResponse::Deny
        })
        .on_permission_request(|_, kind| match kind {
            PermissionKind::Microphone | PermissionKind::Notifications | PermissionKind::AutomaticDownloads => PermissionResponse::Allow,
            _ => PermissionResponse::Deny,
        })
        .on_page_load(|w, load| {
            if load.event() == PageLoadEvent::Finished && !w.is_visible().unwrap_or(true) {
                let _ = w.show();
                let _ = w.set_focus();
            }
        })
        .build()?;
    shell::attach(&window)?;
    if saved.zoom != 1.0 {
        window.set_zoom(saved.zoom)?;
    }
    // لو تعطّل تحميل الصفحة لأي سبب، تظهر النافذة بدل أن يبقى البرنامج مخفياً
    let late = window.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(8));
        if !late.is_visible().unwrap_or(true) {
            let _ = late.show();
        }
    });
    saved.follow(window, dir);
    Ok(())
}

/// حجم النافذة والتكبير بين مرة ومرة
struct Saved {
    width: f64,
    height: f64,
    zoom: f64,
    maximized: bool,
}

impl Saved {
    fn load(dir: &Path) -> Self {
        let v: Value = fs::read(dir.join("window.json")).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or(Value::Null);
        let num = |k: &str, min: f64, max: f64, or: f64| v[k].as_f64().filter(|n| (min..=max).contains(n)).unwrap_or(or);
        Self {
            width: num("width", 380.0, 8000.0, 1360.0),
            height: num("height", 560.0, 8000.0, 860.0),
            zoom: num("zoom", 0.4, 4.0, 1.0),
            maximized: v["maximized"].as_bool().unwrap_or(false),
        }
    }

    fn follow(self, window: WebviewWindow, dir: PathBuf) {
        let state = Mutex::new(self);
        let w = window.clone();
        window.on_window_event(move |event| match event {
            WindowEvent::Resized(size) if size.width > 0 => {
                let normal = !w.is_maximized().unwrap_or(false) && !w.is_minimized().unwrap_or(false) && !w.is_fullscreen().unwrap_or(false);
                if normal {
                    let size = size.to_logical::<f64>(w.scale_factor().unwrap_or(1.0));
                    let mut s = state.lock().unwrap();
                    (s.width, s.height) = (size.width, size.height);
                }
            }
            WindowEvent::CloseRequested { .. } => {
                let s = state.lock().unwrap();
                let maximized = w.is_maximized().unwrap_or(false);
                let zoom = shell::zoom(&w).unwrap_or(s.zoom);
                let data = json!({ "width": s.width.round(), "height": s.height.round(), "zoom": zoom, "maximized": maximized });
                let _ = fs::write(dir.join("window.json"), data.to_string());
            }
            _ => {}
        });
    }
}
