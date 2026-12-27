// جلسة المراجعة الذكية — قلب المنصة.
import { h, en, append } from '../core/dom.js';
import { getState, update, addLog, getLogs } from '../core/store.js';
import { today, daysBetween, relativeDue, formatDuration } from '../core/date.js';
import { arSpan } from '../core/time.js';
import { pct } from '../core/util.js';
import { ECONOMY, SRS, QUESTION_TYPES } from '../config.js';
import { lexicon, POS_LABELS, TOPIC_LABELS } from '../data/lexicon.js';
import { buildQueue, processAnswer } from '../engine/session.js';
import { answerMistake, mistakeText } from '../engine/mistakes.js';
import { unitById, currentUnit, unitProgress, levelTestReady } from '../engine/path.js';
import { topStep, isStepDone } from '../engine/top.js';
import { pickType, buildQuestion, checkSpelling, spellingHint, sharesMeaning } from '../engine/questions.js';
import { addPoints, spend, checkDailyGoal, logLedger } from '../engine/economy.js';
import { calibrate, countAnswer } from '../engine/analytics.js';
import { runTriggers, sessionSummary } from '../engine/reports.js';
import { isLeech } from '../engine/scheduler.js';
import { deliver } from '../services/notify.js';
import { speech } from '../services/speech.js';
import { icon } from '../ui/icons.js';
import { questionView } from '../ui/question.js';
import { mistakeQuestion, mistakeLines } from '../ui/mistakeCard.js';
import { progressBar, ring, speakButton, levelBadge, chip, toast, emptyState } from '../ui/components.js';
import { navigate } from '../core/router.js';
import { flyPoints, pop, showResult } from '../ui/motion.js';

const SLOW = 2000; // «جلسة على مهلك»: الخيارات تنفتح بعد ثانيتين
const GRADE_TEXT = { 1: 'خطأ، سترجع لك قريباً', 2: 'صح، لكن بصعوبة', 3: 'صح', 4: 'صح وسريع' };

/** أبرز الكلمة داخل جملة المثال */
function highlight(sentence, form) {
  if (!form) return en(sentence, 'example');
  const i = sentence.toLowerCase().indexOf(form.toLowerCase());
  if (i < 0) return en(sentence, 'example');
  const span = en('', 'example');
  span.append(sentence.slice(0, i), h('mark', null, sentence.slice(i, i + form.length)), sentence.slice(i + form.length));
  return span;
}

class ReviewSession {
  constructor(ctx) {
    this.ctx = ctx;
    this.mode = ctx.query.mode || 'normal';
    this.unit = this.mode === 'unit' ? unitById(ctx.query.u) || topStep(ctx.query.u) || currentUnit(getState()) : null;
    this.slow = ctx.query.pace === 'slow';
    const max = Number(ctx.query.n) || undefined;
    const built = buildQueue(getState(), { mode: this.mode, unit: this.unit, type: ctx.query.type, max });
    this.queue = built.queue.map((it) => ({ ...it, tries: 0 }));
    this.reasons = built.reasons;
    this.done = 0;
    this.results = [];
    this.combo = 0;
    this.bestCombo = 0;
    this.points = 0;
    this.newLearned = new Set();
    this.startedAt = Date.now();

    this.el = h('div', { class: 'review' });
    this.onKey = this.onKey.bind(this);
    addEventListener('keydown', this.onKey);
    ctx.onCleanup(() => { removeEventListener('keydown', this.onKey); clearTimeout(this.holdTimer); speech.stop(); });

    if (!this.queue.length) this.renderEmpty();
    else this.next();
  }

  // ---------- الإطار ----------
  frame(body, foot) {
    const remaining = this.queue.length + (this.current ? 1 : 0);
    const progress = this.done / Math.max(1, this.done + remaining);
    this.el.replaceChildren();
    append(this.el, [
      h('div', { class: 'review-top' },
        h('button', { class: 'icon-btn', 'aria-label': 'إنهاء الجلسة', title: 'إنهاء الجلسة', onClick: () => this.finish(true) }, icon('x', 20)),
        progressBar(progress, { kind: 'road', label: 'تقدم الجلسة' }),
        this.comboPill = h('span', { class: `pill pill-combo ${this.combo >= 3 ? 'hot' : ''}`, title: 'إجابات صحيحة متتالية' }, icon('flame', 14), h('span', null, this.combo)),
        this.pointsPill = h('span', { class: 'pill pill-points', title: 'نقاط هذه الجلسة' }, icon('gem', 14), h('span', null, `+${this.points}`))),
      this.reasons.length && this.done === 0 ? h('div', { class: 'notice' }, icon('brain', 16), this.reasons.join(' ')) : null,
      h('div', { class: 'review-card card' }, body),
      foot ? h('div', { class: 'review-foot' }, foot) : null]);
  }

