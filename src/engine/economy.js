// اقتصاد النقاط والستريك.
// تكسب نقاط من: الإجابات الصحيحة، السلاسل المتتالية (combo)، إكمال الجلسات، الستريك اليومي، القصص.
// تصرفها على: التلميحات، المعلومات، فتح القصص والألعاب، تجميد الستريك.

import { ECONOMY } from '../config.js';
import { addDays, daysBetween } from '../core/date.js';

const LEDGER_MAX = 120;

export function addPoints(state, amount, reason, { ledger = true } = {}) {
  if (!amount) return 0;
  const e = state.economy;
  e.points += amount;
  e.earned += amount;
  if (ledger) pushLedger(e, amount, reason);
  return amount;
}

export function spend(state, amount, reason) {
  const e = state.economy;
  if (e.points < amount) return false;
  e.points -= amount;
  e.spent += amount;
  pushLedger(e, -amount, reason);
  return true;
}

export const canAfford = (state, amount) => state.economy.points >= amount;

/** يضيف نقاطاً ضمن حد يومي (caps): يرجع ما أُضيف فعلاً */
export function addCapped(state, kind, amount, reason, todayKey) {
  const c = state.economy.caps;
  if (c.day !== todayKey) { c.day = todayKey; c.aiStory = 0; c.voice = 0; c.listen = 0; }
  const room = Math.max(0, (ECONOMY.dailyCaps[kind] ?? Infinity) - (c[kind] || 0));
  const got = Math.min(amount, room);
  if (got > 0) { c[kind] = (c[kind] || 0) + got; addPoints(state, got, reason); }
  return got;
}

/** سجل في دفتر النقاط بدون تغيير الرصيد (لتلخيص نقاط جلسة أُضيفت تدريجياً) */
export function logLedger(state, amount, reason) {
  pushLedger(state.economy, amount, reason);
}

function pushLedger(e, amount, reason) {
  e.ledger.push({ at: Date.now(), amount, reason });
  if (e.ledger.length > LEDGER_MAX) e.ledger.splice(0, e.ledger.length - LEDGER_MAX);
}

/**
 * يُستدعى عند فتح الموقع: إذا فاتك يوم، يستخدم "تجميد الستريك" تلقائياً إن وُجد، وإلا يبدأ الستريك من جديد.
 * يرجع أحداثاً لعرضها للمستخدم.
 */
export function dailyCheck(state, todayKey) {
  const e = state.economy;
  const events = [];
  if (!e.lastGoalDay || e.streak === 0) return events;
  const gap = daysBetween(e.lastGoalDay, todayKey);
  if (gap <= 1) return events;
  const missed = gap - 1;
  if (e.freezes >= missed) {
    e.freezes -= missed;
    e.lastGoalDay = addDays(todayKey, -1);
    pushLedger(e, 0, `تجميد الستريك حمى سلسلتك (${missed} يوم)`);
    events.push({ kind: 'freeze', text: `فاتك ${missed === 1 ? 'يوم' : missed + ' أيام'}، تجميد الستريك حمى سلسلتك (${e.streak} يوم)` });
  } else {
    events.push({ kind: 'lost', text: `انقطع الستريك بعد ${e.streak} يوم. ابدأ سلسلة جديدة اليوم` });
    e.streak = 0;
  }
  return events;
}

/** الستريك الفعّال للعرض (صفر إذا انقطع ولم يُعالج بعد) */
export function displayStreak(state, todayKey) {
  const e = state.economy;
  if (!e.lastGoalDay) return 0;
  const gap = daysBetween(e.lastGoalDay, todayKey);
  if (gap <= 1) return e.streak;
  return e.freezes >= gap - 1 ? e.streak : 0;
}

/**
 * يُستدعى بعد كل إجابة: إذا وصل المستخدم لهدف اليوم لأول مرة → يزيد الستريك ويمنح المكافأة.
 */
export function checkDailyGoal(state, todayKey) {
  const e = state.economy;
  const d = state.stats.daily[todayKey];
  if (!d || d.answers < state.profile.dailyGoal || e.lastGoalDay === todayKey) return null;

  const continued = e.lastGoalDay && daysBetween(e.lastGoalDay, todayKey) === 1;
  e.streak = continued ? e.streak + 1 : 1;
  e.best = Math.max(e.best, e.streak);
  e.lastGoalDay = todayKey;

  const bonus = ECONOMY.earn.streakBase + Math.min(e.streak, ECONOMY.earn.streakCap);
  addPoints(state, bonus, `ستريك اليوم (${e.streak} يوم)`);
  d.points = (d.points || 0) + bonus;

  let milestone = null;
  const reward = ECONOMY.milestones[e.streak];
  if (reward && !e.milestones.includes(e.streak)) {
    e.milestones.push(e.streak);
    addPoints(state, reward, `إنجاز: ستريك ${e.streak} يوم`);
    milestone = { days: e.streak, reward };
  }
  return { streak: e.streak, bonus, milestone };
}

export function buyFreeze(state) {
  const e = state.economy;
  if (e.freezes >= ECONOMY.maxFreezes) return { ok: false, reason: `الحد الأقصى ${ECONOMY.maxFreezes} تجميد` };
  if (!spend(state, ECONOMY.spend.streakFreeze, 'شراء تجميد ستريك')) return { ok: false, reason: 'نقاطك لا تكفي' };
  e.freezes += 1;
  return { ok: true };
}

/** أشكال الواجهة: تُفتح مرة واحدة وتبقى لك */
export const ownsSkin = (state, skin) => !skin.price || state.economy.unlocked.skins.includes(skin.id);

export function buySkin(state, skin) {
  if (ownsSkin(state, skin)) return { ok: true, already: true };
  if (!spend(state, skin.price, `شكل: ${skin.name}`)) return { ok: false, missing: skin.price - state.economy.points };
  state.economy.unlocked.skins.push(skin.id);
  return { ok: true };
}

/** الألعاب: لعبة مجانية يومياً لكل نوع، بعدها برسوم بسيطة. والمكافآت لأول مرتين يومياً فقط. */
export function gamePlayInfo(state, gameId, todayKey) {
  const g = state.economy.games;
  const plays = g.day === todayKey ? g.plays[gameId] || 0 : 0;
  return { plays, free: plays === 0, cost: plays === 0 ? 0 : ECONOMY.spend.extraGame, rewarded: plays < ECONOMY.rewardedGamesPerDay };
}

export function startGame(state, gameId, todayKey) {
  const g = state.economy.games;
  if (g.day !== todayKey) { g.day = todayKey; g.plays = {}; }
  const info = gamePlayInfo(state, gameId, todayKey);
  if (info.cost && !spend(state, info.cost, `لعبة إضافية`)) return { ok: false };
  g.plays[gameId] = (g.plays[gameId] || 0) + 1;
  return { ok: true, rewarded: info.rewarded };
}
