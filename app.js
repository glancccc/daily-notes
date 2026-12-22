(function () {
  'use strict';

  const { entries, byId, rows, confusableMap, confusablePresetIds, kanaExamples, phrases, phraseById } = window.KANA_DATA;

  const PHRASE_CAT_LABELS = {
    hira: '平假名词',
    kata: '外来语',
    rule: '长音/促音/助词',
    sent: '实用短句',
    readflow: '精读生词',
    N5: 'N5',
    N4: 'N4',
    N3: 'N3',
    N2: 'N2',
    N1: 'N1',
  };
  const jlptCache = {};
  const jlptPending = {};
  const jlptFailed = {};
  const jlptMini = window.JLPT_MINI || {};
  const jlptById = {};
  const jlptIndexes = {};
  const JLPT_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
  const N2_ROADMAP_LEVELS = ['N5', 'N4', 'N3', 'N2'];
  const JLPT_TOTALS_DEFAULT = { N5: 617, N4: 594, N3: 1562, N2: 1655 };

  const grammarCache = {};
  const grammarPending = {};
  const grammarFailed = {};
  const grammarById = {};
  const GRAMMAR_LEVELS = ['N5', 'N4', 'N3', 'N2'];
  const GRAMMAR_TOTALS_DEFAULT = { N5: 40, N4: 40, N3: 45, N2: 99 };

  const DAY_MS = 86400000;
  const DAILY_NEW_LIMIT = 20;

  const STORAGE_KEYS = {
    settings: 'kana_trainer_settings_v1',
    stats: 'kana_trainer_stats_v1',
    daily: 'kana_trainer_daily_v1',
    theme: 'kana_trainer_theme_v1',
    recent: 'kana_trainer_recent_v1',
    rfVocab: 'jp_readflow_vocab_v1',
    progressCache: 'jlpt_progress_cache_v1',
  };

  // ===== Default Settings =====
  const DEFAULT_SETTINGS = {
    kind: 'kana',         // 'kana' | 'phrase' | 'grammar'
    script: 'mixed',      // 'hira' | 'kata' | 'mixed'
    mode: 'visual',       // 'visual' | 'listen' | 'pair'
    phraseMode: 'p_romaji', // 'p_romaji' | 'p_meaning' | 'p_listen' | 'p_cloze'
    grammarMode: 'g_cloze', // 'g_cloze' | 'g_conn' | 'g_meaning'
    scopes: ['seion'],    // array of 'seion' | 'dakuon' | 'yoon'
    preset: null,         // null | 'confusable' | 'weak'
    phraseCats: ['hira', 'kata'], // array of 'hira' | 'kata' | 'rule' | 'sent' | 'readflow' | 'N5'..'N1'
    phrasePreset: null,   // null | 'weak' | 'due'
    grammarCats: ['N5'],  // array of 'N5' | 'N4' | 'N3' | 'N2'
    grammarPreset: null,  // null | 'weak' | 'due'
    selectedRows: [],     // empty = all rows in selected scopes
    length: '60s',        // '30s' | '60s' | '20q' | 'endless'
    stealth: true,
    smart: true,
    rapid: false,
    randfont: false,
    listenPause: false,
    autospeak: false,
    sfx: false,
  };

  // ===== State =====
  let settings = loadJSON(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
  settings = { ...DEFAULT_SETTINGS, ...settings };
  let kanaStats = loadJSON(STORAGE_KEYS.stats, {});
  let recentHistory = loadJSON(STORAGE_KEYS.recent, []);
  if (!Array.isArray(recentHistory)) recentHistory = [];
  let dailyStats = loadDailyStats();
  let rfVocabItems = [];
  let rfVocabById = {};
  // Stealth mode stays quiet via autospeak=false & sfx=false; manual tap-to-speak always works
  let muted = false;
  let bossActive = false;
  let bossPausedRemainingMs = 0;
  let bossPausedElapsedMs = null;
  let bossHadNextTimeout = false;
  let isStartingQuiz = false;

  let chartState = {
    script: 'hira',
    group: 'seion',
    phraseCat: 'all',
    jlptLevel: 'N5',
    jlptQuery: '',
    jlptFilter: 'all',
    jlptLimit: 40,
    grammarLevel: 'N5',
    grammarQuery: '',
    grammarLimit: 40,
    selectedId: null,
    navKind: 'kana',
    visibleIds: [],
  };

  let session = null;
  let prevModalState = null;
  let audioCtx = null;
  let jpVoice = null;
  let activeUtterance = null;
  let speechTimer = null;
  let pulseTimer = null;
  let speechPrimed = false;
  let ttsMissing = false;
  let toastTimer = null;

  // ===== DOM Helpers =====
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const views = {
    home: $('#view-home'),
    quiz: $('#view-quiz'),
    summary: $('#view-summary'),
    chart: $('#view-chart'),
  };

  // ===== Init =====
  initTheme();
  applyStealthMode();
  initSpeechVoices();
  syncReadflowVocab();
  bindEvents();
  renderHome();
  renderChart();
  preloadRelevantLevels();

  // ===== Storage Helpers =====
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // ignore storage quota errors
    }
  }

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function loadDailyStats() {
    const raw = loadJSON(STORAGE_KEYS.daily, null);
    const key = todayKey();
    if (raw && raw.date === key) return raw;
    return { date: key, count: 0, correct: 0, totalMs: 0 };
  }

  function saveSettings() {
    saveJSON(STORAGE_KEYS.settings, settings);
  }

  // ===== Theme =====
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(STORAGE_KEYS.theme, next);
  }

  function applyStealthMode() {
    const on = !!settings.stealth;
    document.documentElement.setAttribute('data-stealth', on ? 'on' : 'off');
    document.title = on ? '笔记' : '仮名速练 · 日语假名读音反应训练';
    $('#brand-mark').textContent = on ? '≡' : 'あ';
    $('#home-title').textContent = on ? '笔记' : '仮名速练';
    $('#home-subtitle').textContent = on ? '日常记录与待办（点标题隐蔽）' : '平假名・片假名读音反应训练';
    $('#chart-title').textContent = on ? '索引表' : '假名图谱';
    $('#chart-subtitle').textContent = on ? '点单元格查看详情' : '点击任意假名听发音・查看掌握度';
    $('#streak-icon').textContent = on ? '×' : '🔥';
    $$('.nav-lbl-home').forEach((el) => { el.textContent = on ? '记录' : '速练'; });
    $$('.nav-lbl-chart').forEach((el) => { el.textContent = on ? '索引' : '图谱'; });
    $('#btn-quiz-sound').classList.toggle('muted', muted);
  }

  function toggleBossScreen(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !bossActive;
    if (next === bossActive) return;
    bossActive = next;
    const overlay = $('#boss-overlay');
    overlay.hidden = !next;
    if (next) {
      const now = new Date();
      $('#boss-date').textContent = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (session && !session.finished && !prevModalState) {
        const perfNow = performance.now();
        if (session.nextTimeout) {
          clearTimeout(session.nextTimeout);
          session.nextTimeout = null;
          bossHadNextTimeout = true;
        }
        if (session.isTimed && !session.awaitingManualNext) {
          bossPausedRemainingMs = Math.max(0, session.endTime - perfNow);
        }
        if (!session.locked) {
          bossPausedElapsedMs = session.awaitingAudioStart ? 0 : Math.max(0, perfNow - session.questionStartMs);
        }
      }
    } else {
      if (session && !session.finished && !prevModalState) {
        const perfNow = performance.now();
        if (session.isTimed && !session.awaitingManualNext && bossPausedRemainingMs > 0) {
          session.endTime = perfNow + bossPausedRemainingMs;
          bossPausedRemainingMs = 0;
        }
        if (!session.locked && bossPausedElapsedMs !== null) {
          session.awaitingAudioStart = false;
          session.questionStartMs = perfNow - bossPausedElapsedMs;
          bossPausedElapsedMs = null;
        }
        if (bossHadNextTimeout && session.locked && !session.awaitingManualNext) {
          bossHadNextTimeout = false;
          advanceAfterAnswer();
        }
      }
      bossPausedElapsedMs = null;
      bossHadNextTimeout = false;
    }
  }

  // ===== Audio: SFX (Web Audio API) & TTS (ja-JP) =====
  function ensureAudioCtx() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playSfx(type) {
    if (muted || !settings.sfx) return;
    ensureAudioCtx();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'correct') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.075); // A5
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
      if (navigator.vibrate) navigator.vibrate(10);
    } else if (type === 'wrong') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(145, now + 0.14);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.14, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.19);
      if (navigator.vibrate) navigator.vibrate([22, 30, 22]);
    } else if (type === 'finish') {
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'sine';
        o.connect(g);
        g.connect(audioCtx.destination);
        const t = now + idx * 0.09;
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(0.09, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        o.start(t);
        o.stop(t + 0.26);
      });
    }
  }

  function initSpeechVoices() {
    if (!('speechSynthesis' in window)) {
      ttsMissing = true;
      showVoiceHint('当前浏览器不支持语音朗读，建议使用 Safari 或 Chrome。');
      return;
    }

    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      if (!voices.length) return;
      // Prefer high-quality Japanese voices
      jpVoice =
        voices.find((v) => v.lang === 'ja-JP' && /Kyoko|Otoya|Google|Haruka|Nanami|Ayumi|Sayaka/i.test(v.name)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('ja')) ||
        null;

      if (!jpVoice) {
        ttsMissing = true;
        showVoiceHint('未检测到日语语音包，听音模式可能无声，可在系统设置中添加日语语音。');
      } else {
        ttsMissing = false;
        $('#voice-status-hint').hidden = true;
      }
    };

    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }

  function primeSpeech() {
    if (speechPrimed || muted || !('speechSynthesis' in window)) return;
    speechPrimed = true;
    try {
      const u = new SpeechSynthesisUtterance('');
      u.volume = 0;
      u.lang = 'ja-JP';
      window.speechSynthesis.speak(u);
    } catch {
      // ignore priming errors
    }
  }

  function showVoiceHint(msg) {
    const el = $('#voice-status-hint');
    el.textContent = msg;
    el.hidden = false;
  }

  function getSpeechText(item, hideBlank = false) {
    if (!item) return '';
    if (typeof item === 'string') return item;
    if (item.isGrammar) {
      if (hideBlank) {
        return (item.exJp || '').replace(/（\s*）/g, '、') || (item.pattern || '').replace(/〜/g, '');
      }
      return item.exFull || (item.pattern || '').replace(/〜/g, '');
    }
    return item.text || item.hira || '';
  }

  function speakKana(item, onPulse, onStart, force = false, hideBlank = false) {
    if (!item || !('speechSynthesis' in window)) {
      if (force) showToast('当前浏览器不支持语音朗读');
      if (onStart) onStart();
      return;
    }
    if (muted && !force) {
      if (onStart) onStart();
      return;
    }
    if (force && muted) {
      muted = false;
      $('#btn-quiz-sound').classList.remove('muted');
    }

    try {
      const synth = window.speechSynthesis;
      if (speechTimer) {
        clearTimeout(speechTimer);
        speechTimer = null;
      }
      if (pulseTimer) {
        clearTimeout(pulseTimer);
        pulseTimer = null;
      }

      const rawText = getSpeechText(item, hideBlank);
      const text = rawText.replace(/\s+/g, '');
      if (!text) {
        if (onStart) onStart();
        return;
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ja-JP';
      if (jpVoice) utter.voice = jpVoice;
      utter.rate = text.length >= 5 ? 0.88 : 0.9;
      utter.pitch = 1.0;
      utter.volume = 1.0;
      // Keep reference to prevent WebKit/iOS GC dropping the utterance mid-playback
      activeUtterance = utter;

      let started = false;
      const notifyStart = () => {
        if (!started) {
          started = true;
          if (onStart) onStart();
        }
      };

      const stopPulse = () => {
        if (pulseTimer) {
          clearTimeout(pulseTimer);
          pulseTimer = null;
        }
        if (onPulse) onPulse(false);
      };

      utter.onstart = () => {
        notifyStart();
        if (onPulse) onPulse(true);
      };

      if (onPulse) {
        onPulse(true);
        utter.onend = () => {
          activeUtterance = null;
          stopPulse();
        };
        utter.onerror = () => {
          activeUtterance = null;
          notifyStart();
          stopPulse();
        };
        pulseTimer = setTimeout(() => {
          pulseTimer = null;
          onPulse(false);
        }, 1400);
      } else {
        utter.onend = () => { activeUtterance = null; };
        utter.onerror = () => {
          activeUtterance = null;
          notifyStart();
        };
      }

      // iOS Safari workaround: only cancel when actually active, and avoid sync cancel+speak drop
      const isBusy = synth.speaking || synth.pending;
      if (isBusy) {
        synth.cancel();
        speechTimer = setTimeout(() => {
          speechTimer = null;
          try {
            if (synth.paused) synth.resume();
            synth.speak(utter);
          } catch {
            notifyStart();
          }
        }, 40);
      } else {
        if (synth.paused) synth.resume();
        synth.speak(utter);
      }

      if (onStart) setTimeout(notifyStart, 450);
    } catch {
      if (onPulse) onPulse(false);
      if (onStart) onStart();
    }
  }

  // ===== Navigation =====
  function switchView(name) {
    if (prevModalState) {
      closePrevModal(true);
    }
    Object.entries(views).forEach(([k, el]) => {
      el.classList.toggle('active', k === name);
    });
    $$('.bottom-nav .nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.nav === name);
    });
    if (name === 'home') renderHome();
    if (name === 'chart') renderChart();
  }

  // ===== Toast =====
  function showToast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 1800);
  }

  // ===== ReadFlow Vocab & SRS Helpers =====
  function syncReadflowVocab() {
    const raw = loadJSON(STORAGE_KEYS.rfVocab, []);
    if (!Array.isArray(raw)) {
      rfVocabItems = [];
      rfVocabById = {};
      return;
    }
    rfVocabById = {};
    rfVocabItems = raw
      .filter((v) => v && v.word)
      .map((v) => {
        const key = (v.word || '').trim();
        const id = `rf_${key}`;
        const obj = {
          id,
          cat: 'readflow',
          isReadflow: true,
          isJlpt: false,
          text: key,
          romaji: (v.reading || key).trim(),
          meaning: (v.note || v.meaning || '精读生词').trim(),
          exJp: (v.sentence || '').trim(),
          exZh: (v.note || '').trim(),
          note: v.level ? `${v.level} · 精读生词` : '精读生词',
        };
        rfVocabById[id] = obj;
        return obj;
      });
  }

  function preloadRelevantLevels() {
    const neededJlpt = new Set();
    const neededGrammar = new Set();
    Object.keys(kanaStats).forEach((id) => {
      if (id.startsWith('j_')) {
        const lvl = id.split('_')[1];
        if (JLPT_LEVELS.includes(lvl)) neededJlpt.add(lvl);
      } else if (id.startsWith('g_')) {
        const lvl = (id.split('_')[1] || '').toUpperCase();
        if (GRAMMAR_LEVELS.includes(lvl)) neededGrammar.add(lvl);
      }
    });
    if (settings.kind === 'phrase') {
      JLPT_LEVELS.filter((l) => settings.phraseCats.includes(l)).forEach((l) => neededJlpt.add(l));
    }
    if (settings.kind === 'grammar') {
      GRAMMAR_LEVELS.filter((l) => settings.grammarCats.includes(l)).forEach((l) => neededGrammar.add(l));
    }
    const tasks = [
      ...Array.from(neededJlpt).map((l) => loadJlptLevel(l)),
      ...Array.from(neededGrammar).map((l) => loadGrammarLevel(l)),
    ];
    if (tasks.length > 0) {
      Promise.all(tasks).then(() => {
        updateProgressCache();
        if (views.home.classList.contains('active')) renderHome();
        if (views.chart.classList.contains('active')) renderChart();
      });
    }
  }

  function isItemDue(id, slowMs = 2800) {
    const s = kanaStats[id];
    if (!s || s.attempts === 0) return false;
    if (typeof s.dueAt === 'number') {
      return s.dueAt <= Date.now();
    }
    const acc = s.correct / s.attempts;
    const avgMs = s.totalMs / s.attempts;
    return !!s.lastWrong || acc < 0.8 || avgMs > slowMs;
  }

  function updateSrsStat(prev, isCorrect, elapsedMs, slowMs = 2800) {
    const now = Date.now();
    const ease = typeof prev.ease === 'number' ? prev.ease : 2.3;
    let reps = typeof prev.reps === 'number' ? prev.reps : 0;
    let interval = typeof prev.interval === 'number' ? prev.interval : 0;
    let nextEase = ease;

    if (isCorrect) {
      const fast = elapsedMs <= slowMs;
      reps += 1;
      if (reps === 1) interval = fast ? 1 : 0.5;
      else if (reps === 2) interval = fast ? 3 : 2;
      else interval = Math.min(45, Math.round(interval * (fast ? nextEase : Math.max(1.3, nextEase - 0.25))));
      nextEase = Math.min(2.6, Math.max(1.3, nextEase + (fast ? 0.08 : -0.05)));
    } else {
      reps = 0;
      interval = 0;
      nextEase = Math.max(1.3, nextEase - 0.2);
    }

    return {
      ...prev,
      reps,
      interval,
      ease: Number(nextEase.toFixed(2)),
      dueAt: isCorrect ? Math.round(now + interval * DAY_MS) : now,
    };
  }

  function updateProgressCache() {
    const cache = loadJSON(STORAGE_KEYS.progressCache, {});
    N2_ROADMAP_LEVELS.forEach((lvl) => {
      const vocab = jlptCache[lvl];
      const gram = grammarCache[lvl];
      const totalV = vocab ? vocab.length : (JLPT_TOTALS_DEFAULT[lvl] || 0);
      const totalG = gram ? gram.length : (GRAMMAR_TOTALS_DEFAULT[lvl] || 0);
      const prefixV = `j_${lvl}_`;
      const prefixG = `g_${lvl.toLowerCase()}_`;

      let practiced = 0;
      let mastered = 0;
      Object.entries(kanaStats).forEach(([id, s]) => {
        if (!s || s.attempts === 0) return;
        if (id.startsWith(prefixV) || id.startsWith(prefixG)) {
          practiced += 1;
          const lvlState = getMasteryLevel(id);
          if (lvlState === 'good' || (lvlState === 'mid' && s.correct >= 2)) {
            mastered += 1;
          }
        }
      });
      cache[lvl] = { total: totalV + totalG, practiced, mastered };
    });
    saveJSON(STORAGE_KEYS.progressCache, cache);
    return cache;
  }

  function renderRoadmap() {
    const cache = updateProgressCache();
    N2_ROADMAP_LEVELS.forEach((lvl) => {
      const info = cache[lvl] || { total: (JLPT_TOTALS_DEFAULT[lvl] || 0) + (GRAMMAR_TOTALS_DEFAULT[lvl] || 0), practiced: 0, mastered: 0 };
      const pct = info.total > 0 ? Math.min(100, Math.round((info.mastered / info.total) * 100)) : 0;
      const fill = $(`#rm-fill-${lvl}`);
      const pctEl = $(`#rm-pct-${lvl}`);
      if (fill) fill.style.width = `${pct}%`;
      if (pctEl) pctEl.textContent = `${pct}%`;
    });

    const dueVocabCount = getDuePhraseIds().length;
    const dueGrammarCount = getDueGrammarIds().length;
    const totalDue = dueVocabCount + dueGrammarCount;
    const badge = $('#n2-due-badge');
    if (badge) {
      badge.textContent = totalDue > 0 ? `待复习 ${totalDue}` : '今日新词 20';
    }
    return { dueVocabCount, dueGrammarCount };
  }

  // ===== Mastery Helpers =====
  function getMasteryLevel(id) {
    const s = kanaStats[id];
    if (!s || s.attempts === 0) return 'none';
    const acc = s.correct / s.attempts;
    const avgMs = s.totalMs / s.attempts;
    const isSlow = (id.startsWith('j_') || id.startsWith('g_') || id.startsWith('p_') || id.startsWith('rf_')) ? 3400 : 2200;
    const fastCap = (id.startsWith('j_') || id.startsWith('g_') || id.startsWith('p_') || id.startsWith('rf_')) ? 2400 : 1250;
    const minReps = (id.startsWith('j_') || id.startsWith('g_') || id.startsWith('rf_')) ? 2 : 3;
    if (acc < 0.72 || (s.attempts >= 2 && avgMs > isSlow)) return 'weak';
    if (acc >= 0.85 && avgMs <= fastCap && s.attempts >= minReps && !s.lastWrong) return 'good';
    return 'mid';
  }

  function getWeakKanaIds() {
    return entries
      .filter((e) => {
        const s = kanaStats[e.id];
        if (!s || s.attempts === 0) return false;
        const acc = s.correct / s.attempts;
        const avgMs = s.totalMs / s.attempts;
        return acc < 0.8 || avgMs > 1800 || s.lastWrong;
      })
      .map((e) => e.id);
  }

  function getWeakPhraseIds() {
    return Object.keys(kanaStats).filter((id) => {
      const s = kanaStats[id];
      if (!s || s.attempts === 0) return false;
      if (!resolvePhraseById(id)) return false;
      const acc = s.correct / s.attempts;
      const avgMs = s.totalMs / s.attempts;
      return acc < 0.8 || avgMs > 3200 || s.lastWrong;
    });
  }

  function getDuePhraseIds() {
    return Object.keys(kanaStats).filter((id) => {
      if (!resolvePhraseById(id)) return false;
      return isItemDue(id, 3000);
    });
  }

  function getWeakGrammarIds() {
    return Object.keys(kanaStats).filter((id) => {
      const s = kanaStats[id];
      if (!s || s.attempts === 0) return false;
      if (!grammarById[id]) return false;
      const acc = s.correct / s.attempts;
      const avgMs = s.totalMs / s.attempts;
      return acc < 0.8 || avgMs > 4200 || s.lastWrong;
    });
  }

  function getDueGrammarIds() {
    return Object.keys(kanaStats).filter((id) => {
      if (!grammarById[id]) return false;
      return isItemDue(id, 4000);
    });
  }

  function resolvePhraseById(id) {
    return phraseById[id] || jlptById[id] || rfVocabById[id] || null;
  }

  function getActivePhrasePool() {
    syncReadflowVocab();
    if (settings.phrasePreset === 'weak') {
      return getWeakPhraseIds().map(resolvePhraseById).filter(Boolean);
    }
    if (settings.phrasePreset === 'due') {
      return getDuePhraseIds().map(resolvePhraseById).filter(Boolean);
    }
    const base = phrases.filter((p) => settings.phraseCats.includes(p.cat));
    const rf = settings.phraseCats.includes('readflow') ? rfVocabItems : [];
    const jlpt = JLPT_LEVELS.filter((l) => settings.phraseCats.includes(l)).flatMap((l) => jlptCache[l] || []);
    return [...base, ...rf, ...jlpt];
  }

  function getActiveGrammarPool() {
    if (settings.grammarPreset === 'weak') {
      return getWeakGrammarIds().map((id) => grammarById[id]).filter(Boolean);
    }
    if (settings.grammarPreset === 'due') {
      return getDueGrammarIds().map((id) => grammarById[id]).filter(Boolean);
    }
    return GRAMMAR_LEVELS.filter((l) => settings.grammarCats.includes(l)).flatMap((l) => grammarCache[l] || []);
  }

  function getActivePool() {
    if (settings.kind === 'phrase') {
      return getActivePhrasePool();
    }
    if (settings.kind === 'grammar') {
      return getActiveGrammarPool();
    }
    if (settings.preset === 'confusable') {
      return confusablePresetIds.map((id) => byId[id]).filter(Boolean);
    }
    if (settings.preset === 'weak') {
      return getWeakKanaIds().map((id) => byId[id]).filter(Boolean);
    }

    let pool = entries.filter((e) => settings.scopes.includes(e.group));
    if (settings.selectedRows.length > 0) {
      const rowSet = new Set(settings.selectedRows);
      const filtered = pool.filter((e) => rowSet.has(e.row));
      if (filtered.length > 0) pool = filtered;
    }
    return pool;
  }

  function isListenModeActive() {
    return settings.kind === 'phrase' ? settings.phraseMode === 'p_listen' : (settings.kind === 'kana' && settings.mode === 'listen');
  }

  // ===== Home View Rendering =====
  function renderHome() {
    syncReadflowVocab();
    dailyStats = loadDailyStats();
    $('#home-today-count').textContent = dailyStats.count;
    if (dailyStats.count > 0) {
      const acc = Math.round((dailyStats.correct / dailyStats.count) * 100);
      const avg = Math.round(dailyStats.totalMs / dailyStats.count);
      $('#home-today-acc').textContent = `${acc}%`;
      $('#home-avg-ms').textContent = avg >= 1000 ? `${(avg / 1000).toFixed(2)}s` : `${avg}ms`;
    } else {
      $('#home-today-acc').textContent = '--';
      $('#home-avg-ms').textContent = '--';
    }

    const { dueVocabCount, dueGrammarCount } = renderRoadmap();

    const isKana = settings.kind === 'kana';
    const isPhrase = settings.kind === 'phrase';
    const isGrammar = settings.kind === 'grammar';

    // Kind toggle visibility
    $$('[data-setting="kind"] .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === settings.kind);
    });
    $('#block-kana-script').hidden = !isKana;
    $('#block-kana-mode').hidden = !isKana;
    $('#card-kana-scope').hidden = !isKana;
    $('#block-phrase-mode').hidden = !isPhrase;
    $('#card-phrase-scope').hidden = !isPhrase;
    $('#block-grammar-mode').hidden = !isGrammar;
    $('#card-grammar-scope').hidden = !isGrammar;

    // Segmented controls
    $$('[data-setting="script"] .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === settings.script);
    });
    $$('[data-setting="mode"] .mode-card').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === settings.mode);
    });
    $$('[data-setting="phraseMode"] .mode-card').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === settings.phraseMode);
    });
    $$('[data-setting="grammarMode"] .mode-card').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === settings.grammarMode);
    });
    $$('[data-setting="length"] .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === settings.length);
    });

    // Kana Scope & Presets
    $$('#scope-chips [data-scope]').forEach((btn) => {
      btn.classList.toggle('active', !settings.preset && settings.scopes.includes(btn.dataset.scope));
    });
    $$('#scope-chips [data-preset]').forEach((btn) => {
      btn.classList.toggle('active', settings.preset === btn.dataset.preset);
    });

    // Phrase Scope & Presets
    $$('#phrase-scope-chips [data-pcat]').forEach((btn) => {
      btn.classList.toggle('active', !settings.phrasePreset && settings.phraseCats.includes(btn.dataset.pcat));
    });
    $$('#phrase-scope-chips [data-ppreset]').forEach((btn) => {
      btn.classList.toggle('active', settings.phrasePreset === btn.dataset.ppreset);
    });

    // Grammar Scope & Presets
    $$('#grammar-scope-chips [data-gcat]').forEach((btn) => {
      btn.classList.toggle('active', !settings.grammarPreset && settings.grammarCats.includes(btn.dataset.gcat));
    });
    $$('#grammar-scope-chips [data-gpreset]').forEach((btn) => {
      btn.classList.toggle('active', settings.grammarPreset === btn.dataset.gpreset);
    });

    $('#weak-count-label').textContent = getWeakKanaIds().length;
    $('#weak-phrase-count-label').textContent = getWeakPhraseIds().length;
    $('#due-phrase-count-label').textContent = dueVocabCount;
    $('#rf-vocab-count-label').textContent = rfVocabItems.length;
    $('#weak-grammar-count-label').textContent = getWeakGrammarIds().length;
    $('#due-grammar-count-label').textContent = dueGrammarCount;

    // Row picker
    renderRowChips();

    // Toggles
    $('#opt-stealth').checked = !!settings.stealth;
    $('#opt-smart').checked = settings.smart;
    $('#opt-rapid').checked = settings.rapid;
    $('#opt-randfont').checked = settings.randfont;
    $('#opt-listen-pause').checked = !!settings.listenPause;
    $('#opt-autospeak').checked = settings.autospeak;
    $('#opt-sfx').checked = settings.sfx;

    // Pool badge & start button
    const pool = getActivePool();
    const startBtn = $('#btn-start');

    if (isPhrase) {
      let missing = [];
      if (!settings.phrasePreset) {
        missing = JLPT_LEVELS.filter((l) => settings.phraseCats.includes(l) && !jlptCache[l] && !jlptPending[l] && !jlptFailed[l]);
        if (missing.length) {
          Promise.all(missing.map((l) => loadJlptLevel(l))).then(() => renderHome());
        }
      }
      const pBadge = $('#phrase-pool-badge');
      if (pool.length === 0) {
        const loadingJlpt = !settings.phrasePreset && (missing.length > 0 || JLPT_LEVELS.some((l) => settings.phraseCats.includes(l) && jlptPending[l]));
        const failedJlpt = !settings.phrasePreset && !loadingJlpt && JLPT_LEVELS.some((l) => settings.phraseCats.includes(l) && jlptFailed[l]);
        if (failedJlpt) {
          pBadge.textContent = '加载失败，点开始重试';
          startBtn.disabled = false;
        } else {
          pBadge.textContent = loadingJlpt ? '正在加载...' : (settings.phrasePreset === 'weak' ? '暂无薄弱词句' : settings.phrasePreset === 'due' ? '暂无到期复习' : '请选择范围');
          startBtn.disabled = true;
        }
      } else {
        pBadge.textContent = `${pool.length} 个词句`;
        startBtn.disabled = false;
      }
    } else if (isGrammar) {
      let missing = [];
      if (!settings.grammarPreset) {
        missing = GRAMMAR_LEVELS.filter((l) => settings.grammarCats.includes(l) && !grammarCache[l] && !grammarPending[l] && !grammarFailed[l]);
        if (missing.length) {
          Promise.all(missing.map((l) => loadGrammarLevel(l))).then(() => renderHome());
        }
      }
      const gBadge = $('#grammar-pool-badge');
      if (pool.length === 0) {
        const loadingGram = !settings.grammarPreset && (missing.length > 0 || GRAMMAR_LEVELS.some((l) => settings.grammarCats.includes(l) && grammarPending[l]));
        const failedGram = !settings.grammarPreset && !loadingGram && GRAMMAR_LEVELS.some((l) => settings.grammarCats.includes(l) && grammarFailed[l]);
        if (failedGram) {
          gBadge.textContent = '加载失败，点开始重试';
          startBtn.disabled = false;
        } else {
          gBadge.textContent = loadingGram ? '正在加载...' : (settings.grammarPreset === 'weak' ? '暂无薄弱文法' : settings.grammarPreset === 'due' ? '暂无到期文法' : '请选择范围');
          startBtn.disabled = true;
        }
      } else {
        gBadge.textContent = `${pool.length} 条文法`;
        startBtn.disabled = false;
      }
    } else {
      const badge = $('#pool-count-badge');
      if (pool.length === 0) {
        badge.textContent = settings.preset === 'weak' ? '暂无薄弱项' : '请选择范围';
        startBtn.disabled = true;
      } else {
        badge.textContent = `${pool.length} 个假名`;
        startBtn.disabled = false;
      }
    }
  }

  function renderRowChips() {
    const rowContainer = $('#row-chips');
    const availableRows = rows.filter((r) => !r.chartOnly && settings.scopes.includes(r.group));
    const toggleBtn = $('#btn-toggle-rows');
    const summary = $('#row-filter-summary');

    if (settings.preset) {
      toggleBtn.disabled = true;
      toggleBtn.style.opacity = '0.5';
      summary.textContent = settings.preset === 'confusable' ? '易混模式' : '薄弱模式';
      $('#row-picker-panel').hidden = true;
      toggleBtn.setAttribute('aria-expanded', 'false');
      return;
    }

    toggleBtn.disabled = false;
    toggleBtn.style.opacity = '1';

    const validSelected = settings.selectedRows.filter((id) =>
      availableRows.some((r) => r.id === id)
    );
    settings.selectedRows = validSelected;

    summary.textContent =
      validSelected.length === 0 ? '全部行' : `已选 ${validSelected.length} 行`;

    rowContainer.innerHTML = availableRows
      .map(
        (r) =>
          `<button type="button" class="row-chip ${validSelected.includes(r.id) ? 'active' : ''}" data-row="${r.id}">${r.label}</button>`
      )
      .join('');
  }

  // ===== Event Binding =====
  function bindEvents() {
    // Theme
    $('#btn-theme').addEventListener('click', toggleTheme);

    // Boss Key triggers
    const handleBossKeyActivate = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleBossScreen(true);
      }
    };
    $('#brand-boss-trigger').addEventListener('click', () => toggleBossScreen(true));
    $('#brand-boss-trigger').addEventListener('keydown', handleBossKeyActivate);
    $('#chart-boss-trigger').addEventListener('click', () => toggleBossScreen(true));
    $('#chart-boss-trigger').addEventListener('keydown', handleBossKeyActivate);
    $('#btn-boss-key').addEventListener('click', () => toggleBossScreen(true));
    $('#btn-boss-back').addEventListener('click', () => toggleBossScreen(false));

    // Navigation
    $$('.bottom-nav .nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.nav));
    });

    // Settings: kind / script / mode / phraseMode / length
    $$('[data-setting="kind"] .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.kind = btn.dataset.value;
        saveSettings();
        renderHome();
      });
    });

    $$('[data-setting="script"] .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.script = btn.dataset.value;
        saveSettings();
        renderHome();
      });
    });

    $$('[data-setting="mode"] .mode-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.mode = btn.dataset.value;
        saveSettings();
        renderHome();
      });
    });

    $$('[data-setting="phraseMode"] .mode-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.phraseMode = btn.dataset.value;
        saveSettings();
        renderHome();
      });
    });

    $$('[data-setting="grammarMode"] .mode-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.grammarMode = btn.dataset.value;
        saveSettings();
        renderHome();
      });
    });

    $$('[data-setting="length"] .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.length = btn.dataset.value;
        saveSettings();
        renderHome();
      });
    });

    // Daily N2 SRS Missions
    const launchDailyVocabSrs = async () => {
      if (isStartingQuiz) return;
      isStartingQuiz = true;
      try {
        ensureAudioCtx();
        primeSpeech();
        showToast('正在准备今日 N2 词汇任务...');
        await Promise.all(N2_ROADMAP_LEVELS.map((l) => loadJlptLevel(l)));
        syncReadflowVocab();
        const allN2Path = [
          ...rfVocabItems,
          ...N2_ROADMAP_LEVELS.flatMap((l) => jlptCache[l] || []),
        ];
        const due = allN2Path.filter((it) => isItemDue(it.id, 3000));
        const fresh = allN2Path.filter((it) => !kanaStats[it.id] || kanaStats[it.id].attempts === 0);
        const missionPool = [
          ...due.slice(0, 35),
          ...fresh.slice(0, DAILY_NEW_LIMIT),
        ];
        const finalPool = missionPool.length > 0 ? missionPool : shuffle(allN2Path).slice(0, 25);
        settings.kind = 'phrase';
        if (settings.phraseMode === 'p_listen') settings.phraseMode = 'p_meaning';
        saveSettings();
        startQuiz(finalPool, 'phrase', launchDailyVocabSrs);
      } finally {
        isStartingQuiz = false;
      }
    };
    $('#btn-daily-srs').addEventListener('click', launchDailyVocabSrs);

    const launchDailyGrammarSrs = async () => {
      if (isStartingQuiz) return;
      isStartingQuiz = true;
      try {
        ensureAudioCtx();
        primeSpeech();
        showToast('正在准备今日 N5–N2 文法任务...');
        await Promise.all(GRAMMAR_LEVELS.map((l) => loadGrammarLevel(l)));
        const allGram = GRAMMAR_LEVELS.flatMap((l) => grammarCache[l] || []);
        const due = allGram.filter((it) => isItemDue(it.id, 4000));
        const fresh = allGram.filter((it) => !kanaStats[it.id] || kanaStats[it.id].attempts === 0);
        const missionPool = [
          ...due.slice(0, 25),
          ...fresh.slice(0, 15),
        ];
        const finalPool = missionPool.length > 0 ? missionPool : shuffle(allGram).slice(0, 20);
        settings.kind = 'grammar';
        saveSettings();
        startQuiz(finalPool, 'grammar', launchDailyGrammarSrs);
      } finally {
        isStartingQuiz = false;
      }
    };
    $('#btn-daily-grammar-srs').addEventListener('click', launchDailyGrammarSrs);

    // Phrase Scope chips
    $$('#phrase-scope-chips [data-pcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.pcat;
        delete jlptFailed[cat];
        if (settings.phrasePreset) {
          settings.phrasePreset = null;
          settings.phraseCats = [cat];
        } else {
          if (settings.phraseCats.includes(cat)) {
            if (settings.phraseCats.length > 1) {
              settings.phraseCats = settings.phraseCats.filter((x) => x !== cat);
            }
          } else {
            settings.phraseCats.push(cat);
          }
        }
        saveSettings();
        renderHome();
      });
    });

    $$('#phrase-scope-chips [data-ppreset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.ppreset;
        if (preset === 'weak' && getWeakPhraseIds().length === 0) {
          showToast('还没有薄弱词句记录，先练一轮吧！');
          return;
        }
        if (preset === 'due' && getDuePhraseIds().length === 0) {
          showToast('目前没有到期需要复习的词句！');
          return;
        }
        settings.phrasePreset = settings.phrasePreset === preset ? null : preset;
        saveSettings();
        renderHome();
      });
    });

    // Grammar Scope chips
    $$('#grammar-scope-chips [data-gcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.gcat;
        delete grammarFailed[cat];
        if (settings.grammarPreset) {
          settings.grammarPreset = null;
          settings.grammarCats = [cat];
        } else {
          if (settings.grammarCats.includes(cat)) {
            if (settings.grammarCats.length > 1) {
              settings.grammarCats = settings.grammarCats.filter((x) => x !== cat);
            }
          } else {
            settings.grammarCats.push(cat);
          }
        }
        saveSettings();
        renderHome();
      });
    });

    $$('#grammar-scope-chips [data-gpreset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.gpreset;
        if (preset === 'weak' && getWeakGrammarIds().length === 0) {
          showToast('还没有薄弱文法记录，先练一轮吧！');
          return;
        }
        if (preset === 'due' && getDueGrammarIds().length === 0) {
          showToast('目前没有到期需要复习的文法！');
          return;
        }
        settings.grammarPreset = settings.grammarPreset === preset ? null : preset;
        saveSettings();
        renderHome();
      });
    });

    // Scope chips
    $$('#scope-chips [data-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sc = btn.dataset.scope;
        if (settings.preset) {
          settings.preset = null;
          settings.scopes = [sc];
          settings.selectedRows = [];
        } else {
          if (settings.scopes.includes(sc)) {
            if (settings.scopes.length > 1) {
              settings.scopes = settings.scopes.filter((x) => x !== sc);
            }
          } else {
            settings.scopes.push(sc);
          }
        }
        saveSettings();
        renderHome();
      });
    });

    $$('#scope-chips [data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.preset;
        if (p === 'weak' && getWeakKanaIds().length === 0) {
          showToast('还没有错题或偏慢记录，先练一轮吧！');
          return;
        }
        settings.preset = settings.preset === p ? null : p;
        saveSettings();
        renderHome();
      });
    });

    // Row picker toggle
    $('#btn-toggle-rows').addEventListener('click', () => {
      const btn = $('#btn-toggle-rows');
      const panel = $('#row-picker-panel');
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      panel.hidden = expanded;
    });

    $('#row-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('.row-chip');
      if (!chip) return;
      const r = chip.dataset.row;
      if (settings.selectedRows.includes(r)) {
        settings.selectedRows = settings.selectedRows.filter((x) => x !== r);
      } else {
        settings.selectedRows.push(r);
      }
      saveSettings();
      renderHome();
    });

    $('#btn-rows-all').addEventListener('click', () => {
      settings.selectedRows = [];
      saveSettings();
      renderHome();
    });

    $('#btn-rows-none').addEventListener('click', () => {
      const firstRow = rows.find((r) => !r.chartOnly && settings.scopes.includes(r.group));
      settings.selectedRows = firstRow ? [firstRow.id] : [];
      saveSettings();
      renderHome();
      showToast('至少保留 1 行');
    });

    // Toggles
    $('#opt-stealth').addEventListener('change', (e) => {
      settings.stealth = e.target.checked;
      if (settings.stealth) {
        settings.autospeak = false;
        settings.sfx = false;
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      }
      saveSettings();
      applyStealthMode();
      renderHome();
    });
    $('#opt-smart').addEventListener('change', (e) => {
      settings.smart = e.target.checked;
      saveSettings();
    });
    $('#opt-rapid').addEventListener('change', (e) => {
      settings.rapid = e.target.checked;
      saveSettings();
    });
    $('#opt-randfont').addEventListener('change', (e) => {
      settings.randfont = e.target.checked;
      saveSettings();
    });
    $('#opt-listen-pause').addEventListener('change', (e) => {
      settings.listenPause = e.target.checked;
      saveSettings();
    });
    $('#opt-autospeak').addEventListener('change', (e) => {
      settings.autospeak = e.target.checked;
      saveSettings();
    });
    $('#opt-sfx').addEventListener('change', (e) => {
      settings.sfx = e.target.checked;
      saveSettings();
    });

    // Start Quiz
    $('#btn-start').addEventListener('click', async () => {
      if (isStartingQuiz) return;
      isStartingQuiz = true;
      try {
        ensureAudioCtx();
        if (isListenModeActive()) {
          muted = false;
          $('#btn-quiz-sound').classList.remove('muted');
        } else {
          primeSpeech();
        }
        if (settings.kind === 'phrase' && !settings.phrasePreset) {
          const missing = JLPT_LEVELS.filter((l) => settings.phraseCats.includes(l) && !jlptCache[l]);
          missing.forEach((l) => delete jlptFailed[l]);
          if (missing.length) await Promise.all(missing.map((l) => loadJlptLevel(l)));
        }
        if (settings.kind === 'grammar' && !settings.grammarPreset) {
          const missing = GRAMMAR_LEVELS.filter((l) => settings.grammarCats.includes(l) && !grammarCache[l]);
          missing.forEach((l) => delete grammarFailed[l]);
          if (missing.length) await Promise.all(missing.map((l) => loadGrammarLevel(l)));
        }
        startQuiz(getActivePool());
      } finally {
        isStartingQuiz = false;
      }
    });

    // Quiz controls
    $('#btn-quiz-exit').addEventListener('click', () => {
      if (session && session.history.length > 0 && settings.length === 'endless') {
        finishQuiz();
      } else {
        stopTimers();
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        session = null;
        switchView('home');
      }
    });

    $('#btn-quiz-sound').addEventListener('click', () => {
      muted = !muted;
      $('#btn-quiz-sound').classList.toggle('muted', muted);
      if (muted && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    });

    $('#prompt-audio').addEventListener('click', () => {
      if (session && session.current) {
        speakKana(session.current.item, pulseAudioRing, null, true);
      }
    });

    $('#btn-prompt-speak').addEventListener('click', () => {
      if (session && session.current) {
        const hideBlank = session.kind === 'grammar' && session.mode === 'g_cloze' && !session.locked;
        speakKana(session.current.item, pulseAudioRing, null, true, hideBlank);
      }
    });

    $('#feedback-example').addEventListener('click', (e) => {
      e.stopPropagation();
      const word = e.currentTarget.dataset.word;
      if (word) {
        ensureAudioCtx();
        speakKana(word, null, null, true);
      }
    });

    // Tap prompt card to skip wait after answering wrong (only when not in manual review mode)
    $('#prompt-card').addEventListener('click', (e) => {
      if (e.target.closest('#btn-prompt-speak') || e.target.closest('#prompt-audio') || e.target.closest('#btn-prev-question')) return;
      if (session && session.locked && session.canSkip && !session.awaitingManualNext && !session.finished) {
        advanceAfterAnswer();
      }
    });

    $('#btn-next-question').addEventListener('click', () => {
      if (session && session.awaitingManualNext && !session.finished) {
        ensureAudioCtx();
        advanceAfterAnswer();
      }
    });

    // Previous item review controls
    $('#btn-prev-question').addEventListener('click', (e) => {
      e.stopPropagation();
      openPrevModal('recent');
    });
    $('#btn-summary-prev').addEventListener('click', () => {
      openPrevModal('session');
    });
    $('#btn-close-prev').addEventListener('click', () => closePrevModal());
    $('#prev-modal').addEventListener('click', (e) => {
      if (e.target.id === 'prev-modal') closePrevModal();
    });
    $('#btn-prev-older').addEventListener('click', () => {
      if (!prevModalState) return;
      if (prevModalState.index > 0) {
        prevModalState.index -= 1;
        renderPrevModal();
      }
    });
    $('#btn-prev-newer').addEventListener('click', () => {
      if (!prevModalState) return;
      const list = getPrevList(prevModalState.source);
      const maxIdx = getMaxPrevIndex(prevModalState.source, list);
      if (prevModalState.index < maxIdx) {
        prevModalState.index += 1;
        renderPrevModal();
      } else {
        closePrevModal();
      }
    });
    $('#btn-prev-speak').addEventListener('click', () => {
      if (!prevModalState) return;
      const list = getPrevList(prevModalState.source);
      const entry = list[prevModalState.index];
      const item = resolveHistoryItem(entry);
      if (item) {
        ensureAudioCtx();
        speakKana(item, null, null, true);
      }
    });
    $('#prev-examples').addEventListener('click', (e) => {
      const chip = e.target.closest('.ex-chip');
      if (!chip || !chip.dataset.word) return;
      ensureAudioCtx();
      speakKana(chip.dataset.word, null, null, true);
    });

    // Use pointerdown for zero-lift-delay mobile response; allow tapping options to hear sound during listen-pause review
    $$('.choice-btn').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        const idx = Number(btn.dataset.index);
        if (session && session.awaitingManualNext && !session.finished && session.current) {
          inspectOptionAudio(idx, btn);
          return;
        }
        handleAnswer(idx);
      });
    });

    // Summary controls
    $('#btn-summary-home').addEventListener('click', () => switchView('home'));
    $('#btn-retry-all').addEventListener('click', () => {
      ensureAudioCtx();
      if (isListenModeActive()) {
        muted = false;
        $('#btn-quiz-sound').classList.remove('muted');
      } else {
        primeSpeech();
      }
      if (session && typeof session.retryFn === 'function') {
        session.retryFn();
        return;
      }
      let pool = getActivePool();
      if (pool.length === 0 && session && session.pool && session.pool.length > 0) {
        pool = session.pool;
        showToast('薄弱项已清空，重练上一轮题目');
      }
      startQuiz(pool, session?.kind || settings.kind);
    });
    $('#btn-retry-weak').addEventListener('click', () => {
      ensureAudioCtx();
      if (isListenModeActive()) {
        muted = false;
        $('#btn-quiz-sound').classList.remove('muted');
      } else {
        primeSpeech();
      }
      const kind = session?.kind || settings.kind;
      const lookup = kind === 'phrase'
        ? resolvePhraseById
        : kind === 'grammar'
          ? (id) => grammarById[id]
          : (id) => byId[id];
      const weakIds = session?.reviewIds || [];
      const pool = weakIds.map(lookup).filter(Boolean);
      const retryFn = session?.retryFn || null;
      if (pool.length > 0) startQuiz(pool, kind, retryFn);
    });

    // Chart controls
    $$('#chart-script-seg .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        chartState.script = btn.dataset.value;
        $$('#chart-script-seg .seg-btn').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        renderChart();
      });
    });

    $$('#chart-group-seg .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        chartState.group = btn.dataset.value;
        $$('#chart-group-seg .seg-btn').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        chartState.selectedId = null;
        $('#chart-detail-bar').hidden = true;
        renderChart();
      });
    });

    $$('#phrase-cat-seg .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        chartState.phraseCat = btn.dataset.value;
        $$('#phrase-cat-seg .seg-btn').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        renderChart();
      });
    });

    $$('#jlpt-lvl-seg .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        chartState.jlptLevel = btn.dataset.value;
        chartState.jlptLimit = 40;
        $$('#jlpt-lvl-seg .seg-btn').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        renderChart();
      });
    });

    $$('#jlpt-filter-pills .mini-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        chartState.jlptFilter = btn.dataset.jfilter;
        chartState.jlptLimit = 40;
        $$('#jlpt-filter-pills .mini-filter-btn').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        renderJlptList();
      });
    });

    let jlptSearchTimer = null;
    $('#jlpt-search').addEventListener('input', (e) => {
      const val = e.target.value.trim().toLowerCase();
      clearTimeout(jlptSearchTimer);
      jlptSearchTimer = setTimeout(() => {
        chartState.jlptQuery = val;
        chartState.jlptLimit = 40;
        renderJlptList();
      }, 120);
    });

    $$('#grammar-lvl-seg .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        chartState.grammarLevel = btn.dataset.value;
        chartState.grammarLimit = 40;
        $$('#grammar-lvl-seg .seg-btn').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
        renderChart();
      });
    });

    let grammarSearchTimer = null;
    $('#grammar-search').addEventListener('input', (e) => {
      const val = e.target.value.trim().toLowerCase();
      clearTimeout(grammarSearchTimer);
      grammarSearchTimer = setTimeout(() => {
        chartState.grammarQuery = val;
        chartState.grammarLimit = 40;
        renderGrammarList();
      }, 120);
    });

    $('#btn-jlpt-more').addEventListener('click', () => {
      if (chartState.group === 'grammar') {
        chartState.grammarLimit += 40;
        renderGrammarList();
      } else {
        chartState.jlptLimit += 40;
        renderJlptList();
      }
    });

    $('#jlpt-chart-list').addEventListener('click', (e) => {
      const card = e.target.closest('.jlpt-card');
      const ex = e.target.closest('.jlpt-ex');
      if (card && card.dataset.id) {
        chartState.selectedId = card.dataset.id;
        chartState.navKind = 'jlpt';
        updateChartSelection();
        renderChartDetail(jlptById[card.dataset.id], 'jlpt');
      }
      if (ex && ex.dataset.speak) {
        ensureAudioCtx();
        speakKana(ex.dataset.speak, null, null, true);
        return;
      }
      const head = e.target.closest('.jlpt-card-head');
      if (head && head.dataset.speak) {
        ensureAudioCtx();
        speakKana(head.dataset.speak, null, null, true);
      }
    });

    $('#grammar-chart-list').addEventListener('click', (e) => {
      const card = e.target.closest('.jlpt-card');
      const ex = e.target.closest('.jlpt-ex');
      if (card && card.dataset.id) {
        chartState.selectedId = card.dataset.id;
        chartState.navKind = 'grammar';
        updateChartSelection();
        renderChartDetail(grammarById[card.dataset.id], 'grammar');
      }
      if (ex && ex.dataset.speak) {
        ensureAudioCtx();
        speakKana(ex.dataset.speak, null, null, true);
        return;
      }
      const head = e.target.closest('.jlpt-card-head');
      if (head && head.dataset.speak) {
        ensureAudioCtx();
        speakKana(head.dataset.speak, null, null, true);
      }
    });

    const launchJlptDrill = async (lvl = chartState.jlptLevel) => {
      if (isStartingQuiz) return;
      isStartingQuiz = true;
      try {
        ensureAudioCtx();
        const items = await loadJlptLevel(lvl);
        if (!items.length) {
          showToast('暂无本级数据');
          return;
        }
        // Prioritize due/unpracticed items first for structured progression
        const due = items.filter((it) => isItemDue(it.id, 3000));
        const fresh = items.filter((it) => !kanaStats[it.id] || kanaStats[it.id].attempts === 0);
        const pool = (due.length || fresh.length)
          ? [...due.slice(0, 25), ...fresh.slice(0, 25)].slice(0, 40)
          : shuffle(items).slice(0, 40);
        settings.kind = 'phrase';
        saveSettings();
        primeSpeech();
        startQuiz(pool, 'phrase', () => launchJlptDrill(lvl));
      } finally {
        isStartingQuiz = false;
      }
    };
    $('#btn-drill-jlpt').addEventListener('click', () => launchJlptDrill(chartState.jlptLevel));

    const launchJlptWeakDrill = async (lvl = chartState.jlptLevel) => {
      if (isStartingQuiz) return;
      isStartingQuiz = true;
      try {
        ensureAudioCtx();
        const items = await loadJlptLevel(lvl);
        const weak = items.filter((it) => {
          const m = getMasteryLevel(it.id);
          return m === 'weak' || isItemDue(it.id, 3000);
        });
        if (!weak.length) {
          showToast(`${lvl} 暂无薄弱或到期词汇！`);
          return;
        }
        settings.kind = 'phrase';
        saveSettings();
        primeSpeech();
        startQuiz(weak.slice(0, 50), 'phrase', () => launchJlptWeakDrill(lvl));
      } finally {
        isStartingQuiz = false;
      }
    };
    $('#btn-drill-jlpt-weak').addEventListener('click', () => launchJlptWeakDrill(chartState.jlptLevel));

    const launchGrammarDrill = async (lvl = chartState.grammarLevel) => {
      if (isStartingQuiz) return;
      isStartingQuiz = true;
      try {
        ensureAudioCtx();
        const items = await loadGrammarLevel(lvl);
        if (!items.length) {
          showToast('暂无本级文法数据');
          return;
        }
        settings.kind = 'grammar';
        saveSettings();
        primeSpeech();
        startQuiz(shuffle(items).slice(0, 30), 'grammar', () => launchGrammarDrill(lvl));
      } finally {
        isStartingQuiz = false;
      }
    };
    $('#btn-drill-grammar').addEventListener('click', () => launchGrammarDrill(chartState.grammarLevel));

    const launchGrammarWeakDrill = async (lvl = chartState.grammarLevel) => {
      if (isStartingQuiz) return;
      isStartingQuiz = true;
      try {
        ensureAudioCtx();
        const items = await loadGrammarLevel(lvl);
        const weak = items.filter((it) => {
          const m = getMasteryLevel(it.id);
          return m === 'weak' || isItemDue(it.id, 4000);
        });
        if (!weak.length) {
          showToast(`${lvl} 暂无薄弱或到期文法！`);
          return;
        }
        settings.kind = 'grammar';
        saveSettings();
        primeSpeech();
        startQuiz(weak, 'grammar', () => launchGrammarWeakDrill(lvl));
      } finally {
        isStartingQuiz = false;
      }
    };
    $('#btn-drill-grammar-weak').addEventListener('click', () => launchGrammarWeakDrill(chartState.grammarLevel));

    $('#phrase-chart-list').addEventListener('click', (e) => {
      const card = e.target.closest('.phrase-row-card');
      if (!card || !card.dataset.id) return;
      ensureAudioCtx();
      chartState.selectedId = card.dataset.id;
      chartState.navKind = 'phrase';
      const item = phraseById[card.dataset.id];
      if (item) {
        speakKana(item, null, null, true);
        updateChartSelection();
        renderChartDetail(item, 'phrase');
      }
    });

    $('#kana-chart-grid').addEventListener('click', (e) => {
      const cell = e.target.closest('.chart-cell');
      if (!cell || !cell.dataset.id) return;
      ensureAudioCtx();
      chartState.selectedId = cell.dataset.id;
      chartState.navKind = 'kana';
      const item = byId[cell.dataset.id];
      speakKana(item, null, null, true);
      updateChartSelection();
      renderChartDetail(item, 'kana');
    });

    $('#detail-speak-btn').addEventListener('click', () => {
      if (!chartState.selectedId) return;
      ensureAudioCtx();
      const item = getChartItemById(chartState.selectedId, chartState.navKind);
      if (item) speakKana(item, null, null, true);
    });

    $('#btn-detail-prev').addEventListener('click', () => stepChartDetail(-1));
    $('#btn-detail-next').addEventListener('click', () => stepChartDetail(1));
    $('#btn-detail-close').addEventListener('click', () => {
      chartState.selectedId = null;
      $('#chart-detail-bar').hidden = true;
      updateChartSelection();
    });

    $('#detail-examples').addEventListener('click', (e) => {
      const chip = e.target.closest('.ex-chip');
      if (!chip || !chip.dataset.word) return;
      ensureAudioCtx();
      speakKana(chip.dataset.word, null, null, true);
    });

    $('#btn-drill-weak-chart').addEventListener('click', () => {
      ensureAudioCtx();
      if (chartState.group === 'phrase') {
        const weak = getWeakPhraseIds().map(resolvePhraseById).filter(Boolean);
        if (weak.length === 0) {
          showToast('目前没有薄弱词句，先去练一轮吧！');
          return;
        }
        settings.kind = 'phrase';
        settings.phrasePreset = 'weak';
        saveSettings();
        primeSpeech();
        startQuiz(weak, 'phrase');
        return;
      }
      if (chartState.group === 'grammar') {
        const weak = getWeakGrammarIds().map((id) => grammarById[id]).filter(Boolean);
        if (weak.length === 0) {
          showToast('目前没有薄弱文法，先去练一轮吧！');
          return;
        }
        settings.kind = 'grammar';
        settings.grammarPreset = 'weak';
        saveSettings();
        primeSpeech();
        startQuiz(weak, 'grammar');
        return;
      }
      const weak = getWeakKanaIds().map((id) => byId[id]).filter(Boolean);
      if (weak.length === 0) {
        showToast('目前没有薄弱项，继续保持！');
        return;
      }
      settings.kind = 'kana';
      settings.preset = 'weak';
      saveSettings();
      primeSpeech();
      startQuiz(weak, 'kana');
    });

    // Backup Modal
    $('#btn-open-backup').addEventListener('click', () => {
      $('#backup-textarea').value = '';
      $('#backup-modal').hidden = false;
    });
    $('#btn-close-backup').addEventListener('click', () => {
      $('#backup-modal').hidden = true;
    });
    $('#backup-modal').addEventListener('click', (e) => {
      if (e.target.id === 'backup-modal') $('#backup-modal').hidden = true;
    });
    $('#btn-export-backup').addEventListener('click', async () => {
      const payload = JSON.stringify({
        v: 2,
        exportedAt: new Date().toISOString(),
        stats: kanaStats,
        daily: dailyStats,
        rfVocab: loadJSON(STORAGE_KEYS.rfVocab, []),
      });
      const ta = $('#backup-textarea');
      ta.value = payload;
      ta.select();
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(payload);
          showToast('备份已复制到剪贴板');
        } else {
          document.execCommand('copy');
          showToast('已生成，请长按全选复制');
        }
      } catch {
        showToast('已生成，请长按全选复制');
      }
    });
    $('#btn-import-backup').addEventListener('click', () => {
      const raw = $('#backup-textarea').value.trim();
      if (!raw) {
        showToast('请先粘贴备份 JSON');
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed.stats !== 'object' || Array.isArray(parsed.stats)) {
          throw new Error('bad format');
        }
        const cleaned = {};
        Object.entries(parsed.stats).forEach(([id, s]) => {
          const validId = byId[id] || phraseById[id] || id.startsWith('j_') || id.startsWith('g_') || id.startsWith('rf_');
          if (validId && s && typeof s.attempts === 'number' && typeof s.correct === 'number') {
            const entry = {
              attempts: Math.max(0, Math.round(s.attempts)),
              correct: Math.max(0, Math.round(s.correct)),
              totalMs: Math.max(0, Number(s.totalMs) || 0),
              lastWrong: !!s.lastWrong,
            };
            if (typeof s.reps === 'number') entry.reps = Math.max(0, Math.round(s.reps));
            if (typeof s.interval === 'number') entry.interval = Math.max(0, Number(s.interval) || 0);
            if (typeof s.ease === 'number') entry.ease = Math.max(1.3, Math.min(2.6, Number(s.ease) || 2.3));
            if (typeof s.dueAt === 'number') entry.dueAt = s.dueAt;
            cleaned[id] = entry;
          }
        });
        kanaStats = cleaned;
        saveJSON(STORAGE_KEYS.stats, kanaStats);
        if (parsed.daily && typeof parsed.daily.date === 'string') {
          dailyStats = {
            date: parsed.daily.date,
            count: Math.max(0, Number(parsed.daily.count) || 0),
            correct: Math.max(0, Number(parsed.daily.correct) || 0),
            totalMs: Math.max(0, Number(parsed.daily.totalMs) || 0),
          };
          saveJSON(STORAGE_KEYS.daily, dailyStats);
        }
        if (Array.isArray(parsed.rfVocab)) {
          saveJSON(STORAGE_KEYS.rfVocab, parsed.rfVocab);
          syncReadflowVocab();
        }
        $('#backup-modal').hidden = true;
        preloadRelevantLevels();
        renderChart();
        renderHome();
        showToast(`已恢复 ${Object.keys(cleaned).length} 条学习记录`);
      } catch {
        showToast('备份格式无效，请检查内容');
      }
    });

    $('#btn-reset-stats').addEventListener('click', () => {
      if (confirm('确定要清空所有练习记录和掌握度数据吗？')) {
        kanaStats = {};
        recentHistory = [];
        dailyStats = { date: todayKey(), count: 0, correct: 0, totalMs: 0 };
        saveJSON(STORAGE_KEYS.stats, kanaStats);
        saveJSON(STORAGE_KEYS.recent, recentHistory);
        saveJSON(STORAGE_KEYS.daily, dailyStats);
        chartState.selectedId = null;
        $('#chart-detail-bar').hidden = true;
        renderChart();
        renderHome();
        showToast('记录已清空');
      }
    });

    // Keyboard shortcuts (desktop convenience)
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const backupModal = $('#backup-modal');
      if (backupModal && !backupModal.hidden) {
        if (e.key === 'Escape') {
          backupModal.hidden = true;
        }
        return;
      }

      const tag = (e.target && e.target.tagName) || '';
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!(e.target && e.target.isContentEditable);
      if (isTyping) {
        if (e.key === 'Escape' && e.target && typeof e.target.blur === 'function') {
          e.target.blur();
        }
        return;
      }

      if (e.key.toLowerCase() === 'b' || (e.key === 'Tab' && views.quiz.classList.contains('active'))) {
        e.preventDefault();
        toggleBossScreen();
        return;
      }
      if (bossActive) {
        if (e.key === 'Escape') toggleBossScreen(false);
        return;
      }
      if (prevModalState) {
        const list = getPrevList(prevModalState.source);
        const maxIdx = getMaxPrevIndex(prevModalState.source, list);
        if (e.key === 'Escape') {
          closePrevModal();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          if (prevModalState.index > 0) {
            prevModalState.index -= 1;
            renderPrevModal();
          }
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          if (prevModalState.index < maxIdx) {
            prevModalState.index += 1;
            renderPrevModal();
          } else {
            closePrevModal();
          }
        } else if (e.key === ' ' || e.key.toLowerCase() === 'r') {
          e.preventDefault();
          const item = resolveHistoryItem(list[prevModalState.index]);
          if (item) speakKana(item, null, null, true);
        }
        return;
      }
      if (views.quiz.classList.contains('active') && session && !session.finished) {
        if (['1', '2', '3', '4'].includes(e.key)) {
          const idx = Number(e.key) - 1;
          if (session.awaitingManualNext) {
            const btn = $$('.choice-btn')[idx];
            if (btn && !btn.hidden) inspectOptionAudio(idx, btn);
          } else {
            handleAnswer(idx);
          }
        } else if (e.key === 'Enter' && session.awaitingManualNext) {
          e.preventDefault();
          advanceAfterAnswer();
        } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          openPrevModal('recent');
        } else if (e.key === ' ' || e.key.toLowerCase() === 'r') {
          e.preventDefault();
          if (session.current) {
            const hideBlank = session.kind === 'grammar' && session.mode === 'g_cloze' && !session.locked;
            speakKana(session.current.item, pulseAudioRing, null, true, hideBlank);
          }
        } else if (e.key === 'Escape') {
          $('#btn-quiz-exit').click();
        }
      } else if (views.summary.classList.contains('active') && (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'p')) {
        e.preventDefault();
        openPrevModal('session');
      } else if (views.chart.classList.contains('active') && !$('#chart-detail-bar').hidden) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepChartDetail(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepChartDetail(1);
        } else if (e.key === 'Escape') {
          chartState.selectedId = null;
          $('#chart-detail-bar').hidden = true;
          updateChartSelection();
        }
      } else if (views.home.classList.contains('active') && e.key === 'Enter') {
        if (e.target && e.target.closest('button, a, input, label, [role="button"]')) return;
        if (!$('#btn-start').disabled) $('#btn-start').click();
      }
    });
  }

  // ===== Quiz Engine =====
  function startQuiz(pool, kindOverride = null, retryFn = null) {
    if (!pool || pool.length === 0) {
      showToast('练习范围为空，请先选择内容');
      return;
    }

    stopTimers();

    const kind = kindOverride || settings.kind;
    const isPhrase = kind === 'phrase';
    const isGrammar = kind === 'grammar';
    let mode = isGrammar ? settings.grammarMode : (isPhrase ? settings.phraseMode : settings.mode);
    let activePool = pool.slice();

    if (isPhrase && mode === 'p_romaji') {
      const hasReadingDiff = activePool.filter((p) => p.text && p.romaji && p.text !== p.romaji);
      if (hasReadingDiff.length >= 1) {
        activePool = hasReadingDiff;
      } else {
        mode = 'p_meaning';
        showToast('所选范围均为纯假名/外来语，已自动切为「看词选义」');
      }
    }

    if (isPhrase && mode === 'p_cloze') {
      const withEx = activePool.filter((p) => p.exJp && p.exJp.length >= 4);
      if (withEx.length >= 4) {
        activePool = withEx;
      } else {
        mode = 'p_meaning';
        showToast('当前范围例句不足，已自动切为「看词选义」');
      }
    }

    const isTimed = settings.length === '30s' || settings.length === '60s';
    const timeLimitSec = settings.length === '30s' ? 30 : settings.length === '60s' ? 60 : 0;
    const totalQuestions = settings.length === '20q' ? 20 : 0;

    session = {
      kind,
      pool: activePool,
      mode,
      retryFn: typeof retryFn === 'function' ? retryFn : null,
      script: settings.script,
      isTimed,
      timeLimitMs: timeLimitSec * 1000,
      endTime: isTimed ? performance.now() + timeLimitSec * 1000 : 0,
      totalQuestions,
      history: [],
      streak: 0,
      bestStreak: 0,
      lastItemId: null,
      locked: false,
      canSkip: false,
      awaitingManualNext: false,
      pausedRemainingMs: 0,
      finished: false,
      current: null,
      questionStartMs: 0,
      awaitingAudioStart: false,
      timerInterval: null,
      nextTimeout: null,
    };

    $('#streak-badge').hidden = true;
    $('#quiz-progress-pill').classList.remove('urgent');
    $('#quiz-progress-bar').style.width = isTimed ? '100%' : '0%';

    switchView('quiz');
    nextQuestion();

    session.timerInterval = setInterval(updateTimers, 80);
  }

  function stopTimers() {
    if (session) {
      if (session.timerInterval) clearInterval(session.timerInterval);
      if (session.nextTimeout) clearTimeout(session.nextTimeout);
      session.timerInterval = null;
      session.nextTimeout = null;
    }
  }

  function updateTimers() {
    if (!session || session.finished || bossActive || session.awaitingManualNext || prevModalState) return;
    const now = performance.now();

    if (!session.locked) {
      const elapsed = session.awaitingAudioStart ? 0 : Math.max(0, now - session.questionStartMs);
      $('#prompt-timer').textContent = `${(elapsed / 1000).toFixed(1)}s`;
    }

    if (session.isTimed) {
      const remaining = Math.max(0, session.endTime - now);
      const secText = (remaining / 1000).toFixed(remaining < 10000 ? 1 : 0);
      $('#quiz-counter').textContent = `${secText}s · ${session.history.length}题`;
      const pct = (remaining / session.timeLimitMs) * 100;
      $('#quiz-progress-bar').style.width = `${pct}%`;
      $('#quiz-progress-pill').classList.toggle('urgent', remaining <= 7000);

      if (remaining <= 0) {
        finishQuiz();
      }
    }
  }

  function pickNextItem() {
    const pool = session.pool;
    if (pool.length === 1) return pool[0];

    const candidates = pool.filter((item) => item.id !== session.lastItemId);
    const now = Date.now();
    const slowMs = session.kind === 'grammar' ? 4000 : session.kind === 'phrase' ? 2800 : 1800;

    // SRS-aware weighted random: due items get top priority, followed by weak/unseen
    const weights = candidates.map((item) => {
      const s = kanaStats[item.id];
      if (!s || s.attempts === 0) return 1.8;
      let w = 1.0;
      if (typeof s.dueAt === 'number' && s.dueAt <= now) w += 2.6;
      const acc = s.correct / s.attempts;
      if (acc < 0.7) w += 1.8;
      else if (acc < 0.85) w += 0.9;
      if (s.lastWrong) w += 1.5;
      const avgMs = s.totalMs / s.attempts;
      if (avgMs > slowMs) w += 0.7;
      if (typeof s.dueAt === 'number' && s.dueAt > now + DAY_MS) w = Math.max(0.25, w * 0.4);
      return w;
    });

    const totalW = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * totalW;
    for (let i = 0; i < candidates.length; i++) {
      r -= weights[i];
      if (r <= 0) return candidates[i];
    }
    return candidates[candidates.length - 1];
  }

  function pickScriptForItem() {
    if (session.script === 'hira') return 'hira';
    if (session.script === 'kata') return 'kata';
    return Math.random() < 0.5 ? 'hira' : 'kata';
  }

  function generateDistractors(target, count = 3) {
    // Avoid picking entries with overlapping primary romaji sound (ji/dji, zu/dzu)
    const baseRomaji = (e) => e.romaji.split(' ')[0];
    const targetBase = baseRomaji(target);

    const usedIds = new Set([target.id]);
    const usedBases = new Set([targetBase]);
    const result = [];

    const tryAdd = (cand) => {
      if (!cand || usedIds.has(cand.id)) return false;
      const b = baseRomaji(cand);
      if (usedBases.has(b)) return false;
      usedIds.add(cand.id);
      usedBases.add(b);
      result.push(cand);
      return true;
    };

    if (settings.smart && confusableMap[target.id]) {
      const confIds = shuffle(Array.from(confusableMap[target.id]));
      const inPool = confIds
        .map((id) => byId[id])
        .filter((e) => e && session.pool.some((p) => p.id === e.id));
      const sameGroup = confIds
        .map((id) => byId[id])
        .filter((e) => e && e.group === target.group);
      const others = confIds.map((id) => byId[id]).filter(Boolean);

      for (const c of [...inPool, ...sameGroup, ...others]) {
        if (result.length >= count) break;
        tryAdd(c);
      }
    }

    const poolShuffled = shuffle(session.pool.slice());
    for (const c of poolShuffled) {
      if (result.length >= count) break;
      tryAdd(c);
    }

    if (result.length < count) {
      const sameGroupAll = shuffle(entries.filter((e) => e.group === target.group));
      for (const c of sameGroupAll) {
        if (result.length >= count) break;
        tryAdd(c);
      }
    }

    if (result.length < count) {
      for (const c of shuffle(entries.slice())) {
        if (result.length >= count) break;
        tryAdd(c);
      }
    }

    return result;
  }

  function extractKanjiChars(str) {
    return (str || '').match(/[\u4e00-\u9faf]/g) || [];
  }

  function getScriptType(str) {
    if (!str) return 'other';
    if (/^[\u30a0-\u30ffー]+$/.test(str)) return 'kata';
    if (/[\u4e00-\u9faf]/.test(str)) return 'kanji';
    return 'hira';
  }

  function buildVocabCloze(item) {
    const sent = item.exJp || '';
    if (!sent) return { html: escHtml(item.text), usedCloze: false };
    const word = item.text || '';
    const reading = item.romaji || '';
    const blank = '<span class="cloze-blank">　　</span>';

    if (word && sent.includes(word)) {
      return { html: escHtml(sent).replace(escHtml(word), blank), usedCloze: true };
    }
    if (reading && reading !== word && sent.includes(reading)) {
      return { html: escHtml(sent).replace(escHtml(reading), blank), usedCloze: true };
    }

    // Match conjugated kanji+okurigana stem (e.g., 食べる -> 食べた / 食べている)
    const kanjis = extractKanjiChars(word);
    if (kanjis.length > 0) {
      const firstK = word.indexOf(kanjis[0]);
      const lastK = word.lastIndexOf(kanjis[kanjis.length - 1]);
      const stem = word.slice(firstK, lastK + 1);
      if (stem && sent.includes(stem)) {
        const re = new RegExp(`${escRegExp(stem)}[\\u3040-\\u309f]{0,4}`);
        const replaced = sent.replace(re, '___CLOZE___');
        if (replaced !== sent) {
          return { html: escHtml(replaced).replace('___CLOZE___', blank), usedCloze: true };
        }
      }
    }

    return { html: `${escHtml(sent)}<div class="prompt-subhint">选出对应句意「${escHtml(item.exZh || item.meaning)}」的词</div>`, usedCloze: false };
  }

  function escRegExp(str) {
    return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function generatePhraseDistractors(target, count = 3, mode = 'p_meaning') {
    const usedIds = new Set([target.id]);
    const usedText = new Set([target.text]);
    const usedMeaning = new Set([target.meaning]);
    const usedReading = new Set([target.romaji]);
    const result = [];

    const tryAdd = (cand) => {
      if (!cand || usedIds.has(cand.id)) return false;
      if (usedText.has(cand.text) || usedMeaning.has(cand.meaning)) return false;
      if (mode === 'p_romaji' && usedReading.has(cand.romaji)) return false;
      usedIds.add(cand.id);
      usedText.add(cand.text);
      usedMeaning.add(cand.meaning);
      usedReading.add(cand.romaji);
      result.push(cand);
      return true;
    };

    const smartCands = [];
    if (settings.smart && target.isJlpt && jlptIndexes[target.cat]) {
      const idxMap = jlptIndexes[target.cat];
      // 1. Homophones (great for meaning/cloze confusion, e.g. 過程 vs 課程)
      if (mode !== 'p_romaji' && idxMap.byReading[target.romaji]) {
        smartCands.push(...shuffle(idxMap.byReading[target.romaji]));
      }
      // 2. Shared Kanji compounds (great for both kanji reading and meaning)
      const kanjis = extractKanjiChars(target.text);
      kanjis.forEach((k) => {
        if (idxMap.byKanji[k]) smartCands.push(...shuffle(idxMap.byKanji[k]).slice(0, 10));
      });
    }

    const targetType = getScriptType(target.text);
    const sameTypePool = shuffle(session.pool.filter((p) => p.cat === target.cat && getScriptType(p.text) === targetType));
    const sameCatPool = shuffle(session.pool.filter((p) => p.cat === target.cat));
    const isJlpt = target.isJlpt;
    const sameCatAll = isJlpt ? [] : shuffle(phrases.filter((p) => p.cat === target.cat));
    let sameJlptAll = [];
    if (isJlpt && jlptCache[target.cat]) {
      const cached = jlptCache[target.cat];
      if (mode === 'p_romaji') {
        const diffReading = shuffle(cached.filter((p) => p.text && p.romaji && p.text !== p.romaji));
        const rest = shuffle(cached.filter((p) => !p.text || !p.romaji || p.text === p.romaji));
        sameJlptAll = [...diffReading, ...rest];
      } else {
        sameJlptAll = shuffle(cached);
      }
    }
    const byLenAll = isJlpt ? shuffle(session.pool) : shuffle(phrases.filter((p) => Math.abs(p.text.length - target.text.length) <= 2));

    for (const c of [...smartCands, ...sameTypePool, ...sameCatPool, ...sameCatAll, ...sameJlptAll, ...byLenAll, ...shuffle(phrases)]) {
      if (result.length >= count) break;
      tryAdd(c);
    }
    return result;
  }

  function generateGrammarChoices(target, mode) {
    const allGrammarEntries = Object.values(grammarById);
    if (mode === 'g_cloze') {
      const used = new Set([target.answer]);
      const opts = [{ id: target.id, label: target.answer, isCorrect: true, item: target }];
      const candLabels = [...(target.distractors || [])];
      for (const lbl of candLabels) {
        if (opts.length >= 4) break;
        if (lbl && !used.has(lbl)) {
          used.add(lbl);
          const matched = allGrammarEntries.find(
            (g) => g.id !== target.id && (g.answer === lbl || (g.pattern || '').replace(/〜/g, '') === lbl)
          ) || null;
          opts.push({ id: `${target.id}_d_${opts.length}`, label: lbl, isCorrect: false, item: matched });
        }
      }
      if (opts.length < 4) {
        const fallback = [...shuffle(session.pool), ...shuffle(grammarCache[target.level] || []), ...shuffle(allGrammarEntries)];
        for (const g of fallback) {
          if (opts.length >= 4) break;
          if (g.answer && !used.has(g.answer)) {
            used.add(g.answer);
            opts.push({ id: g.id, label: g.answer, isCorrect: false, item: g });
          }
        }
      }
      const shuffled = shuffle(opts);
      return { options: shuffled, correctIndex: shuffled.findIndex((o) => o.isCorrect) };
    }

    if (mode === 'g_conn') {
      const used = new Set([target.connection]);
      const opts = [{ id: target.id, label: target.connection, isCorrect: true, item: target }];
      const fallback = [...shuffle(grammarCache[target.level] || []), ...shuffle(session.pool), ...shuffle(allGrammarEntries)];
      for (const g of fallback) {
        if (opts.length >= 4) break;
        if (g.connection && !used.has(g.connection)) {
          used.add(g.connection);
          opts.push({ id: g.id, label: g.connection, isCorrect: false, item: g });
        }
      }
      const shuffled = shuffle(opts);
      return { options: shuffled, correctIndex: shuffled.findIndex((o) => o.isCorrect) };
    }

    // g_meaning
    const used = new Set([target.meaning]);
    const opts = [{ id: target.id, label: target.meaning, isCorrect: true, item: target }];
    const sameGroup = shuffle(session.pool.filter((g) => g.group === target.group));
    const rest = shuffle(allGrammarEntries);
    for (const g of [...sameGroup, ...session.pool, ...rest]) {
      if (opts.length >= 4) break;
      if (g.meaning && !used.has(g.meaning)) {
        used.add(g.meaning);
        opts.push({ id: g.id, label: g.meaning, isCorrect: false, item: g });
      }
    }
    const shuffled = shuffle(opts);
    return { options: shuffled, correctIndex: shuffled.findIndex((o) => o.isCorrect) };
  }

  function nextQuestion() {
    if (!session || session.finished) return;

    const isPhrase = session.kind === 'phrase';
    const isGrammar = session.kind === 'grammar';
    const item = pickNextItem();
    session.lastItemId = item.id;
    const promptScript = isPhrase ? 'phrase' : isGrammar ? 'grammar' : pickScriptForItem();
    const answerScript = !isPhrase && !isGrammar && session.mode === 'pair'
      ? (promptScript === 'hira' ? 'kata' : 'hira')
      : promptScript;

    let options;
    let correctIndex;
    if (isGrammar) {
      const built = generateGrammarChoices(item, session.mode);
      options = built.options;
      correctIndex = built.correctIndex;
    } else {
      const distractors = isPhrase
        ? generatePhraseDistractors(item, 3, session.mode)
        : generateDistractors(item, 3);
      options = shuffle([item, ...distractors]);
      correctIndex = options.findIndex((o) => o.id === item.id);
    }

    const isListen = isPhrase ? session.mode === 'p_listen' : (!isGrammar && session.mode === 'listen');

    session.current = {
      item,
      promptScript,
      answerScript,
      options,
      correctIndex,
      isListen,
    };
    session.locked = false;
    session.canSkip = false;
    session.awaitingManualNext = false;
    session.awaitingAudioStart = isListen && !muted && !ttsMissing;
    session.questionStartMs = performance.now();
    $('#btn-next-question').hidden = true;
    updatePrevButton();

    // Update Header Progress
    if (!session.isTimed) {
      if (session.totalQuestions > 0) {
        const idx = session.history.length + 1;
        $('#quiz-counter').textContent = `${idx} / ${session.totalQuestions}`;
        $('#quiz-progress-bar').style.width = `${(session.history.length / session.totalQuestions) * 100}%`;
      } else {
        $('#quiz-counter').textContent = `已完成 ${session.history.length} 题`;
        $('#quiz-progress-bar').style.width = '100%';
      }
    }

    // Reset card styling
    const card = $('#prompt-card');
    card.classList.remove('state-correct', 'state-wrong', 'can-skip');
    $('#prompt-timer').textContent = '0.0s';

    const visualWrap = $('#prompt-visual');
    const promptChar = $('#prompt-char');
    const audioBtn = $('#prompt-audio');
    const miniSpeak = $('#btn-prompt-speak');
    const feedback = $('#feedback-text');
    const exBtn = $('#feedback-example');
    const ttsNote = $('#tts-fallback-note');
    feedback.className = 'feedback-text';
    exBtn.hidden = true;
    exBtn.dataset.word = '';
    exBtn.textContent = '';

    // Reset font modifiers
    promptChar.classList.remove('font-mincho', 'weight-reg', 'weight-bold', 'yoon', 'is-word', 'is-sentence', 'is-cloze');
    let fontBadge = '';
    if (settings.randfont && !isListen) {
      const useMincho = Math.random() < 0.5;
      if (useMincho) {
        promptChar.classList.add('font-mincho');
        fontBadge = ' · 明朝';
      } else {
        fontBadge = ' · 黑体';
      }
      if (Math.random() < 0.35) promptChar.classList.add('weight-reg');
      else if (Math.random() > 0.65) promptChar.classList.add('weight-bold');
    }

    if (isListen) {
      visualWrap.hidden = true;
      promptChar.textContent = '';
      audioBtn.hidden = false;
      miniSpeak.hidden = true;
      ttsNote.hidden = !(muted || ttsMissing || !('speechSynthesis' in window));
      if (isPhrase) {
        $('#prompt-tag').textContent = `听音选词 · ${PHRASE_CAT_LABELS[item.cat] || '词句'}`;
        feedback.textContent = '听发音，选出对应的词句';
      } else {
        $('#prompt-tag').textContent = promptScript === 'hira' ? '听音选平假名' : '听音选片假名';
        feedback.textContent = '听读音，选出对应的假名';
      }
      const currentSession = session;
      const currentQ = session.current;
      speakKana(item, pulseAudioRing, () => {
        if (currentSession && currentSession.current === currentQ && currentSession.awaitingAudioStart) {
          currentSession.awaitingAudioStart = false;
          currentSession.questionStartMs = performance.now();
        }
      });
    } else if (isGrammar) {
      visualWrap.hidden = false;
      audioBtn.hidden = true;
      miniSpeak.hidden = false;
      if (session.mode === 'g_cloze') {
        const blankHtml = escHtml(item.exJp).replace('（　　）', '<span class="cloze-blank">　　</span>');
        promptChar.innerHTML = `${blankHtml}${item.exZh ? `<div class="prompt-subhint">${escHtml(item.exZh)}</div>` : ''}`;
        promptChar.classList.add('is-cloze');
        $('#prompt-tag').textContent = `${item.level} 文法 · ${item.group}${fontBadge}`;
        feedback.textContent = '选出填入空白处的最合适文型';
      } else if (session.mode === 'g_conn') {
        promptChar.innerHTML = `${escHtml(item.pattern)}<div class="prompt-subhint">${escHtml(item.meaning)}</div>`;
        promptChar.classList.add('is-word');
        $('#prompt-tag').textContent = `${item.level} 接续 · ${item.group}${fontBadge}`;
        feedback.textContent = '选出正确的文法接续形式';
      } else {
        promptChar.innerHTML = `${escHtml(item.pattern)}<div class="prompt-subhint">${escHtml(item.exFull)}</div>`;
        promptChar.classList.add('is-word');
        $('#prompt-tag').textContent = `${item.level} 语义 · ${item.group}${fontBadge}`;
        feedback.textContent = '选出该文型的准确中文含义';
      }
      retriggerAnimation(visualWrap);
    } else if (isPhrase) {
      visualWrap.hidden = false;
      audioBtn.hidden = true;
      miniSpeak.hidden = false;
      if (session.mode === 'p_cloze') {
        const cloze = buildVocabCloze(item);
        promptChar.innerHTML = `${cloze.html}${cloze.usedCloze && item.exZh ? `<div class="prompt-subhint">${escHtml(item.exZh)}</div>` : ''}`;
        promptChar.classList.add('is-cloze');
        $('#prompt-tag').textContent = `${PHRASE_CAT_LABELS[item.cat] || '词句'} · 例句填空${fontBadge}`;
        feedback.textContent = '结合句意选出最合适的词';
      } else {
        const txt = item.text;
        promptChar.textContent = txt;
        promptChar.classList.add(item.cat === 'sent' || txt.length >= 7 ? 'is-sentence' : 'is-word');
        $('#prompt-tag').textContent = (PHRASE_CAT_LABELS[item.cat] || '词句') + fontBadge;
        feedback.textContent = session.mode === 'p_meaning' ? '选出对应的中文意思' : '选出正确的读音';
      }
      retriggerAnimation(visualWrap);
    } else if (session.mode === 'pair') {
      visualWrap.hidden = false;
      audioBtn.hidden = true;
      miniSpeak.hidden = false;
      const ch = item[promptScript];
      promptChar.textContent = ch;
      promptChar.classList.toggle('yoon', ch.length > 1);
      $('#prompt-tag').textContent = (promptScript === 'hira' ? '平 → 片' : '片 → 平') + fontBadge;
      feedback.textContent = promptScript === 'hira' ? '选出对应的片假名' : '选出对应的平假名';
      retriggerAnimation(visualWrap);
    } else {
      visualWrap.hidden = false;
      audioBtn.hidden = true;
      miniSpeak.hidden = false;
      const ch = item[promptScript];
      promptChar.textContent = ch;
      promptChar.classList.toggle('yoon', ch.length > 1);
      $('#prompt-tag').textContent = (promptScript === 'hira' ? '平假名' : '片假名') + fontBadge;
      feedback.textContent = '快速选出正确读音';
      retriggerAnimation(visualWrap);
    }

    // Render 4 choices
    const btns = $$('.choice-btn');
    btns.forEach((btn, idx) => {
      if (idx >= options.length) {
        btn.hidden = true;
        btn.disabled = true;
        btn.textContent = '';
        btn.className = 'choice-btn';
        return;
      }
      const opt = options[idx];
      btn.hidden = false;
      btn.disabled = false;
      btn.className = 'choice-btn';

      if (isGrammar) {
        btn.textContent = opt.label;
        btn.classList.add('is-phrase');
        if (opt.label.length >= 10) btn.classList.add('is-phrase-long');
      } else if (isPhrase) {
        if (session.mode === 'p_romaji') {
          btn.textContent = opt.romaji;
          btn.classList.add('is-phrase');
          if (opt.romaji.length >= 13) btn.classList.add('is-phrase-long');
        } else if (session.mode === 'p_meaning') {
          btn.textContent = opt.meaning;
          btn.classList.add('is-phrase');
          if (opt.meaning.length >= 8) btn.classList.add('is-phrase-long');
        } else {
          btn.textContent = opt.text;
          btn.classList.add('is-kana', 'is-phrase');
          if (opt.text.length >= 8) btn.classList.add('is-phrase-long');
        }
      } else if (session.mode === 'visual') {
        const text = opt.romaji;
        btn.textContent = text;
        if (text.length >= 6) btn.classList.add('is-romaji-long');
      } else {
        const ch = opt[answerScript];
        btn.textContent = ch;
        btn.classList.add('is-kana');
        if (ch.length > 1) btn.classList.add('is-yoon');
      }
    });
  }

  function handleAnswer(choiceIndex) {
    if (!session || session.locked || session.finished || !session.current) return;
    if (choiceIndex < 0 || choiceIndex >= session.current.options.length) return;
    session.locked = true;

    const elapsedMs = Math.round(performance.now() - session.questionStartMs);
    const { item, promptScript, correctIndex, options } = session.current;
    const isCorrect = choiceIndex === correctIndex;

    // Update streak
    if (isCorrect) {
      session.streak += 1;
      if (session.streak > session.bestStreak) session.bestStreak = session.streak;
    } else {
      session.streak = 0;
    }

    const streakBadge = $('#streak-badge');
    if (session.streak >= 2) {
      streakBadge.hidden = false;
      $('#streak-count').textContent = session.streak;
      retriggerAnimation(streakBadge, 'pop');
    } else {
      streakBadge.hidden = true;
    }

    // Record history (current round + cross-round recent history)
    const chosenOpt = options[choiceIndex];
    const { distractors: _omitDistractors, ...slimItem } = item;
    const slimChosen = chosenOpt
      ? {
          id: chosenOpt.id,
          label: chosenOpt.label,
          text: chosenOpt.text,
          hira: chosenOpt.hira,
          kata: chosenOpt.kata,
          romaji: chosenOpt.romaji,
          pattern: chosenOpt.pattern,
        }
      : null;
    const histEntry = {
      id: item.id,
      kind: session.kind,
      mode: session.mode,
      item: slimItem,
      promptScript,
      answerScript: session.current.answerScript,
      correct: isCorrect,
      ms: elapsedMs,
      chosenId: chosenOpt.id,
      chosen: slimChosen,
      isListen: !!session.current.isListen,
    };
    session.history.push(histEntry);
    recentHistory.push(histEntry);
    if (recentHistory.length > 60) {
      recentHistory = recentHistory.slice(recentHistory.length - 60);
    }
    saveJSON(STORAGE_KEYS.recent, recentHistory);
    updatePrevButton();

    // Update persistent stats + SRS schedule
    const slowMs = session.kind === 'grammar' ? 4000 : session.kind === 'phrase' ? 2800 : 1400;
    const basePrev = kanaStats[item.id] || { attempts: 0, correct: 0, totalMs: 0, lastWrong: false };
    basePrev.attempts += 1;
    if (isCorrect) {
      basePrev.correct += 1;
      basePrev.lastWrong = false;
    } else {
      basePrev.lastWrong = true;
    }
    basePrev.totalMs += Math.min(elapsedMs, 8000);
    kanaStats[item.id] = updateSrsStat(basePrev, isCorrect, elapsedMs, slowMs);
    saveJSON(STORAGE_KEYS.stats, kanaStats);

    if (dailyStats.date !== todayKey()) {
      dailyStats = { date: todayKey(), count: 0, correct: 0, totalMs: 0 };
    }
    dailyStats.count += 1;
    if (isCorrect) dailyStats.correct += 1;
    dailyStats.totalMs += Math.min(elapsedMs, 8000);
    saveJSON(STORAGE_KEYS.daily, dailyStats);

    // Visual & Audio Feedback
    const btns = $$('.choice-btn');
    btns.forEach((b, idx) => {
      b.disabled = true;
      if (idx === correctIndex) {
        b.classList.add('correct');
      } else if (idx === choiceIndex && !isCorrect) {
        b.classList.add('wrong');
      } else {
        b.classList.add('dimmed');
      }
    });

    const card = $('#prompt-card');
    const feedback = $('#feedback-text');
    const exBtn = $('#feedback-example');
    const msText = elapsedMs >= 1000 ? `${(elapsedMs / 1000).toFixed(2)}s` : `${elapsedMs}ms`;
    const isPhrase = session.kind === 'phrase';
    const isGrammar = session.kind === 'grammar';
    const isListen = !!session.current.isListen;

    if (isGrammar) {
      if (isCorrect) {
        card.classList.add('state-correct');
        feedback.className = 'feedback-text ok';
        const speedTag = elapsedMs < 2000 ? ' ⚡' : '';
        feedback.textContent = `${item.pattern} · ${item.meaning} · ${msText}${speedTag}`;
        playSfx('correct');
      } else {
        session.canSkip = true;
        card.classList.add('state-wrong', 'can-skip');
        feedback.className = 'feedback-text bad';
        feedback.textContent = `正确：${item.answer}（${item.connection}）`;
        playSfx('wrong');
      }
      if (item.contrast || item.exFull) {
        exBtn.hidden = false;
        exBtn.dataset.word = item.exFull || item.pattern;
        exBtn.textContent = item.contrast ? `辨析：${item.contrast}` : `例：${item.exFull}`;
      }
    } else if (isPhrase) {
      if (isCorrect) {
        card.classList.add('state-correct');
        feedback.className = 'feedback-text ok';
        const speedTag = elapsedMs < 950 ? ' ⚡' : '';
        feedback.textContent = `${item.romaji} · ${item.meaning} · ${msText}${speedTag}`;
        playSfx('correct');
      } else {
        session.canSkip = true;
        card.classList.add('state-wrong', 'can-skip');
        feedback.className = 'feedback-text bad';
        feedback.textContent = `正确：${item.text} = ${item.romaji}（${item.meaning}）`;
        playSfx('wrong');
      }
      if (item.note) {
        exBtn.hidden = false;
        exBtn.dataset.word = item.exJp || item.text;
        exBtn.textContent = item.exJp ? `例：${item.note}` : `提示：${item.note}`;
      }
    } else if (isCorrect) {
      card.classList.add('state-correct');
      feedback.className = 'feedback-text ok';
      const speedTag = elapsedMs < 650 ? ' ⚡' : elapsedMs < 1100 ? ' ✓' : '';
      feedback.textContent = `${item[promptScript]} = ${item.romaji} · ${msText}${speedTag}`;
      playSfx('correct');
    } else {
      const chosen = options[choiceIndex];
      session.canSkip = true;
      card.classList.add('state-wrong', 'can-skip');
      feedback.className = 'feedback-text bad';
      if (session.mode === 'visual') {
        feedback.textContent = `你选 ${chosen[promptScript]}(${chosen.romaji.split(' ')[0]}) · 正确 ${item[promptScript]}(${item.romaji.split(' ')[0]})`;
      } else if (session.mode === 'pair') {
        feedback.textContent = `你选 ${chosen[session.current.answerScript]}(${chosen.romaji.split(' ')[0]}) · 正确 ${item[session.current.answerScript]}(${item.romaji.split(' ')[0]})`;
      } else {
        feedback.textContent = `你选 ${chosen[session.current.answerScript]}(${chosen.romaji.split(' ')[0]}) · 正确 ${item.hira}/${item.kata}(${item.romaji.split(' ')[0]})`;
      }
      playSfx('wrong');
    }

    // Show clickable example word for single kana feedback
    if (!isPhrase && !isGrammar && kanaExamples[item.id]) {
      const ex = kanaExamples[item.id][promptScript] || kanaExamples[item.id].hira;
      if (ex && (!isCorrect || !settings.rapid)) {
        exBtn.hidden = false;
        exBtn.dataset.word = ex[0];
        exBtn.textContent = `例：${ex[0]} (${ex[1]}) ${ex[2]}`;
      }
    }

    // In listen mode, briefly reveal the kana/phrase on wrong answer
    if (isListen && !isCorrect) {
      $('#prompt-visual').hidden = false;
      $('#prompt-audio').hidden = true;
      const pChar = $('#prompt-char');
      pChar.classList.remove('yoon', 'is-word', 'is-sentence', 'is-cloze');
      if (isPhrase) {
        pChar.textContent = item.text;
        pChar.classList.add(item.cat === 'sent' || item.text.length >= 7 ? 'is-sentence' : 'is-word');
      } else {
        const ch = item[promptScript];
        pChar.textContent = ch;
        pChar.classList.toggle('yoon', ch.length > 1);
      }
    }

    // Auto speak on visual / pair mode to reinforce pronunciation reflex
    if (settings.autospeak && !isListen) {
      speakKana(item);
    }

    // Schedule next question or pause for manual listen-and-compare review (all modes)
    const reachedLimit = !session.isTimed && session.totalQuestions > 0 && session.history.length >= session.totalQuestions;
    const pauseForReview = !isCorrect && !!settings.listenPause;

    if (pauseForReview) {
      session.awaitingManualNext = true;
      session.canSkip = false;
      if (session.isTimed) {
        session.pausedRemainingMs = Math.max(0, session.endTime - performance.now());
      }
      card.classList.remove('can-skip');
      btns.forEach((b) => {
        b.disabled = false;
        b.classList.add('inspectable');
      });
      const nextBtn = $('#btn-next-question');
      nextBtn.textContent = reachedLimit ? '查看结算' : '下一题 →';
      nextBtn.hidden = false;
      $('#btn-prompt-speak').hidden = false;
      feedback.textContent += isGrammar ? ' · 点选项查看/听例句' : ' · 点各选项对比听音';
      return;
    }

    const delayMs = isCorrect
      ? (settings.rapid ? 150 : (isGrammar ? 680 : isPhrase ? 520 : 340))
      : (settings.rapid ? 900 : (isGrammar ? 1650 : isPhrase ? 1280 : 1080));

    session.nextTimeout = setTimeout(() => {
      if (!session || session.finished) return;
      advanceAfterAnswer();
    }, delayMs);
  }

  function advanceAfterAnswer() {
    if (!session || session.finished) return;
    if (session.nextTimeout) {
      clearTimeout(session.nextTimeout);
      session.nextTimeout = null;
    }
    if (session.awaitingManualNext && session.isTimed && session.pausedRemainingMs > 0) {
      session.endTime = performance.now() + session.pausedRemainingMs;
      session.pausedRemainingMs = 0;
    }
    session.awaitingManualNext = false;
    $('#btn-next-question').hidden = true;
    const reachedLimit = !session.isTimed && session.totalQuestions > 0 && session.history.length >= session.totalQuestions;
    if (reachedLimit) {
      finishQuiz();
    } else {
      nextQuestion();
    }
  }

  function inspectOptionAudio(idx, btn) {
    if (!session || !session.current) return;
    const opt = session.current.options[idx];
    if (!opt) return;
    ensureAudioCtx();
    $$('.choice-btn').forEach((b) => b.classList.remove('is-playing'));
    btn.classList.add('is-playing');
    setTimeout(() => btn.classList.remove('is-playing'), 650);

    const feedback = $('#feedback-text');
    const isPhrase = session.kind === 'phrase';
    const isGrammar = session.kind === 'grammar';
    const isCorrectOpt = idx === session.current.correctIndex;
    feedback.className = `feedback-text ${isCorrectOpt ? 'ok' : 'bad'}`;
    if (isGrammar) {
      if (isCorrectOpt) {
        const gItem = session.current.item;
        feedback.textContent = `${opt.label}：${gItem.meaning || ''} ✓ 正确`;
        speakKana(gItem, null, null, true);
      } else if (opt.item) {
        feedback.textContent = `${opt.label}：${opt.item.meaning || ''}`;
        speakKana(opt.item, null, null, true);
      } else {
        feedback.textContent = `干扰项：${opt.label}`;
        speakKana(opt.label.replace(/〜/g, ''), null, null, true);
      }
      return;
    }
    if (isPhrase) {
      feedback.textContent = `试听：${opt.text} = ${opt.romaji}（${opt.meaning}）${isCorrectOpt ? ' ✓ 正确' : ''}`;
    } else {
      const ch = opt[session.current.answerScript] || opt.hira;
      feedback.textContent = `试听：${ch}（${opt.hira}/${opt.kata}）= ${opt.romaji.split(' ')[0]}${isCorrectOpt ? ' ✓ 正确' : ''}`;
    }

    speakKana(opt, null, null, true);
  }

  function getPrevList(source = 'recent') {
    if (source === 'session') return session ? session.history : [];
    return recentHistory;
  }

  function getMaxPrevIndex(source = 'recent', list = null) {
    const arr = list || getPrevList(source);
    if (!arr || arr.length === 0) return -1;
    if (source === 'recent' && session && !session.finished && session.locked && session.history.length > 0) {
      return arr.length - 2;
    }
    return arr.length - 1;
  }

  function resolveHistoryItem(entry) {
    if (!entry) return null;
    if (entry.item) return entry.item;
    if (entry.kind === 'grammar') return grammarById[entry.id] || null;
    if (entry.kind === 'phrase') return resolvePhraseById(entry.id);
    return byId[entry.id] || null;
  }

  function updatePrevButton() {
    const btn = $('#btn-prev-question');
    if (!btn) return;
    btn.disabled = getMaxPrevIndex('recent') < 0;
  }

  function openPrevModal(source = 'recent') {
    const list = getPrevList(source);
    const maxIdx = getMaxPrevIndex(source, list);
    if (maxIdx < 0) return;

    const isQuizActive = source === 'recent' && session && !session.finished;
    const now = performance.now();
    let hadNextTimeout = false;
    let pausedTimedMs = null;
    let pausedElapsedMs = null;

    if (isQuizActive) {
      if (session.nextTimeout) {
        clearTimeout(session.nextTimeout);
        session.nextTimeout = null;
        hadNextTimeout = true;
      }
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      pausedTimedMs = session.isTimed && !session.awaitingManualNext
        ? Math.max(0, session.endTime - now)
        : null;
      pausedElapsedMs = !session.locked
        ? (session.awaitingAudioStart ? 0 : Math.max(0, now - session.questionStartMs))
        : null;
    }

    prevModalState = {
      source,
      index: maxIdx,
      pausedTimedMs,
      pausedElapsedMs,
      hadNextTimeout,
    };

    renderPrevModal();
    $('#prev-modal').hidden = false;
  }

  function closePrevModal(skipResume = false) {
    if (!prevModalState) {
      $('#prev-modal').hidden = true;
      return;
    }
    const state = prevModalState;
    prevModalState = null;
    $('#prev-modal').hidden = true;

    if (skipResume || state.source !== 'recent' || !session || session.finished) return;

    const now = performance.now();
    if (state.pausedTimedMs !== null && session.isTimed && !session.awaitingManualNext) {
      session.endTime = now + state.pausedTimedMs;
    }
    if (state.pausedElapsedMs !== null && !session.locked) {
      session.awaitingAudioStart = false;
      session.questionStartMs = now - state.pausedElapsedMs;
    }
    if (state.hadNextTimeout && session.locked && !session.awaitingManualNext) {
      advanceAfterAnswer();
    }
  }

  function renderPrevModal() {
    if (!prevModalState) return;
    const list = getPrevList(prevModalState.source);
    const maxIdx = getMaxPrevIndex(prevModalState.source, list);
    if (maxIdx < 0) {
      closePrevModal();
      return;
    }
    const idx = Math.max(0, Math.min(prevModalState.index, maxIdx));
    prevModalState.index = idx;
    const h = list[idx];
    if (!h) {
      closePrevModal();
      return;
    }

    const kind = h.kind || (session && session.kind) || 'kana';
    const isPhrase = kind === 'phrase';
    const isGrammar = kind === 'grammar';
    const lookup = isGrammar
      ? (id) => grammarById[id]
      : isPhrase
        ? resolvePhraseById
        : (id) => byId[id];
    const item = h.item || lookup(h.id);
    if (!item) return;

    const chosen = h.chosen || lookup(h.chosenId);
    const totalPrev = maxIdx + 1;

    $('#prev-modal-title').textContent = prevModalState.source === 'session'
      ? (idx === maxIdx ? '本轮最后一题' : '本轮回看')
      : (idx === maxIdx ? '上一个' : '历史回看');
    $('#prev-pos-badge').textContent = `${idx + 1} / ${totalPrev}`;

    const kanaPair = $('#prev-kana-pair');
    const phraseText = $('#prev-phrase-text');
    const catTag = $('#prev-cat-tag');
    const meaningEl = $('#prev-meaning');
    const noteEl = $('#prev-note');
    const exBox = $('#prev-examples');

    if (isGrammar) {
      kanaPair.hidden = true;
      phraseText.hidden = false;
      phraseText.textContent = item.pattern || '';
      phraseText.classList.add('is-sentence');
      $('#prev-romaji').textContent = item.connection || '';
      catTag.textContent = `${item.level} 文法 · ${item.group || ''}`;
      catTag.hidden = false;
      meaningEl.textContent = item.meaning || '';
      meaningEl.hidden = false;
      if (item.contrast) {
        noteEl.textContent = item.contrast;
        noteEl.hidden = false;
      } else {
        noteEl.hidden = true;
      }
      exBox.className = 'prev-examples';
      exBox.innerHTML = item.exFull
        ? `<button type="button" class="ex-chip ex-chip-stack" data-word="${escHtml(item.exFull)}"><span class="ex-word">${escHtml(item.exFull)}</span>${item.exZh ? `<span class="ex-meta">${escHtml(item.exZh)}</span>` : ''}</button>`
        : '';
    } else if (isPhrase) {
      $('#prev-romaji').textContent = item.romaji || '';
      kanaPair.hidden = true;
      phraseText.hidden = false;
      phraseText.textContent = item.text || '';
      phraseText.classList.toggle('is-sentence', item.cat === 'sent' || (item.text && item.text.length >= 7));

      const modeTag = h.mode === 'p_meaning' ? '看词选义' : h.mode === 'p_listen' ? '听音选词' : h.mode === 'p_cloze' ? '例句填空' : (h.isListen ? '听音' : '');
      const catLabel = (PHRASE_CAT_LABELS[item.cat] || '词句') + (modeTag ? ` · ${modeTag}` : '');
      catTag.textContent = catLabel;
      catTag.hidden = false;

      if (item.meaning) {
        meaningEl.textContent = item.meaning;
        meaningEl.hidden = false;
      } else {
        meaningEl.hidden = true;
      }

      if (item.exJp) {
        noteEl.hidden = true;
        exBox.className = 'prev-examples';
        exBox.innerHTML = `<button type="button" class="ex-chip ex-chip-stack" data-word="${escHtml(item.exJp)}"><span class="ex-word">${escHtml(item.exJp)}</span>${item.exZh ? `<span class="ex-meta">${escHtml(item.exZh)}</span>` : ''}</button>`;
      } else if (item.note) {
        noteEl.textContent = item.note;
        noteEl.hidden = false;
        exBox.className = 'prev-examples';
        exBox.innerHTML = '';
      } else {
        noteEl.hidden = true;
        exBox.className = 'prev-examples';
        exBox.innerHTML = '';
      }
    } else {
      $('#prev-romaji').textContent = item.romaji || '';
      kanaPair.hidden = false;
      phraseText.hidden = true;
      $('#prev-hira').textContent = item.hira;
      $('#prev-kata').textContent = item.kata;

      const groupLabel = { seion: '清音', dakuon: '浊音', yoon: '拗音' }[item.group] || '假名';
      const modeTag = h.mode === 'pair'
        ? (h.promptScript === 'hira' ? '平 → 片' : '片 → 平')
        : (h.isListen ? '听音' : '');
      catTag.textContent = groupLabel + (modeTag ? ` · ${modeTag}` : '');
      catTag.hidden = false;
      meaningEl.hidden = true;

      if (item.note) {
        noteEl.textContent = item.note;
        noteEl.hidden = false;
      } else {
        noteEl.hidden = true;
      }

      const ex = kanaExamples[item.id];
      if (ex) {
        const chips = [];
        if (ex.hira) {
          chips.push(`<button type="button" class="ex-chip" data-word="${escHtml(ex.hira[0])}"><span class="ex-word">${escHtml(ex.hira[0])}</span><span class="ex-meta">${escHtml(ex.hira[2])}</span></button>`);
        }
        if (ex.kata) {
          chips.push(`<button type="button" class="ex-chip" data-word="${escHtml(ex.kata[0])}"><span class="ex-word">${escHtml(ex.kata[0])}</span><span class="ex-meta">${escHtml(ex.kata[2])}</span></button>`);
        }
        exBox.className = 'prev-examples cols-2';
        exBox.innerHTML = chips.join('');
      } else {
        exBox.className = 'prev-examples';
        exBox.innerHTML = '';
      }
    }

    const resBadge = $('#prev-result-badge');
    const resDetail = $('#prev-result-detail');
    if (h.correct) {
      resBadge.textContent = '正确';
      resBadge.className = 'prev-result-badge ok';
      resDetail.textContent = `用时 ${fmtMs(h.ms)}`;
    } else {
      resBadge.textContent = '答错';
      resBadge.className = 'prev-result-badge bad';
      let chosenLabel = '';
      if (chosen) {
        if (isGrammar) {
          chosenLabel = chosen.label || chosen.pattern || '';
        } else if (isPhrase) {
          chosenLabel = chosen.text;
        } else {
          const scriptKey = h.answerScript || h.promptScript || 'hira';
          chosenLabel = `${chosen[scriptKey] || chosen.hira}(${chosen.romaji.split(' ')[0]})`;
        }
      }
      resDetail.textContent = chosenLabel
        ? `你选了 ${chosenLabel} · ${fmtMs(h.ms)}`
        : `用时 ${fmtMs(h.ms)}`;
    }

    $('#btn-prev-older').disabled = idx <= 0;
    $('#btn-prev-newer').textContent = idx < maxIdx ? '较新 →' : '返回当前';
  }

  function finishQuiz() {
    if (!session || session.finished) return;
    if (prevModalState) closePrevModal(true);
    session.finished = true;
    stopTimers();

    const hist = session.history;
    const total = hist.length;

    if (total === 0) {
      switchView('home');
      return;
    }

    playSfx('finish');

    const correctCount = hist.filter((h) => h.correct).length;
    const acc = Math.round((correctCount / total) * 100);
    const totalMs = hist.reduce((sum, h) => sum + h.ms, 0);
    const avgMs = Math.round(totalMs / total);
    const fastMs = Math.min(...hist.map((h) => h.ms));
    const isPhrase = session.kind === 'phrase';
    const isGrammar = session.kind === 'grammar';
    const reflexMs = isGrammar ? 2200 : isPhrase ? 1400 : 650;
    const reflexLabelText = isGrammar ? '速答占比 (<2.2s)' : isPhrase ? '速答占比 (<1.4s)' : '瞬反占比 (<650ms)';
    const reflexCount = hist.filter((h) => h.correct && h.ms < reflexMs).length;
    const reflexPct = Math.round((reflexCount / total) * 100);

    $('#sum-acc').textContent = `${acc}%`;
    $('#sum-count').textContent = total;
    $('#sum-avg-ms').textContent = fmtMs(avgMs);
    $('#sum-fast-ms').textContent = fmtMs(fastMs);
    $('#sum-streak').textContent = session.bestStreak;
    $('#sum-reflex').textContent = `${reflexPct}% (${reflexCount}题)`;
    const reflexLblEl = $('#sum-reflex-lbl');
    if (reflexLblEl) reflexLblEl.textContent = reflexLabelText;

    const modeLabel = {
      visual: '看字选音',
      listen: '听音选字',
      pair: '平片互配',
      p_romaji: '看词选音',
      p_meaning: '看词选义',
      p_listen: '听音选词',
      p_cloze: '例句填空',
      g_cloze: '语境填空',
      g_conn: '接续判断',
      g_meaning: '语义辨析',
    }[session.mode] || '速练';
    const lenLabel = { '30s': '30秒冲刺', '60s': '60秒冲刺', '20q': '20题挑战', endless: '无尽练习' }[settings.length];
    $('#summary-subtitle').textContent = `${modeLabel} · ${lenLabel}`;
    $('#sum-review-title').textContent = isGrammar
      ? '待巩固文法（错题 / 偏慢）'
      : isPhrase
        ? '待巩固词句（错题 / 偏慢）'
        : '待巩固假名（错题 / 偏慢）';

    const [fastGradeMs, steadyGradeMs] = isGrammar ? [2800, 4000] : isPhrase ? [1800, 2600] : [850, 1300];
    let grade = '继续加油，肌肉记忆形成中！';
    if (acc >= 95 && avgMs < fastGradeMs) grade = '神速反应！已达反射级 🔥';
    else if (acc >= 90 && avgMs < steadyGradeMs) grade = '非常熟练，节奏稳健！';
    else if (acc >= 80) grade = '表现不错，再压一压反应时间！';
    else if (acc >= 60) grade = '稳步进步，重点巩固下面的错题';
    $('#sum-grade').textContent = grade;

    const map = {};
    hist.forEach((h) => {
      if (!map[h.id]) {
        map[h.id] = { id: h.id, misses: 0, maxMs: 0, totalMs: 0, count: 0 };
      }
      if (!h.correct) map[h.id].misses += 1;
      map[h.id].maxMs = Math.max(map[h.id].maxMs, h.ms);
      map[h.id].totalMs += h.ms;
      map[h.id].count += 1;
    });

    const slowThreshold = isGrammar ? 4000 : isPhrase ? 2600 : 1500;
    const reviewItems = Object.values(map)
      .filter((r) => r.misses > 0 || r.maxMs >= slowThreshold)
      .sort((a, b) => (b.misses - a.misses) || (b.maxMs - a.maxMs))
      .slice(0, 12);

    session.reviewIds = reviewItems.map((r) => r.id);

    $('#sum-review-count').textContent = `${reviewItems.length} 个`;
    $('#btn-summary-prev').hidden = hist.length === 0;
    const listEl = $('#sum-review-list');
    const retryWeakBtn = $('#btn-retry-weak');

    if (reviewItems.length === 0) {
      const noun = isGrammar ? '文法' : isPhrase ? '词句' : '假名';
      listEl.innerHTML = `<div class="review-empty">✨ 全对且反应飞快，没有需要巩固的${noun}！</div>`;
      retryWeakBtn.hidden = true;
    } else {
      retryWeakBtn.hidden = false;
      const lookup = isGrammar
        ? (id) => grammarById[id]
        : isPhrase
          ? resolvePhraseById
          : (id) => byId[id];
      listEl.innerHTML = reviewItems
        .map((r) => {
          const k = lookup(r.id);
          if (!k) return '';
          const avgK = Math.round(r.totalMs / r.count);
          const badge =
            r.misses > 0
              ? `<span class="review-badge miss">错 ${r.misses} 次</span>`
              : `<span class="review-badge slow">${fmtMs(avgK)}</span>`;
          if (isGrammar) {
            return `
              <div class="review-item">
                <div class="review-meta">
                  <span class="review-romaji" style="font-family:var(--font-jp)">${escHtml(k.pattern)}</span>
                  <span class="review-pair">${escHtml(k.connection)} · ${escHtml(k.meaning)}</span>
                </div>
                ${badge}
                <button type="button" class="review-speak-btn" data-speak="${escHtml(k.id)}" aria-label="朗读例句">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
                </button>
              </div>
            `;
          }
          if (isPhrase) {
            return `
              <div class="review-item">
                <div class="review-meta">
                  <span class="review-romaji" style="font-family:var(--font-jp)">${escHtml(k.text)}</span>
                  <span class="review-pair">${escHtml(k.romaji)} · ${escHtml(k.meaning)}</span>
                </div>
                ${badge}
                <button type="button" class="review-speak-btn" data-speak="${escHtml(k.id)}" aria-label="朗读 ${escHtml(k.text)}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
                </button>
              </div>
            `;
          }
          return `
            <div class="review-item">
              <div class="review-kana">${k.hira} <span style="opacity:.5;font-size:20px">${k.kata}</span></div>
              <div class="review-meta">
                <span class="review-romaji">${k.romaji}</span>
                <span class="review-pair">平均 ${fmtMs(avgK)}</span>
              </div>
              ${badge}
              <button type="button" class="review-speak-btn" data-speak="${k.id}" aria-label="朗读 ${k.hira}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
              </button>
            </div>
          `;
        })
        .join('');

      listEl.querySelectorAll('[data-speak]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ensureAudioCtx();
          const item = isGrammar
            ? grammarById[btn.dataset.speak]
            : isPhrase
              ? resolvePhraseById(btn.dataset.speak)
              : byId[btn.dataset.speak];
          speakKana(item, null, null, true);
        });
      });
    }

    switchView('summary');
  }

  // ===== JLPT & Grammar Lazy Loaders & Browsers =====
  function buildJlptIndexes(lvl, items) {
    const byReading = {};
    const byKanji = {};
    items.forEach((obj) => {
      if (obj.romaji) {
        if (!byReading[obj.romaji]) byReading[obj.romaji] = [];
        byReading[obj.romaji].push(obj);
      }
      extractKanjiChars(obj.text).forEach((k) => {
        if (!byKanji[k]) byKanji[k] = [];
        byKanji[k].push(obj);
      });
    });
    jlptIndexes[lvl] = { byReading, byKanji };
  }

  function normalizeJlpt(lvl, rowsArr) {
    const list = (rowsArr || []).map((r, i) => {
      const id = `j_${lvl}_${i}`;
      const obj = {
        id,
        cat: lvl,
        isJlpt: true,
        text: r[0],
        romaji: r[1] || r[0],
        meaning: r[2] || r[4],
        exJp: r[3],
        exZh: r[4],
        note: `${r[3]} ${r[4]}`,
      };
      jlptById[id] = obj;
      return obj;
    });
    buildJlptIndexes(lvl, list);
    return list;
  }

  async function loadJlptLevel(lvl) {
    if (jlptCache[lvl]) return jlptCache[lvl];
    if (jlptPending[lvl]) return jlptPending[lvl];
    delete jlptFailed[lvl];
    jlptPending[lvl] = (async () => {
      try {
        const res = await fetch(`./jlpt/${lvl.toLowerCase()}.json`);
        if (!res.ok) throw new Error('fetch failed');
        const data = await res.json();
        jlptCache[lvl] = normalizeJlpt(lvl, data);
        return jlptCache[lvl];
      } catch {
        if (jlptMini[lvl]) {
          jlptCache[lvl] = normalizeJlpt(lvl, jlptMini[lvl]);
          return jlptCache[lvl];
        }
        jlptFailed[lvl] = true;
        return [];
      } finally {
        delete jlptPending[lvl];
      }
    })();
    return jlptPending[lvl];
  }

  async function loadGrammarLevel(lvl) {
    if (grammarCache[lvl]) return grammarCache[lvl];
    if (grammarPending[lvl]) return grammarPending[lvl];
    delete grammarFailed[lvl];
    grammarPending[lvl] = (async () => {
      try {
        const res = await fetch(`./jlpt/grammar_${lvl.toLowerCase()}.json`);
        if (!res.ok) throw new Error('fetch failed');
        const data = await res.json();
        const list = (data || []).map((item) => {
          const obj = {
            ...item,
            isGrammar: true,
            text: item.pattern,
            romaji: item.connection,
          };
          grammarById[obj.id] = obj;
          return obj;
        });
        grammarCache[lvl] = list;
        return list;
      } catch {
        grammarFailed[lvl] = true;
        return [];
      } finally {
        delete grammarPending[lvl];
      }
    })();
    return grammarPending[lvl];
  }

  function escHtml(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  async function renderJlptList() {
    const listEl = $('#jlpt-chart-list');
    const moreBtn = $('#btn-jlpt-more');
    const summaryEl = $('#jlpt-mastery-summary');
    const lvl = chartState.jlptLevel;
    if (!jlptCache[lvl]) {
      listEl.innerHTML = `<div class="jlpt-status">正在加载 ${lvl} 例句...</div>`;
      moreBtn.hidden = true;
      await loadJlptLevel(lvl);
    }
    if (chartState.group !== 'jlpt' || chartState.jlptLevel !== lvl) return;
    const all = jlptCache[lvl] || [];

    let practicedCount = 0;
    let masteredCount = 0;
    let weakCount = 0;
    all.forEach((x) => {
      const m = getMasteryLevel(x.id);
      if (m !== 'none') practicedCount += 1;
      if (m === 'good') masteredCount += 1;
      if (m === 'weak') weakCount += 1;
    });
    if (summaryEl) {
      summaryEl.textContent = `${lvl}：共 ${all.length} · 已练 ${practicedCount} · 熟练 ${masteredCount}${weakCount ? ` · 薄弱 ${weakCount}` : ''}`;
    }

    const q = chartState.jlptQuery;
    const f = chartState.jlptFilter || 'all';
    const filtered = all.filter((x) => {
      if (f === 'unseen' && getMasteryLevel(x.id) !== 'none') return false;
      if (f === 'weak' && getMasteryLevel(x.id) !== 'weak') return false;
      if (f === 'good' && getMasteryLevel(x.id) !== 'good') return false;
      if (!q) return true;
      return (
        x.text.toLowerCase().includes(q) ||
        x.romaji.toLowerCase().includes(q) ||
        x.meaning.toLowerCase().includes(q) ||
        x.exJp.toLowerCase().includes(q) ||
        x.exZh.toLowerCase().includes(q)
      );
    });

    if (!filtered.length) {
      listEl.innerHTML = `<div class="jlpt-status">${q ? `没有匹配「${escHtml(q)}」的词条` : '当前筛选下暂无词条'}</div>`;
      moreBtn.hidden = true;
      return;
    }
    const slice = filtered.slice(0, chartState.jlptLimit);
    chartState.navKind = 'jlpt';
    chartState.visibleIds = slice.map((x) => x.id);
    listEl.innerHTML = slice
      .map((x) => {
        const mLvl = getMasteryLevel(x.id);
        return `
        <div class="jlpt-card lvl-${mLvl} ${chartState.selectedId === x.id ? 'selected' : ''}" data-id="${escHtml(x.id)}">
          <div class="jlpt-card-head" data-speak="${escHtml(x.romaji)}">
            <div class="jlpt-word-wrap">
              <span class="jlpt-word">${escHtml(x.text)}</span>
              ${x.romaji !== x.text ? `<span class="jlpt-kana">${escHtml(x.romaji)}</span>` : ''}
            </div>
            <span class="jlpt-gloss">${escHtml(x.meaning)}</span>
          </div>
          <div class="jlpt-ex" data-speak="${escHtml(x.exJp)}">
            <span class="jlpt-ex-jp">${escHtml(x.exJp)}</span>
            <span class="jlpt-ex-zh">${escHtml(x.exZh)}</span>
          </div>
        </div>`;
      })
      .join('');
    const remain = filtered.length - slice.length;
    if (remain > 0) {
      moreBtn.hidden = false;
      moreBtn.textContent = `加载更多（剩余 ${remain} 条）`;
    } else {
      moreBtn.hidden = true;
    }
  }

  async function renderGrammarList() {
    const listEl = $('#grammar-chart-list');
    const moreBtn = $('#btn-jlpt-more');
    const lvl = chartState.grammarLevel;
    if (!grammarCache[lvl]) {
      listEl.innerHTML = `<div class="jlpt-status">正在加载 ${lvl} 文法...</div>`;
      moreBtn.hidden = true;
      await loadGrammarLevel(lvl);
    }
    if (chartState.group !== 'grammar' || chartState.grammarLevel !== lvl) return;
    const all = grammarCache[lvl] || [];
    const q = chartState.grammarQuery;
    const filtered = q
      ? all.filter((x) =>
          x.pattern.toLowerCase().includes(q) ||
          x.meaning.toLowerCase().includes(q) ||
          x.connection.toLowerCase().includes(q) ||
          (x.contrast || '').toLowerCase().includes(q) ||
          (x.exFull || '').toLowerCase().includes(q) ||
          (x.exZh || '').toLowerCase().includes(q)
        )
      : all;
    if (!filtered.length) {
      listEl.innerHTML = `<div class="jlpt-status">没有匹配「${escHtml(q)}」的文法</div>`;
      moreBtn.hidden = true;
      return;
    }
    const slice = filtered.slice(0, chartState.grammarLimit);
    chartState.navKind = 'grammar';
    chartState.visibleIds = slice.map((x) => x.id);
    listEl.innerHTML = slice
      .map((x) => {
        const mLvl = getMasteryLevel(x.id);
        return `
        <div class="jlpt-card lvl-${mLvl} ${chartState.selectedId === x.id ? 'selected' : ''}" data-id="${escHtml(x.id)}">
          <div class="jlpt-card-head" data-speak="${escHtml(x.exFull || x.pattern)}">
            <div class="jlpt-word-wrap">
              <span class="jlpt-word">${escHtml(x.pattern)}</span>
              <span class="grammar-conn-badge">${escHtml(x.group)}</span>
            </div>
            <span class="jlpt-gloss">${escHtml(x.meaning)}</span>
          </div>
          <div class="grammar-contrast-line">接续：${escHtml(x.connection)}${x.contrast ? ` · ${escHtml(x.contrast)}` : ''}</div>
          <div class="jlpt-ex" data-speak="${escHtml(x.exFull)}">
            <span class="jlpt-ex-jp">${escHtml(x.exFull)}</span>
            <span class="jlpt-ex-zh">${escHtml(x.exZh)}</span>
          </div>
        </div>`;
      })
      .join('');
    const remain = filtered.length - slice.length;
    if (remain > 0) {
      moreBtn.hidden = false;
      moreBtn.textContent = `加载更多（剩余 ${remain} 条）`;
    } else {
      moreBtn.hidden = true;
    }
  }

  // ===== Chart View Rendering =====
  function renderChart() {
    const grid = $('#kana-chart-grid');
    const phraseList = $('#phrase-chart-list');
    const jlptList = $('#jlpt-chart-list');
    const grammarList = $('#grammar-chart-list');
    const isPhraseTab = chartState.group === 'phrase';
    const isJlptTab = chartState.group === 'jlpt';
    const isGrammarTab = chartState.group === 'grammar';

    $('#chart-script-seg').hidden = isPhraseTab || isJlptTab || isGrammarTab;
    $('#phrase-cat-seg').hidden = !isPhraseTab;
    $('#jlpt-lvl-seg').hidden = !isJlptTab;
    $('#grammar-lvl-seg').hidden = !isGrammarTab;
    $('#chart-mastery-bar').hidden = isJlptTab;
    $('#jlpt-toolbar').hidden = !isJlptTab;
    $('#jlpt-mastery-strip').hidden = !isJlptTab;
    $('#grammar-toolbar').hidden = !isGrammarTab;
    grid.hidden = isPhraseTab || isJlptTab || isGrammarTab;
    phraseList.hidden = !isPhraseTab;
    jlptList.hidden = !isJlptTab;
    grammarList.hidden = !isGrammarTab;
    if (!isJlptTab && !isGrammarTab) $('#btn-jlpt-more').hidden = true;

    if (isJlptTab) {
      renderJlptList();
      return;
    }

    if (isGrammarTab) {
      renderGrammarList();
      return;
    }

    if (isPhraseTab) {
      const filtered = chartState.phraseCat === 'all'
        ? phrases
        : phrases.filter((p) => p.cat === chartState.phraseCat);
      chartState.navKind = 'phrase';
      chartState.visibleIds = filtered.map((p) => p.id);
      phraseList.innerHTML = filtered
        .map((p) => {
          const lvl = getMasteryLevel(p.id);
          const s = kanaStats[p.id];
          const avgText = s && s.attempts > 0 ? fmtMs(Math.round(s.totalMs / s.attempts)) : '';
          const isSelected = chartState.selectedId === p.id;
          return `
            <button type="button" class="phrase-row-card lvl-${lvl} ${isSelected ? 'selected' : ''}" data-id="${p.id}">
              <div class="phrase-row-main">
                <div class="phrase-row-top">
                  <span class="phrase-row-jp">${p.text}</span>
                  <span class="phrase-row-romaji">${p.romaji}</span>
                </div>
                <div class="phrase-row-sub">
                  <span>${p.meaning}</span>
                  ${p.note ? `<span class="phrase-row-note">${p.note}</span>` : ''}
                </div>
              </div>
              <div class="phrase-row-right">
                <span class="phrase-row-cat">${PHRASE_CAT_LABELS[p.cat] || ''}</span>
                ${avgText ? `<span class="cell-ms">${avgText}</span>` : ''}
              </div>
            </button>
          `;
        })
        .join('');
      return;
    }

    const groupRows = rows.filter((r) => r.group === chartState.group);
    chartState.navKind = 'kana';
    chartState.visibleIds = groupRows.flatMap((r) => r.slots.filter(Boolean));

    grid.innerHTML = groupRows
      .map((r) => {
        const colsClass = r.slots.length === 3 ? 'cols-3' : 'cols-5';
        const cells = r.slots
          .map((id) => {
            if (!id) return `<div class="chart-cell-empty"></div>`;
            const item = byId[id];
            const lvl = getMasteryLevel(id);
            const s = kanaStats[id];
            const avgText = s && s.attempts > 0 ? fmtMs(Math.round(s.totalMs / s.attempts)) : '';
            const isSelected = chartState.selectedId === id;

            let kanaHtml = '';
            const yoonCls = item.group === 'yoon' ? 'yoon-txt' : '';
            if (chartState.script === 'hira') {
              kanaHtml = `<span class="cell-kana ${yoonCls}">${item.hira}</span>`;
            } else if (chartState.script === 'kata') {
              kanaHtml = `<span class="cell-kana ${yoonCls}">${item.kata}</span>`;
            } else {
              kanaHtml = `<span class="cell-kana both"><span>${item.hira}</span><span class="sub-kata">${item.kata}</span></span>`;
            }

            return `
              <button type="button" class="chart-cell lvl-${lvl} ${isSelected ? 'selected' : ''}" data-id="${id}">
                ${kanaHtml}
                <span class="cell-romaji">${item.romaji.split(' ')[0]}</span>
                ${avgText ? `<span class="cell-ms">${avgText}</span>` : ''}
              </button>
            `;
          })
          .join('');
        return `<div class="chart-row ${colsClass}">${cells}</div>`;
      })
      .join('');
  }

  function getChartItemById(id, kind = chartState.navKind) {
    if (!id) return null;
    if (kind === 'phrase') return phraseById[id] || null;
    if (kind === 'jlpt') return jlptById[id] || null;
    if (kind === 'grammar') return grammarById[id] || null;
    return byId[id] || null;
  }

  function updateChartSelection() {
    $$('#kana-chart-grid .chart-cell').forEach((cell) => {
      cell.classList.toggle('selected', cell.dataset.id === chartState.selectedId);
    });
    $$('#phrase-chart-list .phrase-row-card').forEach((card) => {
      card.classList.toggle('selected', card.dataset.id === chartState.selectedId);
    });
    $$('#jlpt-chart-list .jlpt-card').forEach((card) => {
      card.classList.toggle('selected', card.dataset.id === chartState.selectedId);
    });
    $$('#grammar-chart-list .jlpt-card').forEach((card) => {
      card.classList.toggle('selected', card.dataset.id === chartState.selectedId);
    });
  }

  function stepChartDetail(delta) {
    const ids = chartState.visibleIds || [];
    if (!ids.length) return;
    const curIdx = ids.indexOf(chartState.selectedId);
    const nextIdx = curIdx === -1 ? 0 : curIdx + delta;
    if (nextIdx < 0 || nextIdx >= ids.length) return;
    const nextId = ids[nextIdx];
    const item = getChartItemById(nextId, chartState.navKind);
    if (!item) return;
    chartState.selectedId = nextId;
    ensureAudioCtx();
    speakKana(item, null, null, true);
    updateChartSelection();
    renderChartDetail(item, chartState.navKind);
    const safeId = (window.CSS && typeof window.CSS.escape === 'function')
      ? window.CSS.escape(nextId)
      : String(nextId).replace(/"/g, '\\"');
    const selector = chartState.navKind === 'kana'
      ? `#kana-chart-grid .chart-cell[data-id="${safeId}"]`
      : chartState.navKind === 'phrase'
        ? `#phrase-chart-list .phrase-row-card[data-id="${safeId}"]`
        : chartState.navKind === 'grammar'
          ? `#grammar-chart-list .jlpt-card[data-id="${safeId}"]`
          : `#jlpt-chart-list .jlpt-card[data-id="${safeId}"]`;
    const el = $(selector);
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function renderChartDetail(item, kind = chartState.navKind) {
    if (!item) return;
    const bar = $('#chart-detail-bar');
    bar.hidden = false;

    const kanaPair = $('#detail-kana-pair');
    const phraseHead = $('#detail-phrase-head');
    const meaningEl = $('#detail-meaning');
    const exBox = $('#detail-examples');
    const s = kanaStats[item.id];

    if (kind === 'grammar') {
      kanaPair.hidden = true;
      phraseHead.hidden = false;
      phraseHead.textContent = item.pattern || '';
      $('#detail-romaji').textContent = item.connection || '';
      $('#detail-note').textContent = `${item.level} · ${item.group || ''}`;
      meaningEl.textContent = item.meaning || '';
      meaningEl.hidden = false;
      if (!s || s.attempts === 0) {
        $('#detail-stats').textContent = item.contrast || '点击例句或发音按钮朗读';
      } else {
        const acc = Math.round((s.correct / s.attempts) * 100);
        const avg = Math.round(s.totalMs / s.attempts);
        $('#detail-stats').textContent = `已练 ${s.attempts} 次 · 准确率 ${acc}% · 平均 ${fmtMs(avg)}`;
      }
      exBox.innerHTML = item.exFull
        ? `<button type="button" class="ex-chip" style="grid-column:span 2" data-word="${escHtml(item.exFull)}"><span class="ex-word">${escHtml(item.exFull)}</span>${item.exZh ? `<span class="ex-meta">${escHtml(item.exZh)}</span>` : ''}</button>`
        : '';
    } else if (kind === 'phrase' || kind === 'jlpt') {
      kanaPair.hidden = true;
      phraseHead.hidden = false;
      phraseHead.textContent = item.text || '';
      $('#detail-romaji').textContent = item.romaji || '';
      $('#detail-note').textContent = kind === 'phrase' ? (item.note || '') : (item.cat || '');
      if (item.meaning) {
        meaningEl.textContent = item.meaning;
        meaningEl.hidden = false;
      } else {
        meaningEl.hidden = true;
      }
      if (!s || s.attempts === 0) {
        $('#detail-stats').textContent = kind === 'jlpt' ? '点击例句或发音按钮朗读' : '尚未练习 · 点击发音按钮朗读';
      } else {
        const acc = Math.round((s.correct / s.attempts) * 100);
        const avg = Math.round(s.totalMs / s.attempts);
        $('#detail-stats').textContent = `已练 ${s.attempts} 次 · 准确率 ${acc}% · 平均 ${fmtMs(avg)}`;
      }
      if (item.exJp) {
        exBox.innerHTML = `<button type="button" class="ex-chip" style="grid-column:span 2" data-word="${escHtml(item.exJp)}"><span class="ex-word">${escHtml(item.exJp)}</span>${item.exZh ? `<span class="ex-meta">${escHtml(item.exZh)}</span>` : ''}</button>`;
      } else {
        exBox.innerHTML = '';
      }
    } else {
      kanaPair.hidden = false;
      phraseHead.hidden = true;
      meaningEl.hidden = true;
      $('#detail-hira').textContent = item.hira;
      $('#detail-kata').textContent = item.kata;
      $('#detail-romaji').textContent = item.romaji;
      $('#detail-note').textContent = item.note || '';

      if (!s || s.attempts === 0) {
        $('#detail-stats').textContent = '尚未练习 · 点击右侧按钮或下方例词朗读';
      } else {
        const acc = Math.round((s.correct / s.attempts) * 100);
        const avg = Math.round(s.totalMs / s.attempts);
        $('#detail-stats').textContent = `已练 ${s.attempts} 次 · 准确率 ${acc}% · 平均 ${fmtMs(avg)}`;
      }

      const ex = kanaExamples[item.id];
      if (ex) {
        const chips = [];
        if (ex.hira) {
          chips.push(`<button type="button" class="ex-chip" data-word="${escHtml(ex.hira[0])}"><span class="ex-word">${escHtml(ex.hira[0])}</span><span class="ex-meta">${escHtml(ex.hira[2])}</span></button>`);
        }
        if (ex.kata) {
          chips.push(`<button type="button" class="ex-chip" data-word="${escHtml(ex.kata[0])}"><span class="ex-word">${escHtml(ex.kata[0])}</span><span class="ex-meta">${escHtml(ex.kata[2])}</span></button>`);
        }
        exBox.innerHTML = chips.join('');
      } else {
        exBox.innerHTML = '';
      }
    }

    const ids = chartState.visibleIds || [];
    const idx = ids.indexOf(item.id);
    $('#btn-detail-prev').disabled = idx <= 0;
    $('#btn-detail-next').disabled = idx === -1 || idx >= ids.length - 1;
    $('#detail-nav-pos').textContent = idx >= 0 ? `${idx + 1} / ${ids.length}` : '';
  }

  // ===== Utilities =====
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function fmtMs(ms) {
    return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
  }

  function pulseAudioRing(active) {
    const ring = $('#audio-ring');
    if (ring) ring.classList.toggle('speaking', !!active);
  }

  function retriggerAnimation(el, cls = null) {
    if (cls) {
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
    } else {
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    }
  }
})();