  next() {
    const item = this.queue.shift();
    this.current = item || null;
    if (!item) { this.finish(); return; }
    if (item.mistake) { this.renderMistake(item); return; }
    const entry = lexicon.get(item.id);
    if (!entry) { this.next(); return; }
    if (item.isNew && !item.introduced) {
      item.introduced = true;
      this.renderLearn(entry, item);
      return;
    }
    const s = getState();
    const card = s.cards[item.id];
    const type = item.type || pickType(entry, card, { skills: s.stats.skills, canListen: speech.supported, easy: item.easy });
    this.q = buildQuestion(entry, type, { confusions: s.stats.confusions });
    this.hintUsed = false;
    this.answered = false;
    this.renderQuestion();
    this.qStart = performance.now();
  }

  // ---------- بطاقة كلمة جديدة ----------
  renderLearn(entry, item) {
    this.phase = 'learn';
    const go = () => { this.queue.unshift(item); this.next(); };
    this.learnGo = go;
    this.frame(
      h('div', { class: 'learn' },
        h('div', { class: 'card-tags' }, levelBadge(entry.level), chip('كلمة جديدة', 'brand'), chip(TOPIC_LABELS[entry.topic] || entry.topic)),
        h('div', { class: 'word-big' }, en(entry.w), speakButton(entry.w, { pos: entry.pos, size: 22 })),
        h('div', { class: 'pos' }, POS_LABELS[entry.pos] || entry.pos),
        h('div', { class: 'meaning' }, entry.ar),
        entry.ex ? h('div', { class: 'example-row' }, highlight(entry.ex, entry.w), speakButton(entry.ex, { label: 'استمع للجملة' })) : null,
        h('p', { class: 'muted small' }, 'اقرأ الجملة بصوت عالٍ مرة واحدة، تتذكرها أسرع')),
      h('button', { class: 'btn btn-primary btn-lg', onClick: go, autofocus: true }, 'فهمت، اختبرني', h('kbd', null, 'Enter')));
    if (getState().profile.autoplay) speech.speak(entry.w, { pos: entry.pos });
  }

  // ---------- السؤال ----------
  renderQuestion() {
    this.phase = 'question';
    const q = this.q;
    const e = q.entry;
    const meta = QUESTION_TYPES[q.type];
    this.view = questionView(q, { onAnswer: (id) => this.answer(id) });
    ({ optionBtns: this.optionBtns, input: this.input, hintEl: this.hintEl } = this.view);
    if (this.slow && this.optionBtns) this.holdOptions(this.optionBtns);
    this.frame(
      h('div', { class: 'question' },
        h('div', { class: 'card-tags' }, levelBadge(e.level), chip(meta.short)),
        this.view.nodes),
      h('div', { class: 'foot-row' },
        h('button', { class: 'btn btn-ghost', onClick: () => this.useHint() }, icon('bulb', 16), `تلميح (${ECONOMY.spend.hint} نقاط)`),
        h('button', { class: 'btn btn-ghost', onClick: () => this.answer('__skip__') }, 'لا أعرف')));
  }

  /** الخيارات ظاهرة ولا تنضغط لحظة، عشان يقرأها كلها */
  holdOptions(btns) {
    btns.forEach((b) => { b.disabled = true; });
    const box = btns[0].parentElement;
    box.classList.add('hold');
    clearTimeout(this.holdTimer);
    this.holdTimer = setTimeout(() => { box.classList.remove('hold'); if (!this.answered) btns.forEach((b) => { b.disabled = b.classList.contains('eliminated'); }); }, SLOW);
  }

