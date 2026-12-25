// مخزن الحالة: مصدر واحد للحقيقة + حفظ تلقائي + اشتراك بالتغييرات.

import { storage } from './storage.js';
import { createInitialState, migrate } from './schema.js';
import { hasProgress } from './transfer.js';
import { UNDO_DAYS } from '../config.js';

const MAX_LOGS = 20000; // سجل المراجعات (لتحليل الذاكرة والمعايرة)
const listeners = new Set();
let state = null;
let logs = [];
let saveTimer = null;
let undo = null; // { at, reason, state, logs }: ما كان على الجهاز قبل آخر تصفير أو استبدال

export async function initStore() {
  const saved = await storage.get('state');
  state = saved ? migrate(saved) : createInitialState();
  logs = (await storage.get('logs')) || [];
  undo = (await storage.get('undo')) || null;
  if (undo && Date.now() > undoUntil()) await dropUndo();
  listenToOtherTabs();
  storage.persist();
  const flushNow = () => { flush(); };
  addEventListener('pagehide', flushNow);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushNow();
  });
  return state;
}

export const getState = () => state;
export const getLogs = () => logs;

/** عدّل الحالة عبر دالة؛ يُحفظ تلقائياً ويُبلّغ المشتركين */
export function update(mutator, { silent = false } = {}) {
  const result = mutator(state);
  scheduleSave();
  if (!silent) emit();
  return result;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  for (const fn of [...listeners]) { // نسخة: مستمع قد يلغي اشتراكه أو يضيف غيره أثناء الدوران
    try { fn(state); } catch (e) { console.error(e); }
  }
}

export function addLog(entry) {
  logs.push(entry);
  if (logs.length > MAX_LOGS) logs.splice(0, logs.length - MAX_LOGS);
  scheduleSave();
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 400);
}

export async function flush() {
  clearTimeout(saveTimer);
  if (!state) return;
  await storage.set('state', state);
  await storage.set('logs', logs);
}

// ---- استبدال كل التقدّم: استلام ملف، أو تصفير، أو تراجع ----
// كل استبدال يحفظ ما قبله أولاً ويتأكد من حفظه، فلا يوجد مسار يمسح التقدّم بضغطة ولا رجعة فيها.

const undoUntil = () => undo.at + UNDO_DAYS * 864e5;

/** { at, until, reason: 'reset' | 'import', state } أو null */
export const undoInfo = () => undo && { at: undo.at, until: undoUntil(), reason: undo.reason, state: undo.state };

async function replaceAll(nextState, nextLogs, reason) {
  clearTimeout(saveTimer);
  if (hasProgress(state)) {
    const snap = { at: Date.now(), reason, state: structuredClone(state), logs: [...logs] };
    await storage.set('undo', snap);
    if ((await storage.get('undo'))?.at !== snap.at) throw new Error('ما قدرت أحفظ نسخة التراجع، فما غيّرت شي. فضّ مساحة على الجهاز وجرّب');
    undo = snap;
  }
  const before = [state, logs];
  state = nextState;
  logs = nextLogs;
  try { await flush(); } catch (err) { [state, logs] = before; throw err; }
  channel?.postMessage('replaced');
  emit();
}

export const importProgress = (data) => replaceAll(migrate(data.state), data.logs, 'import');
export const resetAll = () => replaceAll(createInitialState(), [], 'reset');

export async function restoreUndo() {
  if (!undo) return;
  const back = undo;
  await replaceAll(migrate(back.state), back.logs, 'import');
  if (undo === back) await dropUndo(); // ما كان هنا تقدّم جديد، وإلا فهو محفوظ الآن مكانها والتراجع نفسه له رجعة
}

export async function dropUndo() {
  undo = null;
  await storage.del('undo');
}

// نافذة ثانية مفتوحة عندها التقدّم القديم، ولو حفظته رجع فوق الجديد: نعيد تحميلها بدون حفظ
let channel = null;
function listenToOtherTabs() {
  if (channel || !globalThis.BroadcastChannel) return;
  channel = new BroadcastChannel('masar-progress');
  channel.onmessage = () => { clearTimeout(saveTimer); state = null; location.reload(); };
}
