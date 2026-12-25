// التقارير: أسبوعية تلقائية + تنبيهات ذكية عند الحاجة (انخفاض الدقة، كلمات عنيدة، تراكم، جاهزية للمستوى التالي).
// التوصيل يتم عبر services/notify.js (إشعار المتصفح) + صندوق التقارير داخل الموقع.

import { analyze } from './analytics.js';
import { answersMissing, followUp, forecast, forecastText } from './insights.js';
import { lastNDays, addDays, today } from '../core/date.js';
import { arMinutes } from '../core/time.js';
import { uid, pct, mean } from '../core/util.js';
import { levelInfo, nextLevel } from '../data/levels.js';
import { QUESTION_TYPES } from '../config.js';

const DAY = 86400000;
const MAX_REPORTS = 60;
const TIPS = 3;

function pushReport(state, report) {
  state.reports.unshift(report);
  if (state.reports.length > MAX_REPORTS) state.reports.length = MAX_REPORTS;
  return report;
}

const base = (kind, title) => ({ id: uid(), kind, title, createdAt: Date.now(), read: false });

export function buildProgressReport(state, logs, { days = 7, kind = 'weekly', title } = {}) {
  const a = analyze(state, logs);
  const pick = (end) => lastNDays(days, end).map((k) => state.stats.daily[k]).filter(Boolean);
  const daily = pick(today());
  const total = (list, f) => list.reduce((s, d) => s + (d[f] || 0), 0);
  const sum = (f) => total(daily, f);
  const answers = sum('answers');
  const correct = sum('correct');
  const acc = answers ? correct / answers : null;
  // مدة الجلسات كاملة (تشمل قراءة التصحيح) أدق من مجموع أزمنة الإجابة وحدها
  const since = Date.now() - days * 86400000;
  const sessionMs = (state.stats.sessions || []).filter((x) => x.at >= since).reduce((s, x) => s + (x.ms || 0), 0);
  const minutes = Math.round(Math.max(sessionMs, sum('ms')) / 60000);
  const activeDays = daily.filter((d) => d.answers > 0).length;
  const e = state.economy;

  const r = base(kind, title || (kind === 'weekly' ? 'تقريرك الأسبوعي' : 'تقرير تقدّمك'));
  r.period = days;
  // الدقة مقارنة بالفترة اللي قبلها (إذا فيها إجابات تكفي)
  const before = pick(addDays(today(), -days));
  const beforeN = total(before, 'answers');
  const shift = acc != null && answers >= 20 && beforeN >= 20 ? Math.round((acc - total(before, 'correct') / beforeN) * 100) : null;
  r.metrics = [
    { label: 'أيام ذاكرت فيها', value: `${activeDays}/${days}` },
    { label: 'الدقة', value: acc == null ? '–' : pct(acc), sub: shift == null ? null : shift === 0 ? 'مثل الأسبوع اللي قبله' : `${shift > 0 ? 'أعلى' : 'أقل'} بـ ${Math.abs(shift)} من اللي قبله` },
    { label: 'كلمات جديدة', value: sum('newWords') },
    { label: 'إجابات', value: answers, sub: minutes ? `في ${arMinutes(minutes)}` : null },
  ];

  r.tips = a.recommendations.slice(0, TIPS);
  r.follow = followUp(state, logs);
  const f = forecast(state);
  r.forecast = f && { level: f.level, text: forecastText(f) };
  r.missing = answersMissing(logs);

  // الباقي تفاصيل لمن يبيها
  r.sections = [{
    title: 'أرقام أخرى',
    items: [
      a.memoryHealth == null ? null : `قوة الذاكرة: ${pct(a.memoryHealth)} احتمال تتذكّر كلماتك الآن`,
      `أيام متتالية: ${e.streak}`, `النقاط: ${e.points}`,
    ].filter(Boolean),
  }];
  const skills = a.skills.filter((s) => s.n > 0);
  if (skills.length) {
    r.sections.push({
      title: 'المهارات',
      items: skills.sort((x, y) => x.acc - y.acc).map((s) => `${s.label}: ${pct(s.acc)} (${s.n} سؤال)`),
    });
  }
  r.sections.push({
    title: 'التقدّم في المستويات',
    items: a.levelProgress.filter((l) => l.total).map((l) =>
      `${l.level} (${levelInfo(l.level).name}): ${l.mastered} متقنة، ${l.learning + l.review} قيد التعلّم، من أصل ${l.total}`),
  });
  if (a.leeches.length) {
    r.sections.push({
      title: 'كلمات تحتاج انتباه',
      items: a.leeches.slice(0, 8).map((x) => `${x.e.w}، ${x.e.ar} (نُسيت ${x.c.lapses} مرات، أخطأت ${x.c.fails || 0})`),
    });
  }
  if (a.confusions.length) {
    r.sections.push({
      title: 'كلمات تخلط بينها',
      items: a.confusions.map((c) => `${c.a.w} (${c.a.ar}) ↔ ${c.b.w} (${c.b.ar})، ${c.n} مرات`),
    });
  }
  if (a.retention) {
    r.sections.push({
      title: 'مواعيد المراجعة',
      items: [
        `تذكّرت ${pct(a.retention.observed)} من الكلمات في موعدها، والمتوقّع ${pct(a.retention.predicted)}`,
        (state.engine.intervalMod || 1) < 0.95 ? 'قرّبنا مواعيد المراجعة لك' : (state.engine.intervalMod || 1) > 1.05 ? 'باعدنا مواعيد المراجعة لأن ذاكرتك أقوى من المتوقّع' : 'المواعيد مناسبة لك',
      ],
    });
  }
  r.summary = answers
    ? r.tips[0] && r.tips[0].kind !== 'praise' ? `أهم شي: ${r.tips[0].title}` : 'ماشي زين، ما لقينا نقطة ضعف واضحة'
    : `ما ذاكرت آخر ${days} أيام. جلسة قصيرة اليوم ترجّعك للمسار`;
  return r;
}