  /** نقاط الإجابة وعدّاد هدف اليوم. يُستدعى داخل update */
  award(s, correct, isProduction) {
    this.combo = correct ? this.combo + 1 : 0;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const comboBonus = correct && this.combo % 5 === 0 ? ECONOMY.earn.combo : 0;
    const pts = (correct ? (isProduction ? ECONOMY.earn.correctProduction : ECONOMY.earn.correct) : 0) + comboBonus;
    addPoints(s, pts, '', { ledger: false });
    const d = s.stats.daily[today()];
    d.points = (d.points || 0) + pts;
    return { pts, comboBonus, goal: checkDailyGoal(s, today()) };
  }

  /** حدّث العدّادات فوق السؤال وأخبره بما كسبه */
  showAward(res) {
    this.points += res.pts;
    this.done += 1;
    this.comboPill.lastChild.textContent = this.combo;
    this.comboPill.classList.toggle('hot', this.combo >= 3);
    this.pointsPill.lastChild.textContent = `+${this.points}`;
    if (this.combo) pop(this.comboPill);
    const pill = this.pointsPill;
    if (res.pts) requestAnimationFrame(() => flyPoints(this.el.querySelector('.option.correct, .spell-input, .review-card'), pill));
    if (res.comboBonus) toast(`${this.combo} إجابات صحيحة متتالية، +${res.comboBonus} نقاط`, 'good', 2000);
    if (res.goal) {
      toast(`اكتمل هدف اليوم. الستريك ${res.goal.streak} يوم، +${res.goal.bonus} نقاط`, 'good', 4500);
      if (res.goal.milestone) toast(`إنجاز جديد: ستريك ${res.goal.milestone.days} يوم، +${res.goal.milestone.reward} نقطة`, 'good', 5000);
    }
  }

  // ---------- غلطة من دفترك ----------
  renderMistake(item) {
    const m = getState().mistakes.find((x) => x.id === item.mistake);
    const text = m && mistakeText(m);
    if (!text) { this.next(); return; }
    this.phase = 'question';
    this.q = null;
    this.answered = false;
    this.input = null;
    const view = mistakeQuestion(m, { onAnswer: (ok) => this.settleMistake(item, m, text, view, ok) });
    this.optionBtns = view.optionBtns;
    this.frame(
      h('div', { class: 'question' },
        h('div', { class: 'card-tags' }, chip('من دفتر أخطائك', 'brand'), text.lesson ? chip(text.lesson.titleAr) : null),
        view.nodes),
      h('button', { class: 'btn btn-ghost', onClick: () => { if (!this.answered) { view.skip(); this.settleMistake(item, m, text, view, false); } } }, 'لا أعرف'));
    this.qStart = performance.now();
  }

  settleMistake(item, m, text, view, ok) {
    if (this.answered) return;
    this.answered = true;
    this.phase = 'feedback';
    const ms = performance.now() - this.qStart;
    const res = update((s) => {
      countAnswer(s.stats, { correct: ok, ms });
      answerMistake(s, m.id, ok);
      s.meta.lastStudyDay = today();
      return this.award(s, ok, view.production);
    });
    this.results.push({ correct: ok, ms });
    this.showAward(res);
    if (!ok && !item.tries) this.queue.splice(Math.min(SRS.relearnGap, this.queue.length), 0, { ...item, tries: 1 });
    const when = m.done ? 'ضبطتها، وطلعت من المراجعة' : `ترجع لك بعد ${arSpan(Math.max(1, daysBetween(today(), m.due)))}`;
    this.feedback(ok, h('div', { class: 'gr-err flat' }, mistakeLines({ ...text, said: ok ? '' : text.said })), when);
  }

  /** لوحة النتيجة وزر التالي */
  feedback(ok, body, footnote, title = ok ? 'صح' : 'خطأ') {
    const panel = h('div', { class: `feedback ${ok ? 'good' : 'bad'}` },
      h('div', { class: 'fb-head' }, icon(ok ? 'check' : 'x', 20), h('strong', null, title)),
      body, h('div', { class: 'muted small' }, footnote));
    this.el.querySelector('.review-foot')?.remove();
    this.el.querySelector('.review-card').append(panel);
    const nextBtn = h('button', { class: 'btn btn-primary btn-lg', onClick: () => this.next() }, 'التالي', h('kbd', null, 'Enter'));
    this.el.append(h('div', { class: 'review-foot' }, nextBtn));
    nextBtn.focus();
  }

