//! ما يحتاجه التطبيق من ويندوز مباشرة: فتح الروابط، رسالة، وقائمة الزر الأيمن.

use tauri::{AppHandle, Runtime, WebviewWindow};
use webview2_com::{
    AcceleratorKeyPressedEventHandler, CallDevToolsProtocolMethodCompletedHandler, ContextMenuRequestedEventHandler,
    Microsoft::Web::WebView2::Win32::{
        ICoreWebView2, ICoreWebView2ContextMenuRequestedEventArgs, ICoreWebView2Deferral, ICoreWebView2_11,
        COREWEBVIEW2_KEY_EVENT_KIND, COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN,
    },
};
use windows::{
    core::{w, Interface, BOOL, HSTRING, PCWSTR, PWSTR},
    Win32::{
        Foundation::{HWND, POINT},
        Graphics::Dwm::{DwmSetWindowAttribute, DWMWA_CLOAK},
        UI::{
            Input::KeyboardAndMouse::VK_F11,
            Shell::ShellExecuteW,
            WindowsAndMessaging::{
                AppendMenuW, CreatePopupMenu, DestroyMenu, GetCursorPos, MessageBoxW, TrackPopupMenu, IDOK,
                MB_ICONINFORMATION, MB_OK, MB_OKCANCEL, MB_RIGHT, MB_RTLREADING, MF_GRAYED, MF_STRING,
                SW_SHOWNORMAL, TPM_LAYOUTRTL, TPM_RETURNCMD,
            },
        },
    },
};

/// يفتح العنوان في برنامجه الافتراضي. المتصل يتأكد من العنوان قبل النداء.
pub fn open(target: &str) {
    unsafe {
        ShellExecuteW(None, w!("open"), &HSTRING::from(target), PCWSTR::null(), PCWSTR::null(), SW_SHOWNORMAL);
    }
}

pub fn tell(text: &str) {
    unsafe { MessageBoxW(None, &HSTRING::from(text), w!("مسار"), MB_OK | MB_ICONINFORMATION | MB_RIGHT | MB_RTLREADING) };
}

pub fn ask(text: &str) -> bool {
    let style = MB_OKCANCEL | MB_ICONINFORMATION | MB_RIGHT | MB_RTLREADING;
    unsafe { MessageBoxW(None, &HSTRING::from(text), w!("مسار"), style) == IDOK }
}

/// يُظهر النافذة بعد ما ترسم الصفحة أول لقطة، وإلا ومضت فارغة بلون فاتح قبل المقدمة الليلية.
/// WebView2 لا يرسم والنافذة مخفية، فنُظهرها محجوبة (cloak) ونرفع الحجب مع اللقطة، أو بعد نصف ثانية مهما صار.
pub fn reveal<R: Runtime>(window: &WebviewWindow<R>) {
    let hwnd = window.hwnd().map(|h| h.0 as isize).unwrap_or(0);
    cloak(hwnd, true);
    let _ = window.show();
    let _ = window.set_focus();
    let _ = window.with_webview(move |view| {
        let frame = w!(r#"{"expression":"new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))","awaitPromise":true}"#);
        let drawn = CallDevToolsProtocolMethodCompletedHandler::create(Box::new(move |_, _| {
            cloak(hwnd, false);
            Ok(())
        }));
        let _ = unsafe { view.controller().CoreWebView2().and_then(|v| v.CallDevToolsProtocolMethod(w!("Runtime.evaluate"), frame, &drawn)) };
    });
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_millis(500));
        cloak(hwnd, false);
    });
}

fn cloak(hwnd: isize, on: bool) {
    let on = BOOL::from(on);
    let _ = unsafe { DwmSetWindowAttribute(HWND(hwnd as *mut _), DWMWA_CLOAK, &on as *const BOOL as *const _, size_of::<BOOL>() as u32) };
}

/// F11 ملء الشاشة، وحماية التقدّم من الحذف التلقائي، وقائمة الزر الأيمن: قص ونسخ ولصق بالعربي فقط
pub fn attach<R: Runtime>(window: &WebviewWindow<R>) -> tauri::Result<()> {
    let win = window.clone();
    window.with_webview(move |view| {
        let controller = view.controller();
        let _ = unsafe { keys(&controller, win.clone()) };
        let _ = unsafe { controller.CoreWebView2().and_then(|v| keep_data(&v)) };
        let _ = unsafe { controller.CoreWebView2().and_then(|v| v.cast::<ICoreWebView2_11>()).and_then(|v| menu(&v, win)) };
    })
}