function cooled(state, key, days, now) {
  const last = state.meta.alerts[key];
  return !last || now - last >= days * DAY;
}

/** شغّل محفزات التقارير — يرجع التقارير الجديدة (لإرسال إشعار بها) */
export function runTriggers(state, logs, now = Date.now()) {
  const created = [];
  const meta = state.meta;

  // 1) التقرير الأسبوعي
  if (!meta.lastWeeklyReport) meta.lastWeeklyReport = now;
  else if (now - meta.lastWeeklyReport >= 7 * DAY) {
    meta.lastWeeklyReport = now;
    created.push(pushReport(state, buildProgressReport(state, logs, { days: 7, kind: 'weekly' })));
  }

  const totalAnswers = Object.values(state.stats.skills).reduce((s, b) => s + b.n, 0);
  if (totalAnswers < 20) return created;
  const a = analyze(state, logs, now);

  // 2) انخفاض مفاجئ في الدقة
  const sessions = state.stats.sessions.filter((s) => s.n >= 5);
  if (sessions.length >= 6 && cooled(state, 'drop', 3, now)) {
    const accOf = (s) => s.correct / s.n;
    const recent = mean(sessions.slice(-3).map(accOf));
    const before = mean(sessions.slice(-10, -3).map(accOf));
    if (before - recent >= 0.15) {
      meta.alerts.drop = now;
      const r = base('alert', 'انخفضت دقتك مؤخراً');
      r.summary = `دقتك في آخر 3 جلسات ${pct(recent)} مقابل ${pct(before)} قبلها.`;
      r.metrics = [{ label: 'آخر 3 جلسات', value: pct(recent) }, { label: 'قبلها', value: pct(before) }];
      const weak = a.reliableSkills[0];
      r.sections = [{
        title: 'الأسباب المحتملة',
        items: [
          weak ? `أضعف مهارة حالياً: ${weak.label} (${pct(weak.acc)})` : null,
          a.dueNow > 30 ? `مراجعات متراكمة: ${a.dueNow}` : null,
          'كلمات جديدة كثيرة في وقت قصير، النظام خفّفها تلقائياً',
        ].filter(Boolean),
      }];
      r.tips = a.recommendations.slice(0, TIPS);
      created.push(pushReport(state, r));
    }
  }

  // 3) كلمات عنيدة
  if (a.leeches.length >= 5 && cooled(state, 'leech', 5, now)) {
    meta.alerts.leech = now;
    const r = base('alert', `${a.leeches.length} كلمات تحتاج طريقة مختلفة`);
    r.summary = 'بعض الكلمات تتكرر أخطاؤك فيها. جرّب جلسة الكلمات الصعبة واقرأ أمثلتها بصوت عالٍ.';
    r.metrics = [{ label: 'كلمات عنيدة', value: a.leeches.length }];
    r.sections = [{ title: 'الكلمات', items: a.leeches.slice(0, 10).map((x) => `${x.e.w}، ${x.e.ar}`) }];
    r.recs = [{ kind: 'leech', icon: 'alert', text: 'جلسة مركّزة على هذه الكلمات', action: { label: 'ابدأ', route: '/review?mode=leeches' } }];
    created.push(pushReport(state, r));
  }

  // 4) تراكم المراجعات
  const backlog = Math.max(60, state.profile.dailyNew * 6);
  if (a.dueNow >= backlog && cooled(state, 'backlog', 3, now)) {
    meta.alerts.backlog = now;
    const r = base('alert', 'مراجعاتك تراكمت');
    r.summary = `عندك ${a.dueNow} كلمة مستحقة. كل يوم تأخير يضعف تذكّرها، جلسات قصيرة متكررة أفضل من جلسة طويلة.`;
    r.metrics = [{ label: 'مستحقة الآن', value: a.dueNow }, { label: 'صحة الذاكرة', value: pct(a.memoryHealth) }];
    r.sections = [];
    r.recs = [{ kind: 'backlog', icon: 'clock', text: 'ابدأ جلسة مراجعة الآن', action: { label: 'راجع', route: '/review' } }];
    created.push(pushReport(state, r));
  }

  // 5) جاهز للمستوى التالي
  const cur = a.levelProgress.find((l) => l.level === state.profile.level);
  const nxt = nextLevel(state.profile.level);
  if (cur && nxt && cur.total && cur.ratio >= 0.8 && !meta.reportedLevels.includes(cur.level)) {
    meta.reportedLevels.push(cur.level);
    const r = base('milestone', `أنت جاهز لمستوى ${nxt}`);
    r.summary = `أتقنت ${pct(cur.ratio)} من كلمات ${cur.level}. حان وقت ${nxt} (${levelInfo(nxt).name}).`;
    r.metrics = [{ label: `متقنة في ${cur.level}`, value: cur.mastered }, { label: 'من أصل', value: cur.total }];
    r.sections = [];
    r.recs = [{ kind: 'level', icon: 'trophy', text: `انجح في اختبار ${cur.level} وينفتح ${nxt}`, action: { label: 'الاختبار', route: `/test/${cur.level}` } }];
    created.push(pushReport(state, r));
  }

  return created;
}

/** ملخّص جلسة (يظهر في نهاية الجلسة ويُحفظ في الإحصاءات) */
export function sessionSummary(results) {
  const n = results.length;
  const correct = results.filter((r) => r.correct).length;
  const byType = {};
  for (const r of results) {
    if (!r.type) continue; // سؤال من دفتر الأخطاء
    const b = (byType[r.type] ||= { n: 0, ok: 0 });
    b.n += 1;
    b.ok += r.correct ? 1 : 0;
  }
  const weakType = Object.entries(byType).filter(([, b]) => b.n >= 3).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n)[0];
  return {
    n, correct, acc: n ? correct / n : 0,
    weakType: weakType && weakType[1].ok / weakType[1].n < 0.7 ? QUESTION_TYPES[weakType[0]].label : null,
  };
}