  useHint() {
    if (this.answered || this.hintUsed) return;
    if (!update((s) => spend(s, ECONOMY.spend.hint, 'تلميح في سؤال'))) {
      toast(`تحتاج ${ECONOMY.spend.hint} نقاط للتلميح`, 'warn');
      return;
    }
    this.hintUsed = true;
    if (this.q.type === 'spell') {
      this.hintEl.textContent = `يبدأ بـ: ${spellingHint(this.q.answer)}…  (${this.q.answer.length} حروف)`;
      this.input.focus();
    } else {
      const wrong = this.optionBtns.filter((b) => b.dataset.id !== this.q.answerId);
      wrong.sort(() => Math.random() - 0.5).slice(0, 2).forEach((b) => { b.disabled = true; b.classList.add('eliminated'); });
    }
    toast('استُخدم تلميح، الكلمة ستُعتبر "صعبة" في الجدولة', 'info', 2200);
  }

  // ---------- الإجابة ----------
  answer(chosenId) {
    if (this.answered) return;
    const q = this.q;
    const ms = performance.now() - this.qStart;
    let correct;
    let typo = false;
    let chosen = null;
    if (q.type === 'spell' && chosenId === null) {
      const value = this.input.value;
      if (!value.trim()) { this.input.focus(); return; }
      ({ correct, typo } = checkSpelling(value, q.answer));
      // كتب مرادفاً صحيحاً (مثل quick بدل fast): نخبره ونعطيه فرصة أخرى بلا عقوبة
      const syn = correct ? null : lexicon.lookup(value.trim());
      if (syn && syn.id !== q.id && sharesMeaning(syn, q.entry)) {
        toast(`«${syn.w}» بنفس المعنى تقريباً، لكن المطلوب كلمة أخرى، جرّب مرة ثانية`, 'info', 3200);
        this.input.select();
        return;
      }
    } else if (chosenId === '__skip__') {
      correct = false;
    } else {
      chosen = chosenId;
      correct = chosenId === q.answerId;
    }
    this.answered = true;
    const item = this.current;
    const isProduction = q.type === 'spell';

    const res = update((s) => {
      const r = processAnswer(s, { id: q.id, type: q.type, correct, ms, hintUsed: this.hintUsed, typo, chosenId: chosen, skipped: chosenId === '__skip__' });
      return { ...r, ...this.award(s, correct, isProduction) };
    });
    addLog(res.log);
    this.showAward(res);
    if (res.wasNew) this.newLearned.add(q.id);
    this.results.push({ id: q.id, type: q.type, correct, ms, grade: res.grade });

    // إعادة جدولة داخل الجلسة
    if (!correct && item.tries < SRS.maxRetriesPerItem) {
      item.tries += 1;
      item.easy = true;
      this.queue.splice(Math.min(SRS.relearnGap, this.queue.length), 0, item);
    } else if (correct && item.isNew && !item.reinforced) {
      item.reinforced = true;
      item.easy = false;
      this.queue.splice(Math.min(4, this.queue.length), 0, item);
    }

    this.renderFeedback(correct, chosen, typo, res);
  }

  renderFeedback(correct, chosen, typo, res) {
    this.phase = 'feedback';
    const q = this.q;
    const e = q.entry;
    this.view.mark(chosen, correct);
    const card = getState().cards[q.id];
    const leech = isLeech(card);
    this.feedback(correct, [
      h('div', { class: 'fb-word' }, en(e.w, 'fb-en'), speakButton(e.w, { pos: e.pos }), h('span', { class: 'fb-ar' }, e.ar)),
      e.ex ? h('div', { class: 'example-row' }, highlight(e.ex, e.w), speakButton(e.ex, { label: 'استمع للجملة' })) : null],
    `${correct ? `المراجعة القادمة: ${relativeDue(card.due)}` : 'سترجع لك هذه الكلمة بعد قليل في نفس الجلسة.'}${leech ? ' · هذه كلمة عنيدة، جرّب تربطها بصورة أو جملة من حياتك.' : ''}`,
    typo ? 'صح مع خطأ إملائي بسيط' : GRADE_TEXT[res.grade]);
    if (!correct || q.type === 'ar2en' || q.type === 'cloze' || q.type === 'spell') {
      if (getState().profile.autoplay) speech.speak(e.w, { pos: e.pos });
    }
  }

