(function () {
  'use strict';

  const { entries, byId, rows, confusableMap, confusablePresetIds, kanaExamples, phrases, phraseById } = window.KANA_DATA;

  const PHRASE_CAT_LABELS = {
    hira: '平假名词',
    kata: '外来语',
    rule: '长音/促音/助词',
    sent: '实用短句',
    N5: 'N5',
    N4: 'N4',
    N3: 'N3',
    N2: 'N2',
    N1: 'N1',
  };
  const jlptCache = {};
  const jlptMini = window.JLPT_MINI || {};
  const jlptById = {};
  const JLPT_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];

  const STORAGE_KEYS = {
    settings: 'kana_trainer_settings_v1',
    stats: 'kana_trainer_stats_v1',
    daily: 'kana_trainer_daily_v1',
    theme: 'kana_trainer_theme_v1',
    recent: 'kana_trainer_recent_v1',
  };

  // ===== Default Settings =====
  const DEFAULT_SETTINGS = {
    kind: 'kana',         // 'kana' | 'phrase'
    script: 'mixed',      // 'hira' | 'kata' | 'mixed'
    mode: 'visual',       // 'visual' | 'listen' | 'pair'
    phraseMode: 'p_romaji', // 'p_romaji' | 'p_meaning' | 'p_listen'
    scopes: ['seion'],    // array of 'seion' | 'dakuon' | 'yoon'
    preset: null,         // null | 'confusable' | 'weak'
    phraseCats: ['hira', 'kata'], // array of 'hira' | 'kata' | 'rule' | 'sent'
    phrasePreset: null,   // null | 'weak'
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
  // Stealth mode stays quiet via autospeak=false & sfx=false; manual tap-to-speak always works
  let muted = false;
  let bossActive = false;
  let bossPausedRemainingMs = 0;

  let chartState = {
    script: 'hira',
    group: 'seion',
    phraseCat: 'all',
    jlptLevel: 'N5',
    jlptQuery: '',
    jlptLimit: 40,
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
  bindEvents();
  renderHome();
  renderChart();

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
    bossActive = next;
    const overlay = $('#boss-overlay');
    overlay.hidden = !next;
    if (next) {
      const now = new Date();
      $('#boss-date').textContent = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (session && !session.finished && session.isTimed && !session.awaitingManualNext && !prevModalState) {
        bossPausedRemainingMs = Math.max(0, session.endTime - performance.now());
      }
    } else if (session && !session.finished && session.isTimed && !session.awaitingManualNext && !prevModalState && bossPausedRemainingMs > 0) {
      session.endTime = performance.now() + bossPausedRemainingMs;
      bossPausedRemainingMs = 0;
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

  function speakKana(item, onPulse, onStart, force = false) {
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

      const rawText = typeof item === 'string' ? item : (item.text || item.hira);
      const text = rawText.replace(/\s+/g, '');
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

      utter.onstart = () => {
        notifyStart();
        if (onPulse) onPulse(true);
      };

      if (onPulse) {
        onPulse(true);
        utter.onend = () => {
          activeUtterance = null;
          onPulse(false);
        };
        utter.onerror = () => {
          activeUtterance = null;
          notifyStart();
          onPulse(false);
        };
        setTimeout(() => onPulse(false), 1400);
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

  // ===== Mastery Helpers =====
  function getMasteryLevel(id) {
    const s = kanaStats[id];
    if (!s || s.attempts === 0) return 'none';
    const acc = s.correct / s.attempts;
    const avgMs = s.totalMs / s.attempts;
    if (acc < 0.72 || (s.attempts >= 2 && avgMs > 2200)) return 'weak';
    if (acc >= 0.88 && avgMs <= 1250 && s.attempts >= 3) return 'good';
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
    return phrases
      .filter((p) => {
        const s = kanaStats[p.id];
        if (!s || s.attempts === 0) return false;
        const acc = s.correct / s.attempts;
        const avgMs = s.totalMs / s.attempts;
        return acc < 0.8 || avgMs > 2800 || s.lastWrong;
      })
      .map((p) => p.id);
  }

  function getActivePhrasePool() {
    if (settings.phrasePreset === 'weak') {
      return getWeakPhraseIds().map((id) => phraseById[id] || jlptById[id]).filter(Boolean);
    }
    const base = phrases.filter((p) => settings.phraseCats.includes(p.cat));
    const jlpt = JLPT_LEVELS.filter((l) => settings.phraseCats.includes(l)).flatMap((l) => jlptCache[l] || []);
    return [...base, ...jlpt];
  }

  function getActivePool() {
    if (settings.kind === 'phrase') {
      return getActivePhrasePool();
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
    return settings.kind === 'phrase' ? settings.phraseMode === 'p_listen' : settings.mode === 'listen';
  }

  // ===== Home View Rendering =====
  function renderHome() {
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

    const isPhrase = settings.kind === 'phrase';

    // Kind toggle visibility
    $$('[data-setting="kind"] .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.value === settings.kind);
    });
    $('#block-kana-script').hidden = isPhrase;
    $('#block-kana-mode').hidden = isPhrase;
    $('#card-kana-scope').hidden = isPhrase;
    $('#block-phrase-mode').hidden = !isPhrase;
    $('#card-phrase-scope').hidden = !isPhrase;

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

    const weakIds = getWeakKanaIds();
    $('#weak-count-label').textContent = weakIds.length;
    const weakPhraseIds = getWeakPhraseIds();
    $('#weak-phrase-count-label').textContent = weakPhraseIds.length;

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
      if (!settings.phrasePreset) {
        const missing = JLPT_LEVELS.filter((l) => settings.phraseCats.includes(l) && !jlptCache[l]);
        if (missing.length) {
          Promise.all(missing.map((l) => loadJlptLevel(l))).then(() => renderHome());
        }
      }
      const pBadge = $('#phrase-pool-badge');
      if (pool.length === 0) {
        const loadingJlpt = !settings.phrasePreset && JLPT_LEVELS.some((l) => settings.phraseCats.includes(l) && !jlptCache[l]);
        pBadge.textContent = loadingJlpt ? '正在加载...' : (settings.phrasePreset === 'weak' ? '暂无薄弱词句' : '请选择范围');
        startBtn.disabled = true;
      } else {
        pBadge.textContent = `${pool.length} 个词句`;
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
    $('#brand-boss-trigger').addEventListener('click', () => toggleBossScreen(true));
    $('#chart-boss-trigger').addEventListener('click', () => toggleBossScreen(true));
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

    $$('[data-setting="length"] .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.length = btn.dataset.value;
        saveSettings();
        renderHome();
      });
    });

    // Phrase Scope chips
    $$('#phrase-scope-chips [data-pcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.pcat;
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
        if (getWeakPhraseIds().length === 0) {
          showToast('还没有薄弱词句记录，先练一轮吧！');
          return;
        }
        settings.phrasePreset = settings.phrasePreset === 'weak' ? null : 'weak';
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
      ensureAudioCtx();
      if (isListenModeActive()) {
        muted = false;
        $('#btn-quiz-sound').classList.remove('muted');
      } else {
        primeSpeech();
      }
      if (settings.kind === 'phrase' && !settings.phrasePreset) {
        const missing = JLPT_LEVELS.filter((l) => settings.phraseCats.includes(l) && !jlptCache[l]);
        if (missing.length) await Promise.all(missing.map((l) => loadJlptLevel(l)));
      }
      startQuiz(getActivePool());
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
        speakKana(session.current.item, pulseAudioRing, null, true);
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
      const lookup = kind === 'phrase' ? (id) => phraseById[id] || jlptById[id] : (id) => byId[id];
      const weakIds = session?.reviewIds || [];
      const pool = weakIds.map(lookup).filter(Boolean);
      if (pool.length > 0) startQuiz(pool, kind);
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

    $('#jlpt-search').addEventListener('input', (e) => {
      chartState.jlptQuery = e.target.value.trim().toLowerCase();
      chartState.jlptLimit = 40;
      renderJlptList();
    });

    $('#btn-jlpt-more').addEventListener('click', () => {
      chartState.jlptLimit += 40;
      renderJlptList();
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

    $('#btn-drill-jlpt').addEventListener('click', async () => {
      ensureAudioCtx();
      const lvl = chartState.jlptLevel;
      const items = await loadJlptLevel(lvl);
      if (!items.length) {
        showToast('暂无本级数据');
        return;
      }
      const pool = shuffle(items).slice(0, 60);
      settings.kind = 'phrase';
      saveSettings();
      primeSpeech();
      startQuiz(pool, 'phrase');
    });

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
        const weak = getWeakPhraseIds().map((id) => phraseById[id]).filter(Boolean);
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
        v: 1,
        exportedAt: new Date().toISOString(),
        stats: kanaStats,
        daily: dailyStats,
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
        // Keep only valid kana or phrase IDs with numeric stats
        const cleaned = {};
        Object.entries(parsed.stats).forEach(([id, s]) => {
          if ((byId[id] || phraseById[id]) && s && typeof s.attempts === 'number' && typeof s.correct === 'number') {
            cleaned[id] = {
              attempts: Math.max(0, Math.round(s.attempts)),
              correct: Math.max(0, Math.round(s.correct)),
              totalMs: Math.max(0, Number(s.totalMs) || 0),
              lastWrong: !!s.lastWrong,
            };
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
        $('#backup-modal').hidden = true;
        renderChart();
        renderHome();
        showToast(`已恢复 ${Object.keys(cleaned).length} 个假名记录`);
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
            if (btn) inspectOptionAudio(idx, btn);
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
          if (session.current) speakKana(session.current.item, pulseAudioRing, null, true);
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
        if (!$('#btn-start').disabled) $('#btn-start').click();
      }
    });
  }

  // ===== Quiz Engine =====
  function startQuiz(pool, kindOverride = null) {
    if (!pool || pool.length === 0) {
      showToast('练习范围为空，请先选择内容');
      return;
    }

    stopTimers();

    const kind = kindOverride || settings.kind;
    const isPhrase = kind === 'phrase';
    const isTimed = settings.length === '30s' || settings.length === '60s';
    const timeLimitSec = settings.length === '30s' ? 30 : settings.length === '60s' ? 60 : 0;
    const totalQuestions = settings.length === '20q' ? 20 : 0;

    session = {
      kind,
      pool: pool.slice(),
      mode: isPhrase ? settings.phraseMode : settings.mode,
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

    // Light weighted random favoring weaker / less practiced kana
    const weights = candidates.map((item) => {
      const s = kanaStats[item.id];
      if (!s || s.attempts === 0) return 1.5;
      const acc = s.correct / s.attempts;
      let w = 1.0;
      if (acc < 0.7) w += 1.6;
      else if (acc < 0.85) w += 0.8;
      if (s.lastWrong) w += 1.2;
      const avgMs = s.totalMs / s.attempts;
      if (avgMs > 1800) w += 0.6;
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
      // Prefer confusables in the active pool first, then same group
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

    // Fill remaining from pool first, then full entries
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

  function generatePhraseDistractors(target, count = 3) {
    const usedIds = new Set([target.id]);
    const usedText = new Set([target.text]);
    const usedMeaning = new Set([target.meaning]);
    const result = [];

    const tryAdd = (cand) => {
      if (!cand || usedIds.has(cand.id)) return false;
      if (usedText.has(cand.text) || usedMeaning.has(cand.meaning)) return false;
      usedIds.add(cand.id);
      usedText.add(cand.text);
      usedMeaning.add(cand.meaning);
      result.push(cand);
      return true;
    };

    const sameCatPool = shuffle(session.pool.filter((p) => p.cat === target.cat));
    const isJlpt = target.isJlpt;
    const sameCatAll = isJlpt ? [] : shuffle(phrases.filter((p) => p.cat === target.cat));
    const byLenAll = isJlpt ? shuffle(session.pool) : shuffle(phrases.filter((p) => Math.abs(p.text.length - target.text.length) <= 2));

    for (const c of [...sameCatPool, ...sameCatAll, ...byLenAll, ...shuffle(phrases)]) {
      if (result.length >= count) break;
      tryAdd(c);
    }
    return result;
  }

  function nextQuestion() {
    if (!session || session.finished) return;

    const isPhrase = session.kind === 'phrase';
    const item = pickNextItem();
    session.lastItemId = item.id;
    const promptScript = isPhrase ? 'phrase' : pickScriptForItem();
    const answerScript = !isPhrase && session.mode === 'pair'
      ? (promptScript === 'hira' ? 'kata' : 'hira')
      : promptScript;

    const distractors = isPhrase
      ? generatePhraseDistractors(item, 3)
      : generateDistractors(item, 3);
    const options = shuffle([item, ...distractors]);
    const correctIndex = options.findIndex((o) => o.id === item.id);
    const isListen = isPhrase ? session.mode === 'p_listen' : session.mode === 'listen';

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
    promptChar.classList.remove('font-mincho', 'weight-reg', 'weight-bold', 'yoon', 'is-word', 'is-sentence');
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
    } else if (isPhrase) {
      visualWrap.hidden = false;
      audioBtn.hidden = true;
      miniSpeak.hidden = false;
      const txt = item.text;
      promptChar.textContent = txt;
      promptChar.classList.add(item.cat === 'sent' || txt.length >= 7 ? 'is-sentence' : 'is-word');
      $('#prompt-tag').textContent = (PHRASE_CAT_LABELS[item.cat] || '词句') + fontBadge;
      feedback.textContent = session.mode === 'p_meaning' ? '选出对应的中文意思' : '选出正确的读音';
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
    options.forEach((opt, idx) => {
      const btn = btns[idx];
      btn.disabled = false;
      btn.className = 'choice-btn';

      if (isPhrase) {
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
    const histEntry = {
      id: item.id,
      kind: session.kind,
      mode: session.mode,
      item,
      promptScript,
      answerScript: session.current.answerScript,
      correct: isCorrect,
      ms: elapsedMs,
      chosenId: options[choiceIndex].id,
      chosen: options[choiceIndex],
      isListen: !!session.current.isListen,
    };
    session.history.push(histEntry);
    recentHistory.push(histEntry);
    if (recentHistory.length > 60) {
      recentHistory = recentHistory.slice(recentHistory.length - 60);
    }
    saveJSON(STORAGE_KEYS.recent, recentHistory);
    updatePrevButton();

    // Update persistent stats
    const prev = kanaStats[item.id] || { attempts: 0, correct: 0, totalMs: 0, lastWrong: false };
    prev.attempts += 1;
    if (isCorrect) {
      prev.correct += 1;
      prev.lastWrong = false;
    } else {
      prev.lastWrong = true;
    }
    prev.totalMs += Math.min(elapsedMs, 8000);
    kanaStats[item.id] = prev;
    saveJSON(STORAGE_KEYS.stats, kanaStats);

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
    const isListen = !!session.current.isListen;

    if (isPhrase) {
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
    if (!isPhrase && kanaExamples[item.id]) {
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
      pChar.classList.remove('yoon', 'is-word', 'is-sentence');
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
      // Show speaker button on revealed card so user can replay target sound too
      $('#btn-prompt-speak').hidden = false;
      feedback.textContent += ' · 点各选项对比听音';
      return;
    }

    const delayMs = isCorrect
      ? (settings.rapid ? 150 : (isPhrase ? 520 : 340))
      : (settings.rapid ? 900 : (isPhrase ? 1280 : 1080));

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
    const isCorrectOpt = idx === session.current.correctIndex;
    feedback.className = `feedback-text ${isCorrectOpt ? 'ok' : 'bad'}`;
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
    // In active quiz while the current answered question is still visible on screen, exclude it so "上一个" points to the prior item
    if (source === 'recent' && session && !session.finished && session.locked && session.history.length > 0) {
      return arr.length - 2;
    }
    return arr.length - 1;
  }

  function resolveHistoryItem(entry) {
    if (!entry) return null;
    if (entry.item) return entry.item;
    const isPhrase = entry.kind === 'phrase';
    return isPhrase ? (phraseById[entry.id] || jlptById[entry.id] || null) : (byId[entry.id] || null);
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

    const isPhrase = (h.kind || (session && session.kind) || 'kana') === 'phrase';
    const lookup = isPhrase ? (id) => phraseById[id] || jlptById[id] : (id) => byId[id];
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

    $('#prev-romaji').textContent = item.romaji || '';

    if (isPhrase) {
      kanaPair.hidden = true;
      phraseText.hidden = false;
      phraseText.textContent = item.text || '';
      phraseText.classList.toggle('is-sentence', item.cat === 'sent' || (item.text && item.text.length >= 7));

      const modeTag = h.mode === 'p_meaning' ? '看词选义' : h.mode === 'p_listen' ? '听音选词' : (h.isListen ? '听音' : '');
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
        if (isPhrase) {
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
    const reflexCount = hist.filter((h) => h.correct && h.ms < 650).length;
    const reflexPct = Math.round((reflexCount / total) * 100);

    $('#sum-acc').textContent = `${acc}%`;
    $('#sum-count').textContent = total;
    $('#sum-avg-ms').textContent = fmtMs(avgMs);
    $('#sum-fast-ms').textContent = fmtMs(fastMs);
    $('#sum-streak').textContent = session.bestStreak;
    $('#sum-reflex').textContent = `${reflexPct}% (${reflexCount}题)`;

    const isPhrase = session.kind === 'phrase';
    const modeLabel = {
      visual: '看字选音',
      listen: '听音选字',
      pair: '平片互配',
      p_romaji: '看词选音',
      p_meaning: '看词选义',
      p_listen: '听音选词',
    }[session.mode];
    const lenLabel = { '30s': '30秒冲刺', '60s': '60秒冲刺', '20q': '20题挑战', endless: '无尽练习' }[settings.length];
    $('#summary-subtitle').textContent = `${modeLabel} · ${lenLabel}`;
    $('#sum-review-title').textContent = isPhrase ? '待巩固词句（错题 / 偏慢）' : '待巩固假名（错题 / 偏慢）';

    let grade = '继续加油，肌肉记忆形成中！';
    if (acc >= 95 && avgMs < 850) grade = '神速反应！已达反射级 🔥';
    else if (acc >= 90 && avgMs < 1300) grade = '非常熟练，节奏稳健！';
    else if (acc >= 80) grade = '表现不错，再压一压反应时间！';
    else if (acc >= 60) grade = '稳步进步，重点巩固下面的错题';
    $('#sum-grade').textContent = grade;

    // Build review list (wrong first, then slowest > 1400ms)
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

    const slowThreshold = isPhrase ? 2600 : 1500;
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
      listEl.innerHTML = `<div class="review-empty">✨ 全对且反应飞快，没有需要巩固的${isPhrase ? '词句' : '假名'}！</div>`;
      retryWeakBtn.hidden = true;
    } else {
      retryWeakBtn.hidden = false;
      const lookup = isPhrase ? (id) => phraseById[id] || jlptById[id] : (id) => byId[id];
      listEl.innerHTML = reviewItems
        .map((r) => {
          const k = lookup(r.id);
          if (!k) return '';
          const avgK = Math.round(r.totalMs / r.count);
          const badge =
            r.misses > 0
              ? `<span class="review-badge miss">错 ${r.misses} 次</span>`
              : `<span class="review-badge slow">${fmtMs(avgK)}</span>`;
          if (isPhrase) {
            return `
              <div class="review-item">
                <div class="review-meta">
                  <span class="review-romaji" style="font-family:var(--font-jp)">${k.text}</span>
                  <span class="review-pair">${k.romaji} · ${k.meaning}</span>
                </div>
                ${badge}
                <button type="button" class="review-speak-btn" data-speak="${k.id}" aria-label="朗读 ${k.text}">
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
          const item = isPhrase ? (phraseById[btn.dataset.speak] || jlptById[btn.dataset.speak]) : byId[btn.dataset.speak];
          speakKana(item, null, null, true);
        });
      });
    }

    switchView('summary');
  }

  // ===== JLPT Lazy Loader & Browser =====
  function normalizeJlpt(lvl, rowsArr) {
    return (rowsArr || []).map((r, i) => {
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
  }

  async function loadJlptLevel(lvl) {
    if (jlptCache[lvl]) return jlptCache[lvl];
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
      return [];
    }
  }

  function escHtml(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  async function renderJlptList() {
    const listEl = $('#jlpt-chart-list');
    const moreBtn = $('#btn-jlpt-more');
    const lvl = chartState.jlptLevel;
    if (!jlptCache[lvl]) {
      listEl.innerHTML = `<div class="jlpt-status">正在加载 ${lvl} 例句...</div>`;
      moreBtn.hidden = true;
      await loadJlptLevel(lvl);
    }
    if (chartState.group !== 'jlpt' || chartState.jlptLevel !== lvl) return;
    const all = jlptCache[lvl] || [];
    const q = chartState.jlptQuery;
    const filtered = q
      ? all.filter((x) =>
          x.text.toLowerCase().includes(q) ||
          x.romaji.toLowerCase().includes(q) ||
          x.meaning.toLowerCase().includes(q) ||
          x.exJp.toLowerCase().includes(q) ||
          x.exZh.toLowerCase().includes(q)
        )
      : all;
    if (!filtered.length) {
      listEl.innerHTML = `<div class="jlpt-status">没有匹配「${escHtml(q)}」的词条</div>`;
      moreBtn.hidden = true;
      return;
    }
    const slice = filtered.slice(0, chartState.jlptLimit);
    chartState.navKind = 'jlpt';
    chartState.visibleIds = slice.map((x) => x.id);
    listEl.innerHTML = slice
      .map(
        (x) => `
        <div class="jlpt-card ${chartState.selectedId === x.id ? 'selected' : ''}" data-id="${escHtml(x.id)}">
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
        </div>`
      )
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
    const isPhraseTab = chartState.group === 'phrase';
    const isJlptTab = chartState.group === 'jlpt';

    $('#chart-script-seg').hidden = isPhraseTab || isJlptTab;
    $('#phrase-cat-seg').hidden = !isPhraseTab;
    $('#jlpt-lvl-seg').hidden = !isJlptTab;
    $('#chart-mastery-bar').hidden = isJlptTab;
    $('#jlpt-toolbar').hidden = !isJlptTab;
    grid.hidden = isPhraseTab || isJlptTab;
    phraseList.hidden = !isPhraseTab;
    jlptList.hidden = !isJlptTab;
    if (!isJlptTab) $('#btn-jlpt-more').hidden = true;

    if (isJlptTab) {
      renderJlptList();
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
    const selector = chartState.navKind === 'kana'
      ? `#kana-chart-grid .chart-cell[data-id="${nextId}"]`
      : chartState.navKind === 'phrase'
        ? `#phrase-chart-list .phrase-row-card[data-id="${nextId}"]`
        : `#jlpt-chart-list .jlpt-card[data-id="${nextId}"]`;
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

    if (kind === 'phrase' || kind === 'jlpt') {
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
