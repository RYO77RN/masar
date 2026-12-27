// إشعارات المتصفح — قناة توصيل التقارير.
// قنوات مستقبلية (بريد/تيليجرام) تُضاف هنا بنفس الدالة deliver(report).

import { getState } from '../core/store.js';

export const notifications = {
  get supported() { return 'Notification' in globalThis; },
  get permission() { return globalThis.Notification?.permission || 'denied'; },
  async request() {
    if (!this.supported) return 'denied';
    return Notification.requestPermission();
  },
};

/** أرسل تقريراً عبر القنوات المفعّلة */
export function deliver(report) {
  const enabled = getState()?.profile?.notifications;
  if (!enabled || !notifications.supported || Notification.permission !== 'granted') return false;
  try {
    const n = new Notification(`مسار، ${report.title}`, {
      body: report.summary,
      icon: 'assets/icons/icon-192.png',
      tag: report.id,
      dir: 'rtl',
      lang: 'ar',
    });
    n.onclick = () => { focus(); location.hash = `#/reports/${report.id}`; n.close(); };
    return true;
  } catch {
    return false;
  }
}