  onKey(ev) {
    const inInput = ev.target?.tagName === 'INPUT';
    if (ev.key === 'Enter') {
      if (this.phase === 'learn') { ev.preventDefault(); this.learnGo?.(); }
      else if (this.phase === 'question' && this.q?.type === 'spell') { ev.preventDefault(); this.answer(null); }
      else if (this.phase === 'feedback') { ev.preventDefault(); this.next(); }
      return;
    }
    if (inInput) return;
    if (ev.key === ' ' && this.q && this.phase !== 'summary') { ev.preventDefault(); speech.speak(this.q.entry.w, { pos: this.q.entry.pos }); return; }
    if (this.phase === 'question' && this.optionBtns && /^[1-4]$/.test(ev.key)) {
      const b = this.optionBtns[Number(ev.key) - 1];
      if (b && !b.disabled) b.click();
    }
  }

  // ---------- النهاية ----------
  finish(early = false) {
    if (this.phase === 'summary') return;
    this.phase = 'summary';
    this.current = null;
    speech.stop();
    const summ = sessionSummary(this.results);
    if (!summ.n) { navigate('/'); return; }
    const elapsed = Date.now() - this.startedAt;

    const out = update((s) => {
      let bonus = 0;
      if (summ.n >= 10 && !early) bonus += ECONOMY.earn.sessionComplete;
      if (summ.n >= 10 && summ.correct === summ.n) bonus += ECONOMY.earn.perfectSession;
      if (this.points) logLedger(s, this.points, `جلسة مراجعة (${summ.n} سؤال)`);
      if (bonus) addPoints(s, bonus, summ.correct === summ.n && summ.n >= 10 ? 'إكمال جلسة بدون أخطاء' : 'إكمال جلسة');
      const d = s.stats.daily[today()];
      d.sessions = (d.sessions || 0) + 1;
      d.points = (d.points || 0) + bonus;
      s.stats.sessions.push({ at: Date.now(), n: summ.n, correct: summ.correct, ms: elapsed, newWords: this.newLearned.size, points: this.points + bonus, mode: this.mode });
      if (s.stats.sessions.length > 200) s.stats.sessions.splice(0, s.stats.sessions.length - 200);
      calibrate(s, getLogs());
      const reports = runTriggers(s, getLogs());
      return { bonus, reports };
    });
    out.reports.forEach(deliver);
    out.reports.forEach((r) => toast(`تقرير جديد: ${r.title}`, 'info', 5000));
    this.renderSummary(summ, elapsed, out.bonus);
  }

  renderSummary(summ, elapsed, bonus) {
    const mistakes = [...new Set(this.results.filter((r) => r.id && !r.correct).map((r) => r.id))].map((id) => lexicon.get(id));
    const total = this.points + bonus;
    this.el.replaceChildren(
      h('div', { class: 'summary card' },
        h('h2', null, 'انتهت الجلسة'),
        h('div', { class: 'summary-top' },
          ring(summ.acc, { size: 140, label: pct(summ.acc), sub: 'الدقة' }),
          h('div', { class: 'summary-stats' },
            h('div', null, h('strong', null, summ.n), h('span', null, 'سؤال')),
            h('div', null, h('strong', null, this.newLearned.size), h('span', null, 'كلمة جديدة')),
            h('div', null, h('strong', null, this.bestCombo), h('span', null, 'أطول سلسلة')),
            h('div', null, h('strong', null, `+${total}`), h('span', null, 'نقطة')),
            h('div', null, h('strong', null, formatDuration(elapsed)), h('span', null, 'الوقت')))),
        this.unitLine(),
        summ.weakType ? h('div', { class: 'notice' }, icon('target', 16), `لاحظنا صعوبة في «${summ.weakType}»، سنعطيك تمارين أكثر منها في الجلسات القادمة.`) : null,
        mistakes.length ? h('div', { class: 'mistakes' },
          h('h3', null, 'كلمات تحتاج انتباه'),
          h('ul', { class: 'word-list' }, mistakes.map((e) => h('li', null, en(e.w, 'w'), speakButton(e.w, { pos: e.pos }), h('span', { class: 'muted' }, e.ar))))) : null,
        h('div', { class: 'row-center gap wrap' },
          this.testLink('btn-primary'),
          h('button', { class: `btn ${this.testLink() ? 'btn-ghost' : 'btn-primary'}`, onClick: () => this.ctx.refresh() }, icon('refresh', 16), this.unit ? 'الدرس التالي' : 'جلسة أخرى'),
          h('a', { class: 'btn btn-ghost', href: this.unit ? (this.unit.top ? `#/top/${this.unit.n}` : `#/path/${this.unit.id}`) : '#/' }, this.unit ? (this.unit.top ? 'صفحة الخطوة' : 'صفحة الوحدة') : 'الرئيسية'))));
    showResult(this.el.firstElementChild, summ.acc >= 0.8);
  }

