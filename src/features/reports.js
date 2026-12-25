// صندوق التقارير + عرض التقرير (طباعة/حفظ PDF، تنزيل).
import { h, mixed, replace } from '../core/dom.js';
import { getState, update, getLogs } from '../core/store.js';
import { formatDate } from '../core/date.js';
import { buildProgressReport } from '../engine/reports.js';
import { ai } from '../services/ai.js';
import { explainPrompt, normalizeExplain } from '../engine/ai.js';
import { notifications, deliver } from '../services/notify.js';
import { icon } from '../ui/icons.js';
import { tipList } from '../ui/tips.js';
import { pageHeader, chip, toast, emptyState } from '../ui/components.js';
import { navigate } from '../core/router.js';

const KIND = { weekly: ['أسبوعي', 'brand'], alert: ['تنبيه', 'warn'], milestone: ['إنجاز', 'good'], manual: ['تقدّم', 'soft'] };

const inbox = {
  id: 'reports',
  path: '/reports',
  title: 'التقارير',
  nav: { label: 'التقارير', icon: 'chart', order: 10, href: '/reports', badge: true },
  render(ctx) {
    const s = getState();
    const perm = notifications.permission;
    const notifyBox = h('div', { class: 'card notify-box' },
      h('div', null,
        h('strong', null, icon('bell', 16), ' إرسال التقارير كإشعارات'),
        h('p', { class: 'muted small' }, 'يرسل لك مسار إشعاراً عند صدور تقرير أسبوعي أو تنبيه مهم (مثل انخفاض الدقة أو تراكم المراجعات). الإشعارات تعمل أثناء فتح الموقع في المتصفح.')),
      !notifications.supported ? chip('متصفحك لا يدعم الإشعارات', 'warn')
        : s.profile.notifications && perm === 'granted'
          ? h('button', { class: 'btn btn-ghost btn-sm', onClick: () => { update((x) => { x.profile.notifications = false; }); ctx.refresh(); } }, 'إيقاف الإشعارات')
          : h('button', { class: 'btn btn-primary btn-sm', onClick: async () => {
            const p = await notifications.request();
            if (p === 'granted') { update((x) => { x.profile.notifications = true; }); toast('تم تفعيل الإشعارات', 'good'); }
            else toast('لم يُسمح بالإشعارات من المتصفح', 'warn');
            ctx.refresh();
          } }, 'تفعيل الإشعارات'));

    const list = s.reports.length
      ? h('div', { class: 'report-list' }, s.reports.map((r) => h('a', { class: `report-item card ${r.read ? '' : 'unread'}`, href: `#/reports/${r.id}` },
        h('div', { class: 'row gap-sm' }, chip(...(KIND[r.kind] || KIND.manual)), h('small', { class: 'muted' }, formatDate(r.createdAt))),
        h('strong', null, r.title),
        h('p', { class: 'muted small' }, mixed(r.summary)))))
      : emptyState('chart', 'لا توجد تقارير بعد', 'يصدر أول تقرير أسبوعي بعد 7 أيام من بدايتك، والتنبيهات تظهر تلقائياً عند الحاجة. تقدر تنشئ تقريراً الآن.');

    return h('div', { class: 'page' },
      pageHeader('التقارير', 'نقرأ إجاباتك ونقول لك وش تركّز عليه هالأسبوع',
        h('button', { class: 'btn btn-primary', onClick: () => {
          const r = update((x) => {
            const rep = buildProgressReport(x, getLogs(), { days: 7, kind: 'manual', title: 'تقرير تقدّمك الآن' });
            x.reports.unshift(rep);
            return rep;
          });
          deliver(r);
          navigate(`/reports/${r.id}`);
        } }, icon('plus', 16), 'أنشئ تقريراً الآن')),
      notifyBox, list);
  },
};

const FOLLOW = { better: ['تحسّن', 'good'], same: ['على حاله', 'soft'], worse: ['نزل', 'warn'], wait: ['باقي نشوف', 'soft'] };