/// WebView2 يرفض navigator.storage.persist() بدون سؤال، فيبقى التقدّم «مؤقتاً» وقابلاً للحذف إذا امتلأ القرص.
/// هنا نسمح به لعنوان التطبيق، والصفحة تطلبه عند كل فتح (core/store.js).
unsafe fn keep_data(view: &ICoreWebView2) -> windows::core::Result<()> {
    let params = format!(r#"{{"origin":"{}","permission":{{"name":"persistent-storage"}},"setting":"granted"}}"#, crate::serve::ORIGIN);
    let done = CallDevToolsProtocolMethodCompletedHandler::create(Box::new(|_, _| Ok(())));
    unsafe { view.CallDevToolsProtocolMethod(w!("Browser.setPermission"), &HSTRING::from(params), &done) }
}

unsafe fn keys<R: Runtime>(
    controller: &webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2Controller,
    win: WebviewWindow<R>,
) -> windows::core::Result<()> {
    let handler = AcceleratorKeyPressedEventHandler::create(Box::new(move |_, args| {
        let Some(args) = args else { return Ok(()) };
        let (mut kind, mut key) = (COREWEBVIEW2_KEY_EVENT_KIND::default(), 0);
        unsafe {
            args.KeyEventKind(&mut kind)?;
            args.VirtualKey(&mut key)?;
            if kind == COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN && key == VK_F11.0 as u32 {
                args.SetHandled(true)?;
                let _ = win.set_fullscreen(!win.is_fullscreen().unwrap_or(false));
            }
        }
        Ok(())
    }));
    let mut token = Default::default();
    unsafe { controller.add_AcceleratorKeyPressed(&handler, &mut token) }
}

/// مؤشرات COM تُستخدم في خيط النافذة وحده، والغلاف فقط ليمر عبر run_on_main_thread
struct MainThread<T>(T);
unsafe impl<T> Send for MainThread<T> {}
impl<T> MainThread<T> {
    fn take(self) -> T {
        self.0
    }
}

unsafe fn menu<R: Runtime>(view: &ICoreWebView2_11, win: WebviewWindow<R>) -> windows::core::Result<()> {
    let handler = ContextMenuRequestedEventHandler::create(Box::new(move |_, args| {
        let Some(args) = args else { return Ok(()) };
        unsafe { args.SetHandled(true)? };
        let deferral = unsafe { args.GetDeferral()? };
        let hwnd = win.hwnd().map(|h| h.0 as isize).unwrap_or(0);
        let job = MainThread((args, deferral));
        let app: AppHandle<R> = tauri::Manager::app_handle(&win).clone();
        // القائمة تنتظر المستخدم، فتُفتح بعد رجوع هذا الحدث لا من داخله
        std::thread::spawn(move || {
            let _ = app.run_on_main_thread(move || {
                let (args, deferral): (ICoreWebView2ContextMenuRequestedEventArgs, ICoreWebView2Deferral) = job.take();
                unsafe {
                    let _ = popup(&args, HWND(hwnd as *mut _));
                    let _ = deferral.Complete();
                }
            });
        });
        Ok(())
    }));
    let mut token = Default::default();
    unsafe { view.add_ContextMenuRequested(&handler, &mut token) }
}

unsafe fn popup(args: &ICoreWebView2ContextMenuRequestedEventArgs, hwnd: HWND) -> windows::core::Result<()> {
    unsafe {
        let items = args.MenuItems()?;
        let mut count = 0;
        items.Count(&mut count)?;
        let menu = CreatePopupMenu()?;
        let mut any = false;
        for i in 0..count {
            let item = items.GetValueAtIndex(i)?;
            let mut name = PWSTR::null();
            item.Name(&mut name)?;
            let label = match webview2_com::take_pwstr(name).as_str() {
                "cut" => w!("قص"),
                "copy" => w!("نسخ"),
                "paste" => w!("لصق"),
                _ => continue,
            };
            let (mut id, mut on) = (0, BOOL::default());
            item.CommandId(&mut id)?;
            item.IsEnabled(&mut on)?;
            AppendMenuW(menu, if on.as_bool() { MF_STRING } else { MF_STRING | MF_GRAYED }, id as usize, label)?;
            any = true;
        }
        if any {
            let mut at = POINT::default();
            GetCursorPos(&mut at)?;
            let chosen = TrackPopupMenu(menu, TPM_RETURNCMD | TPM_LAYOUTRTL, at.x, at.y, None, hwnd, None);
            if chosen.0 != 0 {
                args.SetSelectedCommandId(chosen.0)?;
            }
        }
        DestroyMenu(menu)
    }
}

/// التكبير الحالي (Ctrl مع + أو - أو العجلة)
pub fn zoom<R: Runtime>(window: &WebviewWindow<R>) -> Option<f64> {
    let (tx, rx) = std::sync::mpsc::channel();
    window
        .with_webview(move |view| {
            let mut z = 1.0;
            if unsafe { view.controller().ZoomFactor(&mut z) }.is_ok() {
                let _ = tx.send(z);
            }
        })
        .ok()?;
    rx.recv_timeout(std::time::Duration::from_millis(300)).ok()
}