  /** أين وصلت في وحدتك بعد هذه الجلسة */
  unitLine() {
    const u = this.unit || currentUnit(getState());
    if (!u) return null;
    const p = unitProgress(getState(), u);
    return h('div', { class: 'unit-line' },
      h('div', { class: 'row space-between gap' }, h('strong', null, u.top ? `الخطوة ${u.n} من أشهر 3000 كلمة` : `الوحدة ${u.n}: ${u.title}`), h('span', { class: 'muted' }, `${p.learned} من ${p.total} كلمة`)),
      progressBar(p.ratio, { label: u.top ? 'كلمات الخطوة' : 'كلمات الوحدة' }),
      p.ready ? h('p', { class: 'small' }, u.top ? 'خلصت كلماتها، باقي اختبارها' : 'خلصت كلماتها. انجح في اختبارها وتنفتح الوحدة التالية') : null);
  }

  testLink(cls = '') {
    const s = getState();
    const u = this.unit || currentUnit(s);
    if (u?.top) return unitProgress(s, u).ready && !isStepDone(s, u) ? h('a', { class: `btn ${cls}`, href: `#/top/${u.n}/test` }, `اختبار الخطوة ${u.n}`) : null;
    if (u && unitProgress(s, u).ready && !s.path.done[u.id]) return h('a', { class: `btn ${cls}`, href: `#/test/${u.id}` }, `اختبار الوحدة ${u.n}`);
    if (levelTestReady(s)) return h('a', { class: `btn ${cls}`, href: `#/test/${s.profile.level}` }, `اختبار مستوى ${s.profile.level}`);
    return null;
  }

  renderEmpty() {
    const s = getState();
    const upcoming = Object.values(s.cards).filter((c) => c.reps > 0).map((c) => c.due).sort((a, b) => a - b)[0];
    const hasLeeches = Object.values(s.cards).some((c) => c.reps && (c.lapses >= 2 || isLeech(c)));
    const title = { leeches: 'لا توجد كلمات صعبة حالياً', mistakes: 'دفترك فاضي', focus: 'ما عندك كلمات تكفي لهذا التمرين' }[this.mode] || 'أنهيت مراجعاتك المستحقة';
    const test = this.mode === 'normal' ? this.testLink('btn-primary') : null;
    const when = upcoming ? `المراجعة القادمة ${relativeDue(upcoming)}. المراجعة في وقتها أقوى من المراجعة المبكرة.` : '';
    this.el.replaceChildren(emptyState('check', test ? 'خلصت كلمات وحدتك' : title,
      test ? `ما بقي إلا الاختبار عشان ينفتح لك اللي بعدها. ${when}` : when || 'أضف كلمات جديدة لتبدأ.',
      h('div', { class: 'row-center gap wrap' },
        test || h('a', { class: 'btn btn-primary', href: '#/review?mode=extra' }, icon('plus', 16), 'تعلّم 5 كلمات إضافية'),
        hasLeeches && this.mode !== 'leeches' ? h('a', { class: 'btn btn-ghost', href: '#/review?mode=leeches' }, 'تدرّب على الصعبة') : null,
        h('a', { class: 'btn btn-ghost', href: '#/stories' }, icon('book', 16), 'اقرأ قصة'))));
  }
}

export default {
  id: 'review',
  path: '/review',
  title: 'المراجعة',
  session: true,
  nav: { label: 'المراجعة', icon: 'target', order: 3, href: '/review', mobile: true },
  render: (ctx) => new ReviewSession(ctx).el,
};