/** «اشرح لي تقريري»: بضغطة من المستخدم فقط، والشرح يُحفظ مع التقرير */
function explainBox(r) {
  if (!r.tips || (!r.ai && !(ai.ready && ai.arabic))) return null;
  const box = h('section', { class: 'report-ai' });
  const draw = (state = '') => {
    if (r.ai) {
      replace(box, h('h2', null, 'شرح Gemini لتقريرك'), h('p', null, mixed(r.ai.text)),
        r.ai.plan.length ? h('ol', null, r.ai.plan.map((x) => h('li', null, mixed(x)))) : null);
      return;
    }
    replace(box, h('button', { class: 'btn btn-soft no-print', type: 'button', disabled: state === 'busy', onClick: ask }, icon('bulb', 16), state === 'busy' ? 'يقرأ تقريرك…' : 'اشرح لي تقريري'),
      h('small', { class: 'muted no-print' }, 'يرسل أرقام هذا التقرير وكلماته لـ Gemini'));
  };
  async function ask() {
    draw('busy');
    try {
      const { system, user } = explainPrompt(r, { level: getState().profile.level });
      const out = normalizeExplain(await ai.generate({ system, messages: [{ role: 'user', text: user }], temperature: 0.5 }));
      if (!out) throw new Error('ما قدرت أقرأ الشرح. جرّب مرة ثانية.');
      update((x) => { const rr = x.reports.find((y) => y.id === r.id); if (rr) rr.ai = out; r.ai = out; }, { silent: true });
    } catch (err) { toast(err.message, 'bad', 5000); }
    draw();
  }
  draw();
  return box;
}

const view = {
  id: 'report-view',
  path: '/reports/:id',
  title: 'تقرير',
  render(ctx) {
    const r = getState().reports.find((x) => x.id === ctx.params.id);
    if (!r) return emptyState('chart', 'التقرير غير موجود', null, h('a', { class: 'btn btn-ghost', href: '#/reports' }, 'التقارير'));
    if (!r.read) update((x) => { const rr = x.reports.find((y) => y.id === r.id); if (rr) rr.read = true; });

    const tips = r.tips || r.recs || []; // recs في تقارير ما قبل 1.6
    const sections = (r.sections || []).filter((sec) => sec.items?.length).map((sec) => h('section', { class: 'report-sec' },
      h('h2', null, sec.title), h('ul', null, sec.items.map((it) => h('li', null, mixed(it))))));

    const download = () => {
      const blob = new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' });
      const a = h('a', { href: URL.createObjectURL(blob), download: `englishpath-report-${new Date(r.createdAt).toISOString().slice(0, 10)}.json` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };

    return h('div', { class: 'page report-page' },
      h('a', { href: '#/reports', class: 'link back no-print' }, icon('arrowRight', 16), 'كل التقارير'),
      h('article', { class: 'card report' },
        h('header', { class: 'report-head' },
          h('div', { class: 'row gap-sm' }, chip(...(KIND[r.kind] || KIND.manual)), h('small', { class: 'muted' }, formatDate(r.createdAt))),
          h('h1', null, r.title),
          h('p', { class: 'lead' }, mixed(r.summary))),
        r.metrics?.length ? h('div', { class: 'metrics' }, r.metrics.map((m) => h('div', { class: 'metric' }, h('strong', null, m.value), h('span', null, m.label), m.sub ? h('small', null, m.sub) : null))) : null,
        tips.length ? h('section', { class: 'report-sec' },
          h('h2', null, r.tips ? 'نصايحك' : 'التوصيات'), tipList(tips),
          r.missing ? h('p', { class: 'muted small' }, `جاوب ${r.missing} سؤال زيادة ونعرف عاداتك: وقتك الأفضل، وسرعتك، ووين تضيع`) : null) : null,
        r.follow ? h('section', { class: 'report-sec' },
          h('h2', null, `نصايح ${formatDate(r.follow.at)}`),
          h('ul', { class: 'follow' }, r.follow.items.map((x) => h('li', null, chip(...FOLLOW[x.state]), h('div', null, h('strong', null, mixed(x.title)), h('p', null, mixed(x.text))))))) : null,
        r.forecast ? h('section', { class: 'report-sec' }, h('h2', null, `متى تخلص ${r.forecast.level}؟`), h('p', null, mixed(r.forecast.text))) : null,
        explainBox(r),
        r.tips && sections.length ? h('details', { class: 'report-more' }, h('summary', null, 'كل التفاصيل'), sections) : sections),
      h('div', { class: 'row gap no-print' },
        h('button', { class: 'btn btn-ghost', onClick: (e) => { const more = e.target.closest('.report-page').querySelector('.report-more'); if (more) more.open = true; print(); } }, icon('printer', 16), 'طباعة / حفظ PDF'),
        h('button', { class: 'btn btn-ghost', onClick: download }, icon('download', 16), 'تنزيل (JSON)')));
  },
};

export default [inbox, view];
