/**
 * AKATSUKI — The Shinobi Dashboard
 * Pure Vanilla JavaScript Chrome Extension Controller
 *
 * Works natively in Chrome Extension Manifest V3 (chrome.storage.local,
 * chrome.alarms, chrome.notifications, chrome.runtime messaging) and includes
 * a safe browser preview fallback using localStorage when opened outside Chrome
 * extension runtime (e.g., Google AI Studio live preview).
 */

/* global chrome, AKATSUKI_QUOTES */

(function initAkatsukiDashboard() {
  'use strict';

  const TIMEZONE = 'Asia/Kolkata';
  const WEATHER_REFRESH_MS = 20 * 60 * 1000; // 20 minutes
  const RING_RADIUS = 122;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  const IS_EXTENSION_ENV =
    typeof chrome !== 'undefined' &&
    Boolean(chrome.storage && chrome.storage.local && chrome.runtime && chrome.runtime.id);

  const STORAGE_KEYS = Object.freeze({
    SETTINGS: 'akatsuki_settings',
    BOOKMARKS: 'akatsuki_bookmarks',
    TASKS: 'akatsuki_tasks',
    TIMER_STATE: 'akatsuki_timer_state',
    QUOTE_STATE: 'akatsuki_quote_state',
    WEATHER_CACHE: 'akatsuki_weather_cache',
    WEATHER_COORDS: 'akatsuki_weather_coords',
    RECENT_SEARCHES: 'akatsuki_recent_searches',
    LAYOUT: 'akatsuki_widget_layout',
    GREETING_STATE: 'akatsuki_greeting_state',
    FOCUS_STATS: 'akatsuki_focus_stats'
  });

  const WARM_WISH_GREETINGS = Object.freeze([
    'May today be gentle and bright',
    'A fresh start awaits you',
    'Here’s to a calm, focused session',
    'Welcome back — make this hour yours',
    'Warm wishes for a peaceful start',
    'One steady step at a time',
    'May something good find you today',
    'Breathe easy and begin anew',
    'Wishing you clarity and ease',
    'A quiet mind opens every door',
    'Shine softly and steadily today',
    'Every new tab is a fresh page',
    'May your focus flow effortlessly',
    'Good energy for everything ahead',
    'Take a breath — you’ve got this',
    'Wishing you small wins and quiet joy',
    'Let today unfold smoothly',
    'Begin with calm, finish with pride',
    'May your work feel light today',
    'A bright new moment starts now',
    'Rooting for your best day yet',
    'Stay kind to yourself today',
    'May inspiration meet you halfway',
    'New focus, new momentum',
    'Wishing you warmth and wonder',
    'Clear skies and steady thoughts',
    'You’re right where you need to be',
    'Make space for good things',
    'May today bring calm progress',
    'Fresh start, steady heart',
    'Here’s to learning something new',
    'Step in with grace and grit',
    'May every effort bear fruit',
    'Peaceful focus for this moment',
    'Wishing you a quietly wonderful day',
    'Ready for a fresh beginning'
  ]);

  const DEFAULT_SETTINGS = Object.freeze({
    weatherLocation: 'BHEL, Hyderabad',
    tempUnit: 'C',
    searchEngine: 'google',
    showTimer: false,
    timerSound: true,
    timerNotifications: true,
    clockFormat: '12',
    themeIntensity: 'balanced',
    layoutLocked: false
  });

  const DEFAULT_WEATHER_COORDS = Object.freeze({
    query: 'BHEL, Hyderabad',
    displayName: 'BHEL, Hyderabad',
    latitude: 17.4948,
    longitude: 78.3037
  });

  const BOOKMARK_CATEGORIES = Object.freeze([
    'STUDY',
    'CODING',
    'PRODUCTIVITY',
    'ENTERTAINMENT',
    'SOCIAL'
  ]);

  const DEFAULT_BOOKMARKS = Object.freeze([
    {
      id: 'bm-study-1',
      name: 'Wikipedia',
      url: 'https://www.wikipedia.org',
      category: 'STUDY',
      customIcon: ''
    },
    {
      id: 'bm-study-2',
      name: 'MIT OpenCourseWare',
      url: 'https://ocw.mit.edu',
      category: 'STUDY',
      customIcon: ''
    },
    {
      id: 'bm-coding-1',
      name: 'MDN Web Docs',
      url: 'https://developer.mozilla.org',
      category: 'CODING',
      customIcon: ''
    },
    {
      id: 'bm-coding-2',
      name: 'Stack Overflow',
      url: 'https://stackoverflow.com',
      category: 'CODING',
      customIcon: ''
    },
    {
      id: 'bm-prod-1',
      name: 'Google Calendar',
      url: 'https://calendar.google.com',
      category: 'PRODUCTIVITY',
      customIcon: ''
    },
    {
      id: 'bm-prod-2',
      name: 'Notion',
      url: 'https://www.notion.so',
      category: 'PRODUCTIVITY',
      customIcon: ''
    },
    {
      id: 'bm-ent-1',
      name: 'YouTube',
      url: 'https://www.youtube.com',
      category: 'ENTERTAINMENT',
      customIcon: ''
    },
    {
      id: 'bm-social-1',
      name: 'Reddit',
      url: 'https://www.reddit.com',
      category: 'SOCIAL',
      customIcon: ''
    }
  ]);

  const SEARCH_ENGINES = Object.freeze({
    google: {
      label: 'Google',
      action: 'https://www.google.com/search',
      param: 'q'
    },
    bing: {
      label: 'Bing',
      action: 'https://www.bing.com/search',
      param: 'q'
    },
    duckduckgo: {
      label: 'DuckDuckGo',
      action: 'https://duckduckgo.com/',
      param: 'q'
    },
    youtube: {
      label: 'YouTube',
      action: 'https://www.youtube.com/results',
      param: 'search_query'
    }
  });

  // Application state
  const state = {
    settings: Object.assign({}, DEFAULT_SETTINGS),
    bookmarks: [],
    activeCategory: 'STUDY',
    tasks: [],
    todoFilter: 'all',
    editingTaskId: null,
    recentSearches: [],
    timer: {
      status: 'idle',
      initialDurationMs: 0,
      remainingMs: 0,
      startedAt: null,
      segmentStartedAt: null,
      sessionId: null,
      endTime: null,
      completedAt: null,
      acknowledged: true
    },
    focusStats: {
      dailyMs: {},
      dailySessions: {},
      bestStreak: 0,
      recordedSegments: [],
      recordedSessions: []
    },
    weatherCoords: Object.assign({}, DEFAULT_WEATHER_COORDS),
    hasSavedWeatherCoords: false,
    weatherCache: null,
    completingTimer: false,
    lastHandledCompletionAt: 0,
    lastRenderedSecond: -1,
    cachedSecondParts: null,
    lastRenderedDateKey: '',
    activeTimerTimeout: null,
    weatherInterval: null,
    widgetLayout: null
  };

  // Cached DOM references
  const dom = {};

  // BroadcastChannel for cross-tab sync in preview mode
  const previewChannel =
    !IS_EXTENSION_ENV && typeof BroadcastChannel !== 'undefined'
      ? new BroadcastChannel('akatsuki-dashboard-sync')
      : null;

  /* ========================================================================
     1. STORAGE ADAPTER (chrome.storage.local + localStorage preview fallback)
     ======================================================================== */

  const storage = {
    async get(keys) {
      const keyList = Array.isArray(keys) ? keys : [keys];
      if (IS_EXTENSION_ENV) {
        try {
          return await chrome.storage.local.get(keyList);
        } catch (_err) {
          return {};
        }
      }
      const result = {};
      for (const k of keyList) {
        try {
          const raw = window.localStorage.getItem(k);
          if (raw !== null) {
            result[k] = JSON.parse(raw);
          }
        } catch (_err) {
          // Ignore malformed localStorage entries
        }
      }
      return result;
    },

    async set(obj) {
      if (IS_EXTENSION_ENV) {
        try {
          await chrome.storage.local.set(obj);
        } catch (_err) {
          // Ignore transient storage write failure without crashing UI
        }
        return;
      }
      for (const [k, v] of Object.entries(obj)) {
        try {
          window.localStorage.setItem(k, JSON.stringify(v));
        } catch (_err) {
          // Ignore quota errors in restricted preview
        }
      }
      if (previewChannel) {
        previewChannel.postMessage({ type: 'STORAGE_UPDATED', keys: Object.keys(obj) });
      }
    }
  };

  /* ========================================================================
     2. ASIA/KOLKATA DATE & TIME HELPERS
     ======================================================================== */

  const istPartsFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  const istShortDateFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    day: 'numeric',
    month: 'short'
  });

  const istDayKeyFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  function getIstTimeParts(date) {
    const parts = istPartsFormatter.formatToParts(date);
    const map = {};
    for (const part of parts) {
      map[part.type] = part.value;
    }
    const rawHour = parseInt(map.hour, 10);
    return {
      year: map.year,
      month: map.month,
      day: map.day,
      weekday: map.weekday,
      hour24: rawHour === 24 ? 0 : rawHour,
      minute: parseInt(map.minute, 10),
      second: parseInt(map.second, 10)
    };
  }

  function pad2(n) {
    return String(Math.max(0, Math.floor(n))).padStart(2, '0');
  }

  function formatClockTime(date, clockFormat) {
    const t = getIstTimeParts(date);
    if (clockFormat === '24') {
      return `${pad2(t.hour24)}:${pad2(t.minute)}:${pad2(t.second)}`;
    }
    const period = t.hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = t.hour24 % 12 === 0 ? 12 : t.hour24 % 12;
    return `${pad2(hour12)}:${pad2(t.minute)}:${pad2(t.second)} ${period}`;
  }

  function formatCountdownMs(ms) {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  }

  function formatExpectedEndTime(endEpochMs) {
    const nowDate = new Date();
    const endDate = new Date(endEpochMs);
    const timeStr = formatClockTime(endDate, state.settings.clockFormat);
    const todayKey = istDayKeyFormatter.format(nowDate);
    const endKey = istDayKeyFormatter.format(endDate);
    if (todayKey !== endKey) {
      const datePrefix = istShortDateFormatter.format(endDate);
      return `Ends ${datePrefix}, ${timeStr}`;
    }
    return `Ends at ${timeStr}`;
  }

  function formatIsoLocalTime12h(isoString) {
    if (!isoString || typeof isoString !== 'string') return '--:--';
    const match = isoString.match(/T(\d{2}):(\d{2})/);
    if (!match) return '--:--';
    const h24 = parseInt(match[1], 10);
    const min = match[2];
    const period = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${pad2(h12)}:${min} ${period}`;
  }

  /* ========================================================================
     3. ANALOG CLOCK, DIGITAL CLOCK & DATE ENGINE
     ======================================================================== */

  function buildClockTicks() {
    const svgNS = 'http://www.w3.org/2000/svg';
    const group = dom.clockTicks;
    group.textContent = '';

    // 1. Render all 60 outer radial seconds/minute lines around the watch perimeter (crisp white)
    for (let i = 0; i < 60; i += 1) {
      const deg = i * 6;
      const isHourMark = i % 5 === 0;

      const tick = document.createElementNS(svgNS, 'line');
      tick.setAttribute('x1', '130');
      tick.setAttribute('y1', isHourMark ? '14' : '15');
      tick.setAttribute('x2', '130');
      tick.setAttribute('y2', isHourMark ? '21' : '20');
      tick.setAttribute(
        'stroke',
        isHourMark ? 'rgba(242, 245, 248, 0.78)' : 'rgba(226, 231, 238, 0.44)'
      );
      tick.setAttribute('stroke-width', isHourMark ? '1.35' : '1');
      tick.setAttribute('stroke-linecap', 'round');
      tick.setAttribute('transform', `rotate(${deg} 130 130)`);
      group.appendChild(tick);
    }

    // 2. Render 12 applied hour baton lines (12, 3, 6, 9 in Akatsuki crimson red; others in crisp white)
    for (let h = 0; h < 12; h += 1) {
      const deg = h * 30;
      const isCardinal = h % 3 === 0; // 12, 3, 6, 9

      const baton = document.createElementNS(svgNS, 'rect');
      baton.setAttribute('x', isCardinal ? '127.9' : '128.3');
      baton.setAttribute('y', isCardinal ? '25.5' : '27.5');
      baton.setAttribute('width', isCardinal ? '4.2' : '3.4');
      baton.setAttribute('height', isCardinal ? '18.5' : '16.5');
      baton.setAttribute('rx', '1.05');
      baton.setAttribute('fill', isCardinal ? 'url(#crimsonBaton)' : 'url(#whiteBaton)');
      baton.setAttribute('transform', `rotate(${deg} 130 130)`);
      group.appendChild(baton);
    }

    // Initialize countdown progress ring dasharray
    dom.timerRingProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    dom.timerRingProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
  }

  function tickClocksAndTimer() {
    const now = new Date();
    const nowMs = now.getTime();
    const msPart = nowMs % 1000;
    const currentWholeSecond = Math.floor(nowMs / 1000);

    // Compute Intl Asia/Kolkata parts strictly once per whole second (avoids 60fps GC allocations)
    if (currentWholeSecond !== state.lastRenderedSecond || !state.cachedSecondParts) {
      state.lastRenderedSecond = currentWholeSecond;
      state.cachedSecondParts = getIstTimeParts(now);

      const t = state.cachedSecondParts;
      dom.digitalClock.textContent = formatClockTime(now, state.settings.clockFormat);
      dom.digitalClock.setAttribute('datetime', now.toISOString());

      const dateKey = `${t.day}-${t.month}-${t.year}-${t.weekday}`;
      if (dateKey !== state.lastRenderedDateKey) {
        const hadPreviousDate = Boolean(state.lastRenderedDateKey);
        state.lastRenderedDateKey = dateKey;
        dom.dateDisplay.textContent = `${t.day} ${t.month} ${t.year}, ${t.weekday}`;
        dom.dateDisplay.setAttribute('datetime', istDayKeyFormatter.format(now));

        // If midnight rolled over while open, refresh expected timer end date, daily streak/focus stats, and weather
        if (hadPreviousDate) {
          if (state.timer.status === 'running' && typeof state.timer.endTime === 'number') {
            dom.timerCompletionEta.textContent = formatExpectedEndTime(state.timer.endTime);
          }
          renderFocusStats(nowMs);
          fetchWeather(true);
        }
      }

      // Update live focused time & streak once per second while timer is running
      if (state.timer.status === 'running') {
        renderFocusStats(nowMs);
      }
    }

    const t = state.cachedSecondParts;
    // Smooth continuous analog clock angles based on real local wall time (Asia/Kolkata)
    const exactSeconds = t.second + msPart / 1000;
    const exactMinutes = t.minute + exactSeconds / 60;
    const exactHours = (t.hour24 % 12) + exactMinutes / 60;

    const secondDeg = exactSeconds * 6;
    const minuteDeg = exactMinutes * 6;
    const hourDeg = exactHours * 30;

    dom.handSecond.setAttribute('transform', `rotate(${secondDeg.toFixed(2)} 130 130)`);
    dom.handMinute.setAttribute('transform', `rotate(${minuteDeg.toFixed(2)} 130 130)`);
    dom.handHour.setAttribute('transform', `rotate(${hourDeg.toFixed(2)} 130 130)`);

    // Update integrated countdown progress ring smoothly while timer runs
    updateTimerVisuals(nowMs);

    window.requestAnimationFrame(tickClocksAndTimer);
  }

  /* ========================================================================
     4. INTEGRATED PERSISTENT TIMER + WEB AUDIO CHIME
     ======================================================================== */

  function playAkatsukiChime() {
    if (!state.settings.timerSound) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const now = ctx.currentTime;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.16);

        gain.gain.setValueAtTime(0.0001, now + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.16 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.16 + 0.55);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.16);
        osc.stop(now + idx * 0.16 + 0.6);
      });
    } catch (_err) {
      // Browser autoplay policy may block sound before user gesture
    }
  }

  function showTimerCompletionUI(completedAt) {
    if (completedAt && state.lastHandledCompletionAt === completedAt) {
      return;
    }
    state.lastHandledCompletionAt = completedAt || Date.now();
    dom.timerBannerMessage.textContent = 'Your countdown has ended.';
    dom.timerBanner.hidden = false;
    playAkatsukiChime();

    // Preview fallback desktop notification if permitted
    if (
      !IS_EXTENSION_ENV &&
      state.settings.timerNotifications &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification('AKATSUKI TIMER COMPLETE', {
          body: 'Your countdown has ended.',
          icon: 'assets/icons/icon-128.png'
        });
      } catch (_err) {
        // Fallback banner is already visible
      }
    }
  }

  function clearLocalTimerTimeout() {
    if (state.activeTimerTimeout) {
      window.clearTimeout(state.activeTimerTimeout);
      state.activeTimerTimeout = null;
    }
  }

  function scheduleLocalTimerTimeout(endTime) {
    clearLocalTimerTimeout();
    if (typeof endTime !== 'number' || Number.isNaN(endTime)) return;
    // Cap individual timeout at 1 hour and re-arm so very long timers remain exact
    const remaining = Math.max(0, endTime - Date.now());
    const delay = Math.min(remaining, 3600 * 1000);
    state.activeTimerTimeout = window.setTimeout(() => {
      if (state.timer.status !== 'running' || typeof state.timer.endTime !== 'number') return;
      if (Date.now() >= state.timer.endTime) {
        completeTimerFromClient();
      } else {
        scheduleLocalTimerTimeout(state.timer.endTime);
      }
    }, delay);
  }

  async function syncAlarmWithBackground(type, payload) {
    if (IS_EXTENSION_ENV) {
      try {
        await chrome.runtime.sendMessage(Object.assign({ type }, payload || {}));
      } catch (_err) {
        // Service worker may momentarily restart; storage remains authoritative
      }
    }
  }

  async function completeTimerFromClient() {
    if (state.timer.status !== 'running' || state.completingTimer) return;
    state.completingTimer = true;
    clearLocalTimerTimeout();

    try {
      const runningSnapshot = Object.assign({}, state.timer);
      if (IS_EXTENSION_ENV) {
        await syncAlarmWithBackground('TIMER_FORCE_COMPLETE');
        // Refresh timer & focus stats from storage after background worker handles completion
        const saved = await storage.get([STORAGE_KEYS.TIMER_STATE, STORAGE_KEYS.FOCUS_STATS]);
        if (saved[STORAGE_KEYS.TIMER_STATE]) {
          state.timer = saved[STORAGE_KEYS.TIMER_STATE];
        } else {
          state.timer = Object.assign({}, state.timer, {
            status: 'completed',
            remainingMs: 0,
            segmentStartedAt: null,
            completedAt: Date.now(),
            acknowledged: false
          });
        }
        if (saved[STORAGE_KEYS.FOCUS_STATS]) {
          state.focusStats = normalizeFocusStats(saved[STORAGE_KEYS.FOCUS_STATS]);
        }
        // Safe deduplicated fallback in case service worker was asleep
        await recordFocusSegment(runningSnapshot, state.timer.completedAt || Date.now());
        renderTimerControls();
        renderFocusStats();
        if (state.timer.status === 'completed' && !state.timer.acknowledged) {
          showTimerCompletionUI(state.timer.completedAt);
        }
        return;
      }

      const completedAt = Date.now();
      await recordFocusSegment(runningSnapshot, completedAt);
      state.timer = {
        status: 'completed',
        initialDurationMs: state.timer.initialDurationMs,
        remainingMs: 0,
        startedAt: state.timer.startedAt,
        segmentStartedAt: null,
        sessionId: state.timer.sessionId || null,
        endTime: state.timer.endTime,
        completedAt,
        acknowledged: false
      };
      await storage.set({ [STORAGE_KEYS.TIMER_STATE]: state.timer });
      renderTimerControls();
      renderFocusStats(completedAt);
      showTimerCompletionUI(completedAt);
    } finally {
      state.completingTimer = false;
    }
  }

  function updateTimerVisuals(nowMs) {
    const timer = state.timer;

    if (timer.status === 'running' && typeof timer.endTime === 'number') {
      const remainingMs = Math.max(0, timer.endTime - nowMs);
      const ratio =
        timer.initialDurationMs > 0
          ? Math.min(1, Math.max(0, remainingMs / timer.initialDurationMs))
          : 0;

      const offset = RING_CIRCUMFERENCE * (1 - ratio);
      dom.timerRingProgress.style.strokeDashoffset = offset.toFixed(2);
      dom.timerRingProgress.classList.add('is-active');
      dom.timerRingProgress.classList.remove('is-paused');

      // Secondary visual countdown pointer on outer dial edge
      const pointerAngle = ratio * 360;
      dom.timerNeedleGroup.setAttribute('transform', `rotate(${pointerAngle.toFixed(2)} 130 130)`);
      dom.timerNeedleGroup.setAttribute('opacity', ratio > 0 ? '0.9' : '0');

      const formattedRemaining = formatCountdownMs(remainingMs);
      dom.timerRemaining.textContent = formattedRemaining;
      if (dom.timerToggleLabel) {
        dom.timerToggleLabel.textContent = `Timer · ${formattedRemaining}`;
      }

      if (remainingMs <= 0 && !state.completingTimer) {
        completeTimerFromClient();
      }
    } else if (timer.status === 'paused') {
      const ratio =
        timer.initialDurationMs > 0
          ? Math.min(1, Math.max(0, timer.remainingMs / timer.initialDurationMs))
          : 0;
      const offset = RING_CIRCUMFERENCE * (1 - ratio);
      dom.timerRingProgress.style.strokeDashoffset = offset.toFixed(2);
      dom.timerRingProgress.classList.add('is-active', 'is-paused');

      const pointerAngle = ratio * 360;
      dom.timerNeedleGroup.setAttribute('transform', `rotate(${pointerAngle.toFixed(2)} 130 130)`);
      dom.timerNeedleGroup.setAttribute('opacity', ratio > 0 ? '0.55' : '0');

      const formattedRemaining = formatCountdownMs(timer.remainingMs);
      dom.timerRemaining.textContent = formattedRemaining;
      if (dom.timerToggleLabel) {
        dom.timerToggleLabel.textContent = `Timer · ${formattedRemaining}`;
      }
    } else {
      dom.timerRingProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
      dom.timerRingProgress.classList.remove('is-active', 'is-paused');
      dom.timerNeedleGroup.setAttribute('opacity', '0');
    }
  }

  function renderTimerControls() {
    const t = state.timer;
    dom.timerError.hidden = true;

    if (t.status === 'running') {
      dom.timerStatusText.textContent = 'Running';
      dom.timerStatusText.classList.add('is-running');
      dom.timerInputsRow.hidden = true;
      dom.timerActiveDisplay.hidden = false;
      dom.timerStartBtn.hidden = true;
      dom.timerPauseBtn.hidden = false;
      dom.timerResumeBtn.hidden = true;
      dom.timerCompletionEta.textContent = formatExpectedEndTime(t.endTime);
      dom.timerRemaining.textContent = formatCountdownMs(Math.max(0, t.endTime - Date.now()));
    } else if (t.status === 'paused') {
      dom.timerStatusText.textContent = 'Paused';
      dom.timerStatusText.classList.remove('is-running');
      dom.timerInputsRow.hidden = true;
      dom.timerActiveDisplay.hidden = false;
      dom.timerStartBtn.hidden = true;
      dom.timerPauseBtn.hidden = true;
      dom.timerResumeBtn.hidden = false;
      dom.timerCompletionEta.textContent = 'Paused — resume to recalculate end time';
      dom.timerRemaining.textContent = formatCountdownMs(t.remainingMs);
    } else if (t.status === 'completed') {
      dom.timerStatusText.textContent = 'Completed';
      dom.timerStatusText.classList.add('is-running');
      dom.timerInputsRow.hidden = false;
      dom.timerActiveDisplay.hidden = true;
      dom.timerStartBtn.hidden = false;
      dom.timerPauseBtn.hidden = true;
      dom.timerResumeBtn.hidden = true;
    } else {
      dom.timerStatusText.textContent = 'Ready';
      dom.timerStatusText.classList.remove('is-running');
      dom.timerInputsRow.hidden = false;
      dom.timerActiveDisplay.hidden = true;
      dom.timerStartBtn.hidden = false;
      dom.timerPauseBtn.hidden = true;
      dom.timerResumeBtn.hidden = true;
    }

    // Keep Set Timer trigger steady beneath clock so clock size never changes or overlaps below
    const isDialogOpen = !dom.timerSection.hidden;
    dom.timerToggleWrap.hidden = false;
    dom.timerToggleBtn.setAttribute('aria-expanded', String(isDialogOpen));

    const hasActiveCountdown = t.status === 'running' || t.status === 'paused';
    dom.timerToggleBtn.classList.toggle('is-active-countdown', hasActiveCountdown);
    if (!hasActiveCountdown) {
      dom.timerToggleLabel.textContent = 'Set Timer';
    }
  }

  function sanitizeTimerInput(inputEl, maxVal) {
    const parsed = parseInt(inputEl.value, 10);
    if (Number.isNaN(parsed) || parsed < 0) {
      inputEl.value = '00';
      return 0;
    }
    const clamped = Math.min(maxVal, parsed);
    inputEl.value = pad2(clamped);
    return clamped;
  }

  async function startTimer() {
    const rawH = dom.timerHours.value.trim();
    const rawM = dom.timerMinutes.value.trim();
    const rawS = dom.timerSeconds.value.trim();

    if (
      !/^\d*$/.test(rawH) ||
      !/^\d*$/.test(rawM) ||
      !/^\d*$/.test(rawS)
    ) {
      dom.timerError.textContent = 'Enter non-negative whole numbers for hours, minutes, and seconds.';
      dom.timerError.hidden = false;
      return;
    }

    const h = sanitizeTimerInput(dom.timerHours, 99);
    const m = sanitizeTimerInput(dom.timerMinutes, 59);
    const s = sanitizeTimerInput(dom.timerSeconds, 59);

    const totalMs = (h * 3600 + m * 60 + s) * 1000;
    if (totalMs <= 0) {
      dom.timerError.textContent = 'Set a timer duration greater than 00:00:00.';
      dom.timerError.hidden = false;
      return;
    }

    const now = Date.now();
    const endTime = now + totalMs;
    const sessionId = `fs-${now}-${Math.random().toString(36).slice(2, 6)}`;

    state.timer = {
      status: 'running',
      initialDurationMs: totalMs,
      remainingMs: totalMs,
      startedAt: now,
      segmentStartedAt: now,
      sessionId,
      endTime,
      completedAt: null,
      acknowledged: true
    };

    dom.timerBanner.hidden = true;
    await storage.set({ [STORAGE_KEYS.TIMER_STATE]: state.timer });
    await syncAlarmWithBackground('TIMER_SET_ALARM', { endTime });
    scheduleLocalTimerTimeout(endTime);
    closeModal('timer-section');
    dom.timerToggleBtn.setAttribute('aria-expanded', 'false');
    if (dom.settingShowTimer) {
      dom.settingShowTimer.checked = false;
    }
    renderTimerControls();
    renderFocusStats(now);
  }

  async function pauseTimer() {
    if (state.timer.status !== 'running' || typeof state.timer.endTime !== 'number') return;
    const now = Date.now();
    const remainingMs = Math.max(0, state.timer.endTime - now);
    if (remainingMs <= 0) {
      await completeTimerFromClient();
      return;
    }

    const runningSnapshot = Object.assign({}, state.timer);
    await recordFocusSegment(runningSnapshot, now);

    state.timer = Object.assign({}, state.timer, {
      status: 'paused',
      remainingMs,
      segmentStartedAt: null,
      endTime: null
    });

    clearLocalTimerTimeout();

    await storage.set({ [STORAGE_KEYS.TIMER_STATE]: state.timer });
    await syncAlarmWithBackground('TIMER_CLEAR_ALARM');
    renderTimerControls();
    renderFocusStats(now);
  }

  async function resumeTimer() {
    if (state.timer.status !== 'paused' || state.timer.remainingMs <= 0) return;
    const now = Date.now();
    const endTime = now + state.timer.remainingMs;

    state.timer = Object.assign({}, state.timer, {
      status: 'running',
      segmentStartedAt: now,
      endTime
    });

    await storage.set({ [STORAGE_KEYS.TIMER_STATE]: state.timer });
    await syncAlarmWithBackground('TIMER_SET_ALARM', { endTime });
    scheduleLocalTimerTimeout(endTime);
    closeModal('timer-section');
    dom.timerToggleBtn.setAttribute('aria-expanded', 'false');
    if (dom.settingShowTimer) {
      dom.settingShowTimer.checked = false;
    }
    renderTimerControls();
    renderFocusStats(now);
  }

  async function resetTimer() {
    clearLocalTimerTimeout();
    state.completingTimer = false;

    const now = Date.now();
    if (state.timer.status === 'running') {
      await recordFocusSegment(Object.assign({}, state.timer), now);
    }

    state.timer = {
      status: 'idle',
      initialDurationMs: 0,
      remainingMs: 0,
      startedAt: null,
      segmentStartedAt: null,
      sessionId: null,
      endTime: null,
      completedAt: null,
      acknowledged: true
    };

    dom.timerBanner.hidden = true;
    await storage.set({ [STORAGE_KEYS.TIMER_STATE]: state.timer });
    await syncAlarmWithBackground('TIMER_CLEAR_ALARM');
    renderTimerControls();
    renderFocusStats(now);
  }

  async function dismissTimerBanner() {
    dom.timerBanner.hidden = true;
    if (state.timer.status === 'completed' && !state.timer.acknowledged) {
      state.timer = Object.assign({}, state.timer, { acknowledged: true });
      await storage.set({ [STORAGE_KEYS.TIMER_STATE]: state.timer });
    }
  }

  /* ========================================================================
     4B. FOCUS TIME & DAILY STREAK ENGINE (RESETS TO 0 ON MISSED DAYS)
     ======================================================================== */

  function normalizeFocusStats(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    return {
      dailyMs: src.dailyMs && typeof src.dailyMs === 'object' ? Object.assign({}, src.dailyMs) : {},
      dailySessions:
        src.dailySessions && typeof src.dailySessions === 'object'
          ? Object.assign({}, src.dailySessions)
          : {},
      bestStreak: typeof src.bestStreak === 'number' && src.bestStreak >= 0 ? src.bestStreak : 0,
      recordedSegments: Array.isArray(src.recordedSegments) ? src.recordedSegments.slice(-60) : [],
      recordedSessions: Array.isArray(src.recordedSessions) ? src.recordedSessions.slice(-60) : []
    };
  }

  function shiftDayKey(dayKey, deltaDays) {
    const parts = dayKey.split('-').map(Number);
    const utcDate = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + deltaDays));
    const y = utcDate.getUTCFullYear();
    const m = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
    const d = String(utcDate.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getLiveFocusElapsedMs(nowMs) {
    const t = state.timer;
    if (!t || t.status !== 'running') return 0;
    const segStart =
      typeof t.segmentStartedAt === 'number'
        ? t.segmentStartedAt
        : typeof t.startedAt === 'number'
          ? t.startedAt
          : null;
    if (segStart === null) return 0;
    const capEnd = typeof t.endTime === 'number' ? Math.min(nowMs, t.endTime) : nowMs;
    return Math.max(0, capEnd - segStart);
  }

  function formatFocusedDuration(ms, showSeconds) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    if (totalSeconds === 0) return '0m';

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (showSeconds) {
      if (hours > 0) return `${hours}h ${pad2(minutes)}m ${pad2(seconds)}s`;
      if (minutes > 0) return `${minutes}m ${pad2(seconds)}s`;
      return `${seconds}s`;
    }

    if (hours > 0) {
      return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
    }
    if (minutes > 0) {
      return `${minutes}m`;
    }
    return `${seconds}s`;
  }

  function computeFocusStreak(dailyMs, todayKey, liveElapsedMs) {
    const todayTotalMs = (dailyMs[todayKey] || 0) + liveElapsedMs;
    const focusedToday = todayTotalMs >= 1000;
    const yesterdayKey = shiftDayKey(todayKey, -1);
    const focusedYesterday = (dailyMs[yesterdayKey] || 0) >= 1000;

    let streak = 0;
    if (focusedToday) {
      let cursor = todayKey;
      while ((cursor === todayKey ? todayTotalMs : dailyMs[cursor] || 0) >= 1000) {
        streak += 1;
        cursor = shiftDayKey(cursor, -1);
      }
    } else if (focusedYesterday) {
      let cursor = yesterdayKey;
      while ((dailyMs[cursor] || 0) >= 1000) {
        streak += 1;
        cursor = shiftDayKey(cursor, -1);
      }
    }

    return {
      streak,
      focusedToday,
      focusedYesterday,
      todayTotalMs
    };
  }

  async function recordFocusSegment(timerSnapshot, endEpochMs) {
    if (!timerSnapshot) return;
    const segStart =
      typeof timerSnapshot.segmentStartedAt === 'number'
        ? timerSnapshot.segmentStartedAt
        : typeof timerSnapshot.startedAt === 'number'
          ? timerSnapshot.startedAt
          : null;
    if (segStart === null) return;

    const capEnd =
      typeof timerSnapshot.endTime === 'number'
        ? Math.min(endEpochMs, timerSnapshot.endTime)
        : endEpochMs;
    const elapsedMs = Math.max(0, capEnd - segStart);
    if (elapsedMs < 1000) return;

    const sessionKey = String(timerSnapshot.sessionId || timerSnapshot.startedAt || segStart);
    const segmentKey = `${sessionKey}-seg-${segStart}`;
    const dayKey = istDayKeyFormatter.format(new Date(capEnd));

    // Re-read storage so we never overwrite updates committed by background.js or another tab
    const stored = await storage.get(STORAGE_KEYS.FOCUS_STATS);
    const stats = normalizeFocusStats(stored[STORAGE_KEYS.FOCUS_STATS] || state.focusStats);

    if (stats.recordedSegments.includes(segmentKey)) {
      state.focusStats = stats;
      return;
    }

    stats.dailyMs[dayKey] = (stats.dailyMs[dayKey] || 0) + elapsedMs;
    stats.recordedSegments.push(segmentKey);
    if (stats.recordedSegments.length > 60) {
      stats.recordedSegments = stats.recordedSegments.slice(-60);
    }

    if (!stats.recordedSessions.includes(sessionKey)) {
      stats.dailySessions[dayKey] = (stats.dailySessions[dayKey] || 0) + 1;
      stats.recordedSessions.push(sessionKey);
      if (stats.recordedSessions.length > 60) {
        stats.recordedSessions = stats.recordedSessions.slice(-60);
      }
    }

    // Prune days older than 400 days to keep storage lean
    const cutoffKey = shiftDayKey(dayKey, -400);
    for (const key of Object.keys(stats.dailyMs)) {
      if (key < cutoffKey) {
        delete stats.dailyMs[key];
        delete stats.dailySessions[key];
      }
    }

    const { streak } = computeFocusStreak(stats.dailyMs, dayKey, 0);
    stats.bestStreak = Math.max(stats.bestStreak || 0, streak);

    state.focusStats = stats;
    await storage.set({ [STORAGE_KEYS.FOCUS_STATS]: stats });
  }

  function renderFocusStats(nowMs) {
    if (!dom.focusTodayValue || !dom.focusStreakValue) return;

    const ts = typeof nowMs === 'number' ? nowMs : Date.now();
    const todayKey = istDayKeyFormatter.format(new Date(ts));
    const isRunning = state.timer.status === 'running';
    const liveElapsedMs = isRunning ? getLiveFocusElapsedMs(ts) : 0;

    const { streak, focusedToday, focusedYesterday, todayTotalMs } = computeFocusStreak(
      state.focusStats.dailyMs,
      todayKey,
      liveElapsedMs
    );

    const committedSessionsToday = state.focusStats.dailySessions[todayKey] || 0;
    const activeSessionPending =
      isRunning &&
      state.timer.sessionId &&
      !state.focusStats.recordedSessions.includes(String(state.timer.sessionId))
        ? 1
        : 0;
    const displaySessions = committedSessionsToday + activeSessionPending;

    dom.focusTodayValue.textContent = formatFocusedDuration(todayTotalMs, isRunning);
    dom.focusTodayValue.title = `Focused today: ${formatCountdownMs(todayTotalMs)}`;

    if (dom.focusTodayMeta) {
      if (isRunning) {
        dom.focusTodayMeta.textContent = 'Focusing now';
        dom.focusTodayMeta.classList.add('is-live');
      } else {
        dom.focusTodayMeta.textContent =
          displaySessions === 1 ? '1 session' : `${displaySessions} sessions`;
        dom.focusTodayMeta.classList.remove('is-live');
      }
    }

    dom.focusStreakValue.textContent = streak === 1 ? '1 day' : `${streak} days`;
    const bestStreak = Math.max(state.focusStats.bestStreak || 0, streak);
    dom.focusStreakValue.title =
      bestStreak > 0 ? `Current streak: ${streak} · Best: ${bestStreak}` : 'No streak yet';

    if (dom.focusFlameIcon) {
      dom.focusFlameIcon.classList.toggle('is-active', streak > 0);
    }

    if (dom.focusStreakMeta) {
      dom.focusStreakMeta.classList.remove('is-live');
      if (streak === 0) {
        dom.focusStreakMeta.textContent = 'Start timer to begin';
      } else if (focusedToday) {
        dom.focusStreakMeta.textContent =
          bestStreak > streak ? `Best · ${bestStreak}d` : 'Active today';
      } else if (focusedYesterday) {
        dom.focusStreakMeta.textContent = 'Focus today to keep';
        dom.focusStreakMeta.classList.add('is-live');
      }
    }
  }

  /* ========================================================================
     5. NON-REPEATING NARUTO QUOTATION SYSTEM
     ======================================================================== */

  function shuffleIdsLocal(items) {
    const arr = items.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  async function loadNextWarmGreeting() {
    if (!dom.greetingHeading || WARM_WISH_GREETINGS.length === 0) return;

    const total = WARM_WISH_GREETINGS.length;
    const allIndices = Array.from({ length: total }, (_, idx) => idx);
    const saved = await storage.get(STORAGE_KEYS.GREETING_STATE);
    const rawState = saved[STORAGE_KEYS.GREETING_STATE] || {};
    const lastIdx = typeof rawState.lastIndex === 'number' ? rawState.lastIndex : -1;

    let queue = Array.isArray(rawState.remainingIndices)
      ? rawState.remainingIndices.filter((n) => Number.isInteger(n) && n >= 0 && n < total)
      : [];

    if (queue.length === 0) {
      queue = shuffleIdsLocal(allIndices);
      if (queue.length > 1 && queue[0] === lastIdx) {
        const swap = queue[0];
        queue[0] = queue[queue.length - 1];
        queue[queue.length - 1] = swap;
      }
    }

    const nextIdx = queue.shift();
    await storage.set({
      [STORAGE_KEYS.GREETING_STATE]: {
        remainingIndices: queue,
        lastIndex: nextIdx
      }
    });

    dom.greetingHeading.textContent = WARM_WISH_GREETINGS[nextIdx] || WARM_WISH_GREETINGS[0];
    dom.greetingHeading.classList.remove('is-loading');
  }

  async function selectNextQuoteLocal() {
    const quotes = Array.isArray(window.AKATSUKI_QUOTES) ? window.AKATSUKI_QUOTES : [];
    if (quotes.length === 0) return null;

    const runSelection = async () => {
      const validIds = new Set(quotes.map((q) => q.id));
      const saved = await storage.get(STORAGE_KEYS.QUOTE_STATE);
      const prev = saved[STORAGE_KEYS.QUOTE_STATE] || {
        unusedIds: [],
        history: [],
        lastQuoteId: null,
        cycle: 0
      };

      let unusedIds = Array.isArray(prev.unusedIds)
        ? Array.from(new Set(prev.unusedIds.filter((id) => validIds.has(id))))
        : [];
      let history = Array.isArray(prev.history) ? prev.history.slice(-200) : [];
      let cycle = typeof prev.cycle === 'number' && prev.cycle >= 0 ? prev.cycle : 0;
      const lastQuoteId = prev.lastQuoteId || null;

      if (unusedIds.length === 0) {
        unusedIds = shuffleIdsLocal(quotes.map((q) => q.id));
        if (lastQuoteId && unusedIds.length > 1 && unusedIds[0] === lastQuoteId) {
          const swapIdx = 1 + Math.floor(Math.random() * (unusedIds.length - 1));
          const tmp = unusedIds[0];
          unusedIds[0] = unusedIds[swapIdx];
          unusedIds[swapIdx] = tmp;
        }
        cycle += 1;
      }

      const selectedId = unusedIds.shift();
      history.push(selectedId);

      await storage.set({
        [STORAGE_KEYS.QUOTE_STATE]: {
          unusedIds,
          history,
          lastQuoteId: selectedId,
          cycle
        }
      });

      return quotes.find((q) => q.id === selectedId) || quotes[0];
    };

    // Use Web Locks API when available so simultaneous preview tabs cannot pick the same quote
    if (navigator.locks && typeof navigator.locks.request === 'function') {
      return navigator.locks.request('akatsuki-quote-selection', runSelection);
    }
    return runSelection();
  }

  async function loadNextNarutoQuote() {
    let quote = null;
    if (IS_EXTENSION_ENV) {
      try {
        const response = await chrome.runtime.sendMessage({ type: 'GET_NEXT_QUOTE' });
        if (response && response.ok && response.quote) {
          quote = response.quote;
        }
      } catch (_err) {
        // Fallback to local selection if background worker is unavailable
      }
    }

    if (!quote) {
      quote = await selectNextQuoteLocal();
    }

    if (quote) {
      dom.quoteText.textContent = `“${quote.text}”`;
      dom.quoteAuthor.textContent = `— ${quote.author}`;
      dom.quoteSeries.textContent = quote.series || 'Naruto Shippuden';
      if (dom.narutoQuote) {
        dom.narutoQuote.classList.remove('is-loading');
      }
    }
  }

  /* ========================================================================
     6. SEARCH ENGINE & RECENT SEARCH SUGGESTIONS
     ======================================================================== */

  function applySearchEngineSelection(engineKey) {
    const engine = SEARCH_ENGINES[engineKey] || SEARCH_ENGINES.google;
    dom.searchEngineSelect.value = SEARCH_ENGINES[engineKey] ? engineKey : 'google';
    dom.searchForm.action = engine.action;
    dom.searchInput.name = engine.param;
    // In Chrome extension new tab, navigate same tab; in AI Studio preview iframe, open in new tab cleanly
    dom.searchForm.target = IS_EXTENSION_ENV ? '_self' : '_blank';
  }

  function renderRecentSearches() {
    const list = dom.recentSearchesList;
    list.textContent = '';

    const queryFilter = dom.searchInput.value.trim().toLowerCase();
    const matches = state.recentSearches.filter((item) =>
      queryFilter ? item.query.toLowerCase().includes(queryFilter) : true
    );

    if (matches.length === 0) {
      dom.recentSearchesPanel.hidden = true;
      return;
    }

    matches.slice(0, 5).forEach((item) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'recent-search-item';
      btn.setAttribute('role', 'option');

      const querySpan = document.createElement('span');
      querySpan.textContent = item.query;

      const engineSpan = document.createElement('span');
      engineSpan.className = 'recent-search-engine';
      engineSpan.textContent = (SEARCH_ENGINES[item.engine] || SEARCH_ENGINES.google).label;

      btn.appendChild(querySpan);
      btn.appendChild(engineSpan);

      btn.addEventListener('mousedown', (ev) => {
        ev.preventDefault();
        dom.searchInput.value = item.query;
        applySearchEngineSelection(item.engine);
        dom.recentSearchesPanel.hidden = true;
        dom.searchForm.requestSubmit();
      });

      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  async function saveRecentSearch(query, engineKey) {
    const cleaned = query.trim();
    if (!cleaned) return;
    const filtered = state.recentSearches.filter(
      (item) => item.query.toLowerCase() !== cleaned.toLowerCase()
    );
    filtered.unshift({ query: cleaned, engine: engineKey, at: Date.now() });
    state.recentSearches = filtered.slice(0, 8);
    await storage.set({ [STORAGE_KEYS.RECENT_SEARCHES]: state.recentSearches });
  }

  /* ========================================================================
     7. OPEN-METEO WEATHER ENGINE (DEFAULT: BHEL, HYDERABAD)
     ======================================================================== */

  function mapWmoWeather(code, isDay) {
    if (code === 0) {
      return { label: isDay ? 'Clear Sky' : 'Clear Night', icon: isDay ? 'sun' : 'moon' };
    }
    if (code === 1 || code === 2) {
      return { label: 'Partly Cloudy', icon: isDay ? 'partly-day' : 'partly-night' };
    }
    if (code === 3) {
      return { label: 'Overcast', icon: 'cloud' };
    }
    if (code === 45 || code === 48) {
      return { label: 'Foggy', icon: 'fog' };
    }
    if (code >= 51 && code <= 57) {
      return { label: 'Drizzle', icon: 'rain' };
    }
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
      return { label: 'Rain', icon: 'rain' };
    }
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
      return { label: 'Snow', icon: 'snow' };
    }
    if (code >= 95 && code <= 99) {
      return { label: 'Thunderstorm', icon: 'thunder' };
    }
    return { label: 'Cloudy', icon: 'cloud' };
  }

  function createWeatherSvg(iconType) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 48 48');
    svg.setAttribute('fill', 'none');

    const add = (tag, attrs) => {
      const el = document.createElementNS(svgNS, tag);
      for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, v);
      }
      svg.appendChild(el);
    };

    if (iconType === 'sun') {
      add('circle', { cx: '24', cy: '24', r: '9', stroke: '#E8A86B', 'stroke-width': '2.4', fill: 'rgba(232,168,107,0.16)' });
      const rays = [
        [24, 6, 24, 11], [24, 37, 24, 42], [6, 24, 11, 24], [37, 24, 42, 24],
        [11.3, 11.3, 14.8, 14.8], [33.2, 33.2, 36.7, 36.7], [36.7, 11.3, 33.2, 14.8], [14.8, 33.2, 11.3, 36.7]
      ];
      rays.forEach(([x1, y1, x2, y2]) => {
        add('line', { x1, y1, x2, y2, stroke: '#E8A86B', 'stroke-width': '2.2', 'stroke-linecap': 'round' });
      });
    } else if (iconType === 'moon') {
      add('path', {
        d: 'M32.5 29.8A11.5 11.5 0 0 1 18.2 15.5a11.5 11.5 0 1 0 14.3 14.3Z',
        stroke: '#D8D2D4',
        'stroke-width': '2.2',
        fill: 'rgba(216,210,212,0.14)',
        'stroke-linejoin': 'round'
      });
      add('circle', { cx: '33', cy: '14', r: '1.3', fill: '#C42B39' });
    } else if (iconType === 'partly-day') {
      add('circle', { cx: '18', cy: '18', r: '6.5', stroke: '#E8A86B', 'stroke-width': '2.2', fill: 'rgba(232,168,107,0.14)' });
      add('path', {
        d: 'M15 35h19a7 7 0 0 0 1-13.9A9 9 0 0 0 17.6 19 6.5 6.5 0 0 0 15 35Z',
        stroke: '#DFD9DA',
        'stroke-width': '2.2',
        fill: '#232021',
        'stroke-linejoin': 'round'
      });
    } else if (iconType === 'partly-night') {
      add('path', {
        d: 'M23.5 19.5A7.5 7.5 0 0 1 14 10a7.5 7.5 0 1 0 9.5 9.5Z',
        stroke: '#C8C1C3',
        'stroke-width': '2',
        fill: 'rgba(200,193,195,0.12)'
      });
      add('path', {
        d: 'M15 36h19a7 7 0 0 0 1-13.9A9 9 0 0 0 17.6 20 6.5 6.5 0 0 0 15 36Z',
        stroke: '#DFD9DA',
        'stroke-width': '2.2',
        fill: '#232021',
        'stroke-linejoin': 'round'
      });
    } else if (iconType === 'rain') {
      add('path', {
        d: 'M13 29h22a6.5 6.5 0 0 0 .9-12.9A8.8 8.8 0 0 0 18.8 14a6.2 6.2 0 0 0-5.8 15Z',
        stroke: '#DFD9DA',
        'stroke-width': '2.2',
        fill: '#232021',
        'stroke-linejoin': 'round'
      });
      add('line', { x1: '17', y1: '34', x2: '15', y2: '40', stroke: '#D45B66', 'stroke-width': '2.2', 'stroke-linecap': 'round' });
      add('line', { x1: '24', y1: '34', x2: '22', y2: '41', stroke: '#D45B66', 'stroke-width': '2.2', 'stroke-linecap': 'round' });
      add('line', { x1: '31', y1: '34', x2: '29', y2: '40', stroke: '#D45B66', 'stroke-width': '2.2', 'stroke-linecap': 'round' });
    } else if (iconType === 'thunder') {
      add('path', {
        d: 'M13 28h22a6.5 6.5 0 0 0 .9-12.9A8.8 8.8 0 0 0 18.8 13a6.2 6.2 0 0 0-5.8 15Z',
        stroke: '#DFD9DA',
        'stroke-width': '2.2',
        fill: '#232021',
        'stroke-linejoin': 'round'
      });
      add('path', {
        d: 'M25 27l-4 7h4l-2 7 7-9h-4l3-5h-4Z',
        fill: '#E56974'
      });
    } else if (iconType === 'fog') {
      add('path', {
        d: 'M14 25h20a6 6 0 0 0 .8-11.9A8.2 8.2 0 0 0 19 11.5a5.8 5.8 0 0 0-5 13.5Z',
        stroke: '#C5BEBF',
        'stroke-width': '2.1',
        fill: '#232021'
      });
      add('line', { x1: '12', y1: '31', x2: '36', y2: '31', stroke: '#9E9698', 'stroke-width': '2.2', 'stroke-linecap': 'round' });
      add('line', { x1: '16', y1: '36', x2: '32', y2: '36', stroke: '#7B7476', 'stroke-width': '2.2', 'stroke-linecap': 'round' });
    } else if (iconType === 'snow') {
      add('path', {
        d: 'M13 29h22a6.5 6.5 0 0 0 .9-12.9A8.8 8.8 0 0 0 18.8 14a6.2 6.2 0 0 0-5.8 15Z',
        stroke: '#DFD9DA',
        'stroke-width': '2.2',
        fill: '#232021'
      });
      add('circle', { cx: '17', cy: '36', r: '1.8', fill: '#F2EEEE' });
      add('circle', { cx: '24', cy: '38', r: '1.8', fill: '#F2EEEE' });
      add('circle', { cx: '31', cy: '36', r: '1.8', fill: '#F2EEEE' });
    } else {
      add('path', {
        d: 'M13 33h22a6.8 6.8 0 0 0 .9-13.5A9.2 9.2 0 0 0 18.6 17a6.5 6.5 0 0 0-5.6 16Z',
        stroke: '#DFD9DA',
        'stroke-width': '2.2',
        fill: '#232021',
        'stroke-linejoin': 'round'
      });
    }

    return svg;
  }

  function formatTempValue(celsiusVal) {
    if (typeof celsiusVal !== 'number' || Number.isNaN(celsiusVal)) {
      return `--°${state.settings.tempUnit}`;
    }
    if (state.settings.tempUnit === 'F') {
      const f = (celsiusVal * 9) / 5 + 32;
      return `${Math.round(f)}°F`;
    }
    return `${Math.round(celsiusVal)}°C`;
  }

  function renderWeather(cacheObj, errorMessage) {
    dom.weatherLocationName.textContent =
      (cacheObj && cacheObj.displayName) ||
      state.weatherCoords.displayName ||
      state.settings.weatherLocation ||
      'BHEL, Hyderabad';

    if (errorMessage) {
      dom.weatherErrorBanner.textContent = errorMessage;
      dom.weatherErrorBanner.hidden = false;
    } else {
      dom.weatherErrorBanner.hidden = true;
    }

    if (!cacheObj) {
      dom.weatherTemp.textContent = `--°${state.settings.tempUnit}`;
      dom.weatherCondition.textContent = errorMessage ? 'Unavailable' : 'Loading…';
      dom.weatherFeelsLike.textContent = `--°${state.settings.tempUnit}`;
      dom.weatherHumidity.textContent = '--%';
      dom.weatherWind.textContent = '-- km/h';
      dom.weatherSunrise.textContent = '--:-- AM';
      dom.weatherSunset.textContent = '--:-- PM';
      dom.weatherUpdated.textContent = errorMessage ? 'Offline' : 'Updating…';
      dom.weatherIconSlot.textContent = '';
      return;
    }

    const mapped = mapWmoWeather(cacheObj.weatherCode, Boolean(cacheObj.isDay));
    dom.weatherTemp.textContent = formatTempValue(cacheObj.temperatureC);
    dom.weatherCondition.textContent = mapped.label;
    dom.weatherFeelsLike.textContent = formatTempValue(cacheObj.feelsLikeC);
    dom.weatherHumidity.textContent = `${Math.round(cacheObj.humidity)}%`;
    dom.weatherWind.textContent = `${Math.round(cacheObj.windKmh)} km/h`;
    dom.weatherSunrise.textContent = formatIsoLocalTime12h(cacheObj.sunriseIso);
    dom.weatherSunset.textContent = formatIsoLocalTime12h(cacheObj.sunsetIso);

    dom.weatherIconSlot.textContent = '';
    dom.weatherIconSlot.appendChild(createWeatherSvg(mapped.icon));

    if (cacheObj.fetchedAt) {
      const updatedStr = formatClockTime(new Date(cacheObj.fetchedAt), '12').replace(/:\d{2}\s/, ' ');
      dom.weatherUpdated.textContent = updatedStr;
    }
  }

  async function fetchWithTimeout(url, timeoutMs) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timerId = controller
      ? window.setTimeout(() => controller.abort(), timeoutMs || 10000)
      : null;
    try {
      return await fetch(url, controller ? { signal: controller.signal } : undefined);
    } finally {
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    }
  }

  function pickBestGeocodingMatch(results, hintTokens) {
    if (!Array.isArray(results) || results.length === 0) return null;
    if (!hintTokens || hintTokens.length === 0) return results[0];

    let best = results[0];
    let bestScore = -1;
    for (const item of results) {
      const haystack = `${item.name || ''} ${item.admin1 || ''} ${item.admin2 || ''} ${item.country || ''}`.toLowerCase();
      let score = 0;
      for (const token of hintTokens) {
        if (token && haystack.includes(token)) {
          score += 1;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        best = item;
      }
    }
    return best;
  }

  async function geocodeLocation(locationQuery) {
    const trimmed = (locationQuery || '').trim();
    if (!trimmed) {
      throw new Error('Location cannot be empty.');
    }

    const isDefaultBhel = /^bhel\s*,?\s*hyderabad/i.test(trimmed);
    const parts = trimmed
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    const hintTokens = parts.map((p) => p.toLowerCase());

    const searchQueries = [trimmed];
    if (parts.length >= 2) {
      // Try city/locality tokens individually since Open-Meteo geocoder expects a place name without commas
      searchQueries.push(parts[0]);
      searchQueries.push(parts[1]);
    }

    let resolved = null;
    for (const q of Array.from(new Set(searchQueries))) {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&language=en&format=json`;
      const res = await fetchWithTimeout(url, 8000);
      if (!res.ok) continue;
      const json = await res.json();
      if (json && Array.isArray(json.results) && json.results.length > 0) {
        resolved = pickBestGeocodingMatch(json.results, hintTokens);
        break;
      }
    }

    if (isDefaultBhel) {
      // Preserve BHEL, Hyderabad label and exact BHEL Township coordinates (17.4948°N, 78.3037°E)
      return {
        query: 'BHEL, Hyderabad',
        displayName: 'BHEL, Hyderabad',
        latitude: DEFAULT_WEATHER_COORDS.latitude,
        longitude: DEFAULT_WEATHER_COORDS.longitude
      };
    }

    if (!resolved) {
      throw new Error(`Could not find coordinates for "${trimmed}".`);
    }

    const labelParts = [resolved.name];
    if (resolved.admin1 && resolved.admin1 !== resolved.name) {
      labelParts.push(resolved.admin1);
    } else if (resolved.country) {
      labelParts.push(resolved.country);
    }

    return {
      query: trimmed,
      displayName: labelParts.join(', '),
      latitude: resolved.latitude,
      longitude: resolved.longitude
    };
  }

  async function fetchWeather(forceRefresh) {
    const cache = state.weatherCache;
    const todayIstKey = istDayKeyFormatter.format(new Date());
    const cacheSunriseDay =
      cache && typeof cache.sunriseIso === 'string' ? cache.sunriseIso.slice(0, 10) : '';
    const isSameDay = cacheSunriseDay === todayIstKey;
    const isSameLocation =
      cache &&
      cache.displayName === state.weatherCoords.displayName &&
      Math.abs((cache.latitude || 0) - state.weatherCoords.latitude) < 0.01;

    if (
      !forceRefresh &&
      isSameLocation &&
      isSameDay &&
      Date.now() - cache.fetchedAt < WEATHER_REFRESH_MS
    ) {
      renderWeather(cache, null);
      return;
    }

    dom.weatherRefreshBtn.classList.add('is-spinning');

    try {
      // Resolve and cache coordinates via Open-Meteo Geocoding API for custom locations;
      // for default BHEL, Hyderabad, use exact BHEL Township coordinates immediately for fast loading.
      const targetQuery = (state.settings.weatherLocation || 'BHEL, Hyderabad').trim();
      const isDefaultBhel = /^bhel\s*,?\s*hyderabad/i.test(targetQuery);
      const needsGeocode =
        !isDefaultBhel &&
        (!state.hasSavedWeatherCoords ||
          !state.weatherCoords ||
          state.weatherCoords.query.toLowerCase() !== targetQuery.toLowerCase());

      if (isDefaultBhel && !state.hasSavedWeatherCoords) {
        state.weatherCoords = Object.assign({}, DEFAULT_WEATHER_COORDS);
        state.hasSavedWeatherCoords = true;
        storage.set({ [STORAGE_KEYS.WEATHER_COORDS]: state.weatherCoords });
      } else if (needsGeocode) {
        try {
          const coords = await geocodeLocation(targetQuery);
          state.weatherCoords = coords;
          state.hasSavedWeatherCoords = true;
          await storage.set({ [STORAGE_KEYS.WEATHER_COORDS]: coords });
        } catch (_geoErr) {
          // Keep existing default/cached coordinates if geocoding temporarily fails
        }
      }

      const { latitude, longitude, displayName } = state.weatherCoords;
      const forecastUrl =
        `https://api.open-meteo.com/v1/forecast` +
        `?latitude=${encodeURIComponent(latitude)}` +
        `&longitude=${encodeURIComponent(longitude)}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m` +
        `&daily=sunrise,sunset` +
        `&timezone=${encodeURIComponent(TIMEZONE)}` +
        `&forecast_days=1`;

      const res = await fetchWithTimeout(forecastUrl, 10000);
      if (!res.ok) {
        throw new Error(`Weather API responded with status ${res.status}`);
      }

      const data = await res.json();
      if (!data || !data.current || !data.daily) {
        throw new Error('Unexpected weather response format.');
      }

      const freshCache = {
        displayName,
        latitude,
        longitude,
        temperatureC: data.current.temperature_2m,
        feelsLikeC: data.current.apparent_temperature,
        humidity: data.current.relative_humidity_2m,
        windKmh: data.current.wind_speed_10m,
        weatherCode: data.current.weather_code,
        isDay: data.current.is_day,
        sunriseIso: Array.isArray(data.daily.sunrise) ? data.daily.sunrise[0] : null,
        sunsetIso: Array.isArray(data.daily.sunset) ? data.daily.sunset[0] : null,
        fetchedAt: Date.now()
      };

      state.weatherCache = freshCache;
      await storage.set({ [STORAGE_KEYS.WEATHER_CACHE]: freshCache });
      renderWeather(freshCache, null);
    } catch (_err) {
      const msg = state.weatherCache
        ? 'Weather service temporarily unavailable — showing last cached reading.'
        : 'Weather service unavailable. Check your connection and try refreshing.';
      renderWeather(state.weatherCache, msg);
    } finally {
      dom.weatherRefreshBtn.classList.remove('is-spinning');
    }
  }

  /* ========================================================================
     8. MISSION BOARD TO-DO TRACKER
     ======================================================================== */

  async function saveTasks() {
    await storage.set({ [STORAGE_KEYS.TASKS]: state.tasks });
  }

  async function reorderTaskRelative(draggedId, targetId, position) {
    if (!draggedId || !targetId || draggedId === targetId) return;
    const fromIdx = state.tasks.findIndex((t) => t.id === draggedId);
    if (fromIdx === -1) return;
    const [movedTask] = state.tasks.splice(fromIdx, 1);
    const targetIdx = state.tasks.findIndex((t) => t.id === targetId);
    if (targetIdx === -1) {
      state.tasks.splice(fromIdx, 0, movedTask);
      return;
    }
    const insertIdx = position === 'after' ? targetIdx + 1 : targetIdx;
    state.tasks.splice(insertIdx, 0, movedTask);
    await saveTasks();
    renderTasks();
  }

  function startTaskReorderDrag(ev, taskId, itemEl) {
    if (ev.button !== 0 || state.editingTaskId) return;
    ev.preventDefault();
    ev.stopPropagation();

    const startY = ev.clientY;
    let dragActive = false;
    let currentTargetId = null;
    let currentPosition = 'before';

    const clearDropMarkers = () => {
      dom.todoList.querySelectorAll('.todo-item').forEach((el) => {
        el.classList.remove('is-drop-before', 'is-drop-after');
      });
    };

    const onPointerMove = (moveEv) => {
      if (!dragActive && Math.abs(moveEv.clientY - startY) < 4) return;
      if (!dragActive) {
        dragActive = true;
        itemEl.classList.add('is-task-dragging');
      }

      clearDropMarkers();
      currentTargetId = null;

      const siblings = Array.from(dom.todoList.querySelectorAll('.todo-item')).filter(
        (el) => el.dataset.taskId && el.dataset.taskId !== taskId
      );
      if (siblings.length === 0) return;

      let chosenEl = null;
      let chosenPos = 'before';

      for (const sibling of siblings) {
        const rect = sibling.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        if (moveEv.clientY < midY) {
          chosenEl = sibling;
          chosenPos = 'before';
          break;
        }
      }

      if (!chosenEl) {
        chosenEl = siblings[siblings.length - 1];
        chosenPos = 'after';
      }

      currentTargetId = chosenEl.dataset.taskId;
      currentPosition = chosenPos;
      chosenEl.classList.add(chosenPos === 'before' ? 'is-drop-before' : 'is-drop-after');
    };

    const finishDrag = () => {
      itemEl.classList.remove('is-task-dragging');
      clearDropMarkers();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);

      if (dragActive && currentTargetId) {
        reorderTaskRelative(taskId, currentTargetId, currentPosition);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
  }

  function renderTasks() {
    const total = state.tasks.length;
    const completed = state.tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    dom.todoSummaryText.textContent = `${pending} pending · ${completed} done`;
    dom.todoProgressFill.style.width = `${percent}%`;
    if (dom.todoPercentText) {
      dom.todoPercentText.textContent = `${percent}%`;
      dom.todoPercentText.classList.toggle('is-complete', total > 0 && percent === 100);
    }
    dom.todoClearCompleted.hidden = completed === 0;

    // Update active filter tab state
    dom.todoFilterTabs.forEach((btn) => {
      const isMatch = btn.dataset.todoFilter === state.todoFilter;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    });

    const visible = state.tasks.filter((task) => {
      if (state.todoFilter === 'pending') return !task.completed;
      if (state.todoFilter === 'completed') return task.completed;
      return true;
    });

    dom.todoList.textContent = '';

    if (visible.length === 0) {
      dom.todoEmpty.hidden = false;
      if (total === 0) {
        dom.todoEmptyText.textContent = 'No active missions yet.';
      } else if (state.todoFilter === 'pending') {
        dom.todoEmptyText.textContent = 'All missions completed.';
      } else {
        dom.todoEmptyText.textContent = 'No completed missions yet.';
      }
      return;
    }

    dom.todoEmpty.hidden = true;

    visible.forEach((task) => {
      const li = document.createElement('li');
      li.className = `todo-item${task.completed ? ' is-completed' : ''}`;
      li.dataset.taskId = task.id;

      const dragHandle = document.createElement('button');
      dragHandle.type = 'button';
      dragHandle.className = 'todo-drag-handle';
      dragHandle.title = 'Drag to reorder mission';
      dragHandle.setAttribute('aria-label', `Reorder "${task.text}"`);
      dragHandle.innerHTML =
        '<svg viewBox="0 0 12 16" fill="currentColor" aria-hidden="true" width="10" height="14"><circle cx="3.5" cy="3.5" r="1.15"/><circle cx="8.5" cy="3.5" r="1.15"/><circle cx="3.5" cy="8" r="1.15"/><circle cx="8.5" cy="8" r="1.15"/><circle cx="3.5" cy="12.5" r="1.15"/><circle cx="8.5" cy="12.5" r="1.15"/></svg>';
      dragHandle.addEventListener('pointerdown', (ev) => {
        startTaskReorderDrag(ev, task.id, li);
      });
      li.appendChild(dragHandle);

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'todo-checkbox';
      checkbox.checked = task.completed;
      checkbox.setAttribute('aria-label', `Mark "${task.text}" as ${task.completed ? 'pending' : 'completed'}`);
      checkbox.addEventListener('change', async () => {
        task.completed = checkbox.checked;
        await saveTasks();
        renderTasks();
      });

      li.appendChild(checkbox);

      if (state.editingTaskId === task.id) {
        const editInput = document.createElement('input');
        editInput.type = 'text';
        editInput.className = 'todo-edit-input';
        editInput.value = task.text;
        editInput.maxLength = 160;
        editInput.setAttribute('aria-label', 'Edit mission description');

        const commitEdit = async () => {
          const trimmed = editInput.value.trim();
          if (trimmed) {
            task.text = trimmed;
            await saveTasks();
          }
          state.editingTaskId = null;
          renderTasks();
        };

        editInput.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            commitEdit();
          } else if (ev.key === 'Escape') {
            state.editingTaskId = null;
            renderTasks();
          }
        });

        li.appendChild(editInput);

        const actions = document.createElement('div');
        actions.className = 'todo-item-actions';

        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'text-link-btn';
        saveBtn.textContent = 'Save';
        saveBtn.addEventListener('click', commitEdit);

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'text-link-btn';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.addEventListener('click', () => {
          state.editingTaskId = null;
          renderTasks();
        });

        actions.appendChild(saveBtn);
        actions.appendChild(cancelBtn);
        li.appendChild(actions);

        window.requestAnimationFrame(() => {
          editInput.focus();
          editInput.select();
        });
      } else {
        const textSpan = document.createElement('span');
        textSpan.className = 'todo-text';
        textSpan.textContent = task.text;
        li.appendChild(textSpan);

        const actions = document.createElement('div');
        actions.className = 'todo-item-actions';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'icon-btn icon-btn-xs';
        editBtn.title = 'Edit mission';
        editBtn.setAttribute('aria-label', `Edit "${task.text}"`);
        editBtn.innerHTML =
          '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true" class="icon-xs"><path d="M13.6 3.9l2.5 2.5L7 15.5H4.5V13l9.1-9.1Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
        editBtn.addEventListener('click', () => {
          state.editingTaskId = task.id;
          renderTasks();
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'icon-btn icon-btn-xs';
        deleteBtn.title = 'Delete mission';
        deleteBtn.setAttribute('aria-label', `Delete "${task.text}"`);
        deleteBtn.innerHTML =
          '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true" class="icon-xs"><path d="M5.5 6.5h9M8 6.5V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M7 6.5l.6 8.6a1 1 0 0 0 1 .9h2.8a1 1 0 0 0 1-.9l.6-8.6" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        deleteBtn.addEventListener('click', async () => {
          state.tasks = state.tasks.filter((t) => t.id !== task.id);
          await saveTasks();
          renderTasks();
        });

        actions.appendChild(editBtn);
        actions.appendChild(deleteBtn);
        li.appendChild(actions);
      }

      dom.todoList.appendChild(li);
    });
  }

  /* ========================================================================
     9. CATEGORIZED BOOKMARK MANAGER
     ======================================================================== */

  function normalizeUrl(rawUrl) {
    const trimmed = (rawUrl || '').trim();
    if (!trimmed) return null;
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(withProtocol);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null;
      }
      return parsed.href;
    } catch (_err) {
      return null;
    }
  }

  function extractHostname(urlStr) {
    try {
      return new URL(urlStr).hostname.replace(/^www\./, '');
    } catch (_err) {
      return urlStr;
    }
  }

  async function saveBookmarks() {
    await storage.set({ [STORAGE_KEYS.BOOKMARKS]: state.bookmarks });
  }

  function renderBookmarks() {
    dom.bookmarkTabs.forEach((btn) => {
      const isMatch = btn.dataset.category === state.activeCategory;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    });

    const filtered = state.bookmarks.filter((bm) => bm.category === state.activeCategory);
    dom.bookmarksCountMeta.textContent = `${filtered.length} ${filtered.length === 1 ? 'link' : 'links'}`;
    dom.bookmarksGrid.textContent = '';

    if (filtered.length === 0) {
      dom.bookmarksGrid.hidden = true;
      dom.emptyCategoryName.textContent = state.activeCategory;
      dom.bookmarksEmpty.hidden = false;
      return;
    }

    dom.bookmarksGrid.hidden = false;
    dom.bookmarksEmpty.hidden = true;

    filtered.forEach((bm) => {
      const card = document.createElement('div');
      card.className = 'bookmark-item';

      const link = document.createElement('a');
      link.className = 'bookmark-link';
      link.href = bm.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';

      const iconBox = document.createElement('div');
      iconBox.className = 'bookmark-icon-box';

      const fallbackLetter = (bm.name || '?').trim().charAt(0).toUpperCase();

      if (bm.customIcon && bm.customIcon.trim()) {
        iconBox.textContent = bm.customIcon.trim();
      } else {
        const host = extractHostname(bm.url);
        const img = document.createElement('img');
        img.alt = '';
        img.width = 18;
        img.height = 18;
        img.referrerPolicy = 'no-referrer';
        img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;
        img.addEventListener('error', () => {
          iconBox.textContent = fallbackLetter;
        });
        iconBox.appendChild(img);
      }

      const textWrap = document.createElement('div');
      textWrap.className = 'bookmark-text';

      const nameEl = document.createElement('span');
      nameEl.className = 'bookmark-name';
      nameEl.textContent = bm.name;

      const hostEl = document.createElement('span');
      hostEl.className = 'bookmark-host';
      hostEl.textContent = extractHostname(bm.url);

      textWrap.appendChild(nameEl);
      textWrap.appendChild(hostEl);

      link.appendChild(iconBox);
      link.appendChild(textWrap);
      card.appendChild(link);

      const actions = document.createElement('div');
      actions.className = 'bookmark-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'icon-btn icon-btn-xs';
      editBtn.title = 'Edit bookmark';
      editBtn.setAttribute('aria-label', `Edit bookmark ${bm.name}`);
      editBtn.innerHTML =
        '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true" class="icon-xs"><path d="M13.6 3.9l2.5 2.5L7 15.5H4.5V13l9.1-9.1Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
      editBtn.addEventListener('click', () => openBookmarkModal(bm));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'icon-btn icon-btn-xs';
      deleteBtn.title = 'Delete bookmark';
      deleteBtn.setAttribute('aria-label', `Delete bookmark ${bm.name}`);
      deleteBtn.innerHTML =
        '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true" class="icon-xs"><path d="M5.5 6.5h9M8 6.5V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M7 6.5l.6 8.6a1 1 0 0 0 1 .9h2.8a1 1 0 0 0 1-.9l.6-8.6" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      deleteBtn.addEventListener('click', async () => {
        state.bookmarks = state.bookmarks.filter((item) => item.id !== bm.id);
        await saveBookmarks();
        renderBookmarks();
      });

      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);
      card.appendChild(actions);

      dom.bookmarksGrid.appendChild(card);
    });
  }

  function openBookmarkModal(existing) {
    dom.bookmarkFormError.hidden = true;
    if (existing) {
      dom.bookmarkModalTitle.textContent = 'Edit Bookmark';
      dom.bookmarkEditId.value = existing.id;
      dom.bookmarkNameInput.value = existing.name;
      dom.bookmarkUrlInput.value = existing.url;
      dom.bookmarkCategorySelect.value = existing.category;
      dom.bookmarkIconInput.value = existing.customIcon || '';
      dom.bookmarkSaveBtn.textContent = 'Update Bookmark';
    } else {
      dom.bookmarkModalTitle.textContent = 'Add Bookmark';
      dom.bookmarkEditId.value = '';
      dom.bookmarkNameInput.value = '';
      dom.bookmarkUrlInput.value = '';
      dom.bookmarkCategorySelect.value = state.activeCategory;
      dom.bookmarkIconInput.value = '';
      dom.bookmarkSaveBtn.textContent = 'Save Bookmark';
    }
    openModal('bookmark-modal');
    dom.bookmarkNameInput.focus();
  }

  /* ========================================================================
     10. SETTINGS & MODALS
     ======================================================================== */

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) {
      el.hidden = false;
    }
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) {
      el.hidden = true;
    }
  }

  function applySettingsToUI() {
    document.body.dataset.intensity = state.settings.themeIntensity || 'balanced';
    applySearchEngineSelection(state.settings.searchEngine);

    const isLocked = Boolean(state.settings.layoutLocked);
    document.body.classList.toggle('is-layout-locked', isLocked);
    if (dom.layoutLockBtn) {
      dom.layoutLockBtn.classList.toggle('is-locked', isLocked);
      dom.layoutLockBtn.setAttribute('aria-pressed', String(isLocked));
      const actionLabel = isLocked
        ? 'Locked — click to unlock layout'
        : 'Unlocked — click to lock layout';
      dom.layoutLockBtn.title = actionLabel;
      dom.layoutLockBtn.setAttribute('aria-label', actionLabel);
    }
    if (dom.lockIconOpen) {
      dom.lockIconOpen.hidden = isLocked;
    }
    if (dom.lockIconClosed) {
      dom.lockIconClosed.hidden = !isLocked;
    }

    dom.settingWeatherLocation.value = state.settings.weatherLocation;
    dom.settingTempUnit.value = state.settings.tempUnit;
    dom.settingClockFormat.value = state.settings.clockFormat;
    dom.settingSearchEngine.value = state.settings.searchEngine;
    dom.settingThemeIntensity.value = state.settings.themeIntensity;
    dom.settingShowTimer.checked = Boolean(state.settings.showTimer);
    dom.settingTimerSound.checked = Boolean(state.settings.timerSound);
    dom.settingTimerNotifications.checked = Boolean(state.settings.timerNotifications);
    if (dom.settingLayoutLock) {
      dom.settingLayoutLock.checked = isLocked;
    }

    // Refresh formatted clock, ETA, and weather unit immediately
    state.lastRenderedSecond = -1;
    renderTimerControls();
    if (state.weatherCache) {
      renderWeather(state.weatherCache, null);
    }
  }

  async function persistSettings(patch) {
    state.settings = Object.assign({}, state.settings, patch);
    await storage.set({ [STORAGE_KEYS.SETTINGS]: state.settings });
    applySettingsToUI();
  }

  /* ========================================================================
     10B. MOVEABLE & ADJUSTABLE WIDGET LAYOUT ENGINE
     ======================================================================== */

  const WIDGET_IDS = Object.freeze([
    'clock',
    'greeting',
    'search',
    'quote',
    'bookmarks',
    'weather',
    'focus',
    'missions'
  ]);
  const WIDGET_SNAP_PX = 8;
  const WIDGET_MIN_BOUNDS = Object.freeze({
    clock: { minW: 210, minH: 256 },
    greeting: { minW: 240, minH: 56 },
    search: { minW: 280, minH: 68 },
    quote: { minW: 260, minH: 108 },
    bookmarks: { minW: 280, minH: 200 },
    weather: { minW: 245, minH: 184 },
    focus: { minW: 235, minH: 82 },
    missions: { minW: 255, minH: 240 }
  });

  function getDefaultWidgetLayout() {
    const viewportH = typeof window !== 'undefined' ? window.innerHeight : 760;
    const totalH = Math.max(664, Math.min(860, viewportH - 44));
    const topH = 296;
    const bookmarksY = topH + 18;
    const bookmarksH = Math.max(320, totalH - bookmarksY);
    const weatherH = 194;
    const focusY = weatherH + 14;
    const focusH = 88;
    const missionsY = focusY + focusH + 14;
    const missionsH = Math.max(348, totalH - missionsY);

    return {
      clock: { x: 0, y: 0, w: 21, h: topH, z: 1 },
      greeting: { x: 22.5, y: 0, w: 52, h: 68, z: 2 },
      search: { x: 22.5, y: 76, w: 52, h: 80, z: 3 },
      quote: { x: 22.5, y: 164, w: 52, h: 132, z: 4 },
      bookmarks: { x: 0, y: bookmarksY, w: 74.5, h: bookmarksH, z: 5 },
      weather: { x: 76, y: 0, w: 24, h: weatherH, z: 6 },
      focus: { x: 76, y: focusY, w: 24, h: focusH, z: 7 },
      missions: { x: 76, y: missionsY, w: 24, h: missionsH, z: 8 }
    };
  }

  function rectsOverlap(a, b) {
    const horizOverlap = a.x < b.x + b.w - 0.5 && a.x + a.w > b.x + 0.5;
    const vertOverlap = a.y < b.y + b.h - 4 && a.y + a.h > b.y + 4;
    return horizOverlap && vertOverlap;
  }

  function normalizeWidgetLayout(savedLayout) {
    const defaults = getDefaultWidgetLayout();
    const merged = {};
    const legacyHero =
      savedLayout &&
      savedLayout.hero &&
      !savedLayout.greeting &&
      !savedLayout.search &&
      !savedLayout.quote
        ? savedLayout.hero
        : null;

    for (const id of WIDGET_IDS) {
      const src = savedLayout && savedLayout[id];
      const def = defaults[id];
      if (
        src &&
        typeof src.x === 'number' &&
        typeof src.y === 'number' &&
        typeof src.w === 'number' &&
        typeof src.h === 'number'
      ) {
        const w = Math.min(100, Math.max(14, src.w));
        const x = Math.min(100 - w, Math.max(0, src.x));
        const y = Math.max(0, src.y);
        const minH = WIDGET_MIN_BOUNDS[id].minH;
        const h = Math.max(minH, src.h);
        const z = typeof src.z === 'number' ? src.z : def.z;
        merged[id] = { x, y, w, h, z };
      } else if (legacyHero && (id === 'greeting' || id === 'search' || id === 'quote')) {
        const w = Math.min(100, Math.max(20, legacyHero.w));
        const x = Math.min(100 - w, Math.max(0, legacyHero.x));
        const baseY = Math.max(0, legacyHero.y);
        const offsetY = id === 'greeting' ? 0 : id === 'search' ? 76 : 164;
        merged[id] = { x, y: baseY + offsetY, w, h: def.h, z: def.z };
      } else {
        merged[id] = Object.assign({}, def);
      }
    }

    // For existing users upgrading without a saved Focus widget, place it neatly near Mission Board without overlapping
    if (savedLayout && !savedLayout.focus && merged.missions) {
      const m = merged.missions;
      const focusH = defaults.focus.h;
      const others = WIDGET_IDS.filter((k) => k !== 'focus').map((k) => merged[k]);
      const candidates = [];

      if (m.y >= focusH + 10) {
        candidates.push({ x: m.x, y: m.y - focusH - 12, w: m.w, h: focusH, z: defaults.focus.z });
      }
      candidates.push({ x: m.x, y: m.y + m.h + 12, w: m.w, h: focusH, z: defaults.focus.z });

      const freeSlot = candidates.find((cand) => !others.some((other) => rectsOverlap(cand, other)));
      if (freeSlot) {
        merged.focus = freeSlot;
      }
    }

    return merged;
  }

  function isDesktopCanvasMode() {
    return window.innerWidth > 860;
  }

  function applyWidgetLayout() {
    if (!dom.dashboardCanvas || !state.widgetLayout) return;

    if (!isDesktopCanvasMode()) {
      dom.dashboardCanvas.style.minHeight = '';
      dom.widgets.forEach((el) => {
        el.style.left = '';
        el.style.top = '';
        el.style.width = '';
        el.style.height = '';
        el.style.minHeight = '';
        el.style.zIndex = '';
      });
      return;
    }

    let maxBottom = 0;
    dom.widgets.forEach((el) => {
      const id = el.dataset.widgetId;
      const rect = state.widgetLayout[id];
      if (!rect) return;

      el.style.left = `${rect.x.toFixed(3)}%`;
      el.style.top = `${Math.round(rect.y)}px`;
      el.style.width = `${rect.w.toFixed(3)}%`;
      el.style.zIndex = String(rect.z || 1);

      el.style.height = `${Math.round(rect.h)}px`;
      el.style.minHeight = '';

      const bottom = rect.y + rect.h;
      if (bottom > maxBottom) {
        maxBottom = bottom;
      }
    });

    const minCanvasH = Math.max(window.innerHeight - 44, maxBottom + 24);
    dom.dashboardCanvas.style.minHeight = `${Math.round(minCanvasH)}px`;
  }

  async function saveWidgetLayout() {
    if (!state.widgetLayout) return;
    await storage.set({ [STORAGE_KEYS.LAYOUT]: state.widgetLayout });
  }

  async function resetWidgetLayout() {
    state.widgetLayout = getDefaultWidgetLayout();
    applyWidgetLayout();
    await saveWidgetLayout();
  }

  function bringWidgetToFront(widgetId) {
    if (!state.widgetLayout || !state.widgetLayout[widgetId]) return;
    let maxZ = 1;
    for (const id of WIDGET_IDS) {
      if (state.widgetLayout[id] && state.widgetLayout[id].z > maxZ) {
        maxZ = state.widgetLayout[id].z;
      }
    }
    if (state.widgetLayout[widgetId].z < maxZ) {
      state.widgetLayout[widgetId].z = maxZ + 1;
    }
  }

  function isInteractiveTarget(target) {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(
      target.closest(
        'button, input, select, textarea, a, label, [role="tab"], .recent-searches, .bookmark-item, .todo-item, .widget-resize-handle, .widget-resize-right, .widget-resize-bottom'
      )
    );
  }

  function initWidgetInteractions() {
    dom.widgets.forEach((widgetEl) => {
      const widgetId = widgetEl.dataset.widgetId;
      if (!widgetId) return;

      // Dragging via handle OR non-interactive empty space of widget
      widgetEl.addEventListener('pointerdown', (ev) => {
        if (state.settings.layoutLocked) return;
        if (ev.button !== 0 || !isDesktopCanvasMode()) return;
        if (!state.widgetLayout || !state.widgetLayout[widgetId]) return;
        const onHandle = Boolean(ev.target.closest('.widget-drag-handle'));
        if (!onHandle && isInteractiveTarget(ev.target)) return;

        const canvasRect = dom.dashboardCanvas.getBoundingClientRect();
        if (canvasRect.width <= 0) return;

        ev.preventDefault();
        bringWidgetToFront(widgetId);
        const item = state.widgetLayout[widgetId];
        const startX = ev.clientX;
        const startY = ev.clientY;
        const origLeftPx = (item.x / 100) * canvasRect.width;
        const origTopPx = item.y;
        const widthPx = (item.w / 100) * canvasRect.width;
        let moved = false;

        widgetEl.classList.add('is-dragging');
        if (widgetEl.setPointerCapture) {
          try {
            widgetEl.setPointerCapture(ev.pointerId);
          } catch (_err) {
            // Ignore synthetic pointer capture error
          }
        }
        applyWidgetLayout();

        const onPointerMove = (moveEv) => {
          const dx = moveEv.clientX - startX;
          const dy = moveEv.clientY - startY;
          if (!moved && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
          moved = true;

          const rawLeft = Math.min(
            Math.max(0, origLeftPx + dx),
            Math.max(0, canvasRect.width - widthPx)
          );
          const rawTop = Math.max(0, origTopPx + dy);

          const snappedLeft = Math.round(rawLeft / WIDGET_SNAP_PX) * WIDGET_SNAP_PX;
          const snappedTop = Math.round(rawTop / WIDGET_SNAP_PX) * WIDGET_SNAP_PX;
          const clampedLeft = Math.min(Math.max(0, snappedLeft), Math.max(0, canvasRect.width - widthPx));

          item.x = (clampedLeft / canvasRect.width) * 100;
          item.y = snappedTop;
          applyWidgetLayout();
        };

        const finishDrag = () => {
          widgetEl.classList.remove('is-dragging');
          window.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', finishDrag);
          window.removeEventListener('pointercancel', finishDrag);
          if (moved) {
            saveWidgetLayout();
          }
        };

        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', finishDrag);
        window.addEventListener('pointercancel', finishDrag);
      });

      // Resizing via corner grip or right/bottom edges
      const resizeTriggers = widgetEl.querySelectorAll('[data-resize-dir]');
      resizeTriggers.forEach((handleEl) => {
        handleEl.addEventListener('pointerdown', (ev) => {
          if (state.settings.layoutLocked) return;
          if (ev.button !== 0 || !isDesktopCanvasMode()) return;
          if (!state.widgetLayout || !state.widgetLayout[widgetId]) return;
          ev.preventDefault();
          ev.stopPropagation();

          const dir = handleEl.dataset.resizeDir || 'se';
          const canvasRect = dom.dashboardCanvas.getBoundingClientRect();
          if (canvasRect.width <= 0) return;

          bringWidgetToFront(widgetId);
          const item = state.widgetLayout[widgetId];
          const bounds = WIDGET_MIN_BOUNDS[widgetId] || { minW: 220, minH: 180 };
          const startX = ev.clientX;
          const startY = ev.clientY;
          const origLeftPx = (item.x / 100) * canvasRect.width;
          const origWpx = (item.w / 100) * canvasRect.width;
          const origHpx = item.h;

          widgetEl.classList.add('is-resizing');
          if (handleEl.setPointerCapture) {
            try {
              handleEl.setPointerCapture(ev.pointerId);
            } catch (_err) {
              // Ignore synthetic pointer capture error
            }
          }
          applyWidgetLayout();

          const onPointerMove = (moveEv) => {
            const dx = moveEv.clientX - startX;
            const dy = moveEv.clientY - startY;

            if (dir.includes('e')) {
              const maxWpx = Math.max(bounds.minW, canvasRect.width - origLeftPx);
              const rawW = Math.min(maxWpx, Math.max(bounds.minW, origWpx + dx));
              const snappedW = Math.min(
                maxWpx,
                Math.max(bounds.minW, Math.round(rawW / WIDGET_SNAP_PX) * WIDGET_SNAP_PX)
              );
              item.w = (snappedW / canvasRect.width) * 100;
            }

            if (dir.includes('s')) {
              const rawH = Math.max(bounds.minH, origHpx + dy);
              item.h = Math.max(bounds.minH, Math.round(rawH / WIDGET_SNAP_PX) * WIDGET_SNAP_PX);
            }

            applyWidgetLayout();
          };

          const finishResize = () => {
            widgetEl.classList.remove('is-resizing');
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', finishResize);
            window.removeEventListener('pointercancel', finishResize);
            saveWidgetLayout();
          };

          window.addEventListener('pointermove', onPointerMove);
          window.addEventListener('pointerup', finishResize);
          window.addEventListener('pointercancel', finishResize);
        });
      });
    });

    window.addEventListener('resize', () => {
      applyWidgetLayout();
    });
  }

  /* ========================================================================
     11. EVENT BINDINGS & CROSS-TAB SYNCHRONIZATION
     ======================================================================== */

  function bindEvents() {
    // Quote refresh (strictly draws next unused quote)
    dom.nextQuoteBtn.addEventListener('click', () => {
      loadNextNarutoQuote();
    });

    // Timer controls & modal open/close (never changes clock size or overlaps sections)
    dom.timerToggleBtn.addEventListener('click', () => {
      openModal('timer-section');
      dom.timerToggleBtn.setAttribute('aria-expanded', 'true');
      if (dom.settingShowTimer) {
        dom.settingShowTimer.checked = true;
      }
    });
    dom.timerHideBtn.addEventListener('click', () => {
      closeModal('timer-section');
      dom.timerToggleBtn.setAttribute('aria-expanded', 'false');
      if (dom.settingShowTimer) {
        dom.settingShowTimer.checked = false;
      }
    });
    dom.timerStartBtn.addEventListener('click', startTimer);
    dom.timerPauseBtn.addEventListener('click', pauseTimer);
    dom.timerResumeBtn.addEventListener('click', resumeTimer);
    dom.timerResetBtn.addEventListener('click', resetTimer);
    dom.timerBannerDismiss.addEventListener('click', dismissTimerBanner);

    dom.timerHours.addEventListener('blur', () => sanitizeTimerInput(dom.timerHours, 99));
    dom.timerMinutes.addEventListener('blur', () => sanitizeTimerInput(dom.timerMinutes, 59));
    dom.timerSeconds.addEventListener('blur', () => sanitizeTimerInput(dom.timerSeconds, 59));

    [dom.timerHours, dom.timerMinutes, dom.timerSeconds].forEach((input) => {
      input.addEventListener('keydown', (ev) => {
        if (ev.key === '-' || ev.key === '+' || ev.key === 'e' || ev.key === 'E' || ev.key === '.') {
          ev.preventDefault();
          return;
        }
        if (ev.key === 'Enter') {
          ev.preventDefault();
          startTimer();
        }
      });
    });

    // Search engine
    dom.searchEngineSelect.addEventListener('change', () => {
      const selected = dom.searchEngineSelect.value;
      applySearchEngineSelection(selected);
    });

    dom.searchForm.addEventListener('submit', (ev) => {
      const query = dom.searchInput.value.trim();
      if (!query) {
        ev.preventDefault();
        dom.searchInput.focus();
        return;
      }
      const selectedEngine = dom.searchEngineSelect.value;
      applySearchEngineSelection(selectedEngine);
      saveRecentSearch(query, selectedEngine);
      dom.recentSearchesPanel.hidden = true;
    });

    dom.searchInput.addEventListener('focus', () => {
      if (state.recentSearches.length > 0) {
        renderRecentSearches();
        const shouldShow = dom.recentSearchesList.children.length > 0;
        dom.recentSearchesPanel.hidden = !shouldShow;
        if (dom.searchWidget) {
          dom.searchWidget.classList.toggle('has-open-popover', shouldShow);
        }
      }
    });

    dom.searchInput.addEventListener('input', () => {
      if (state.recentSearches.length > 0) {
        renderRecentSearches();
        const shouldShow = dom.recentSearchesList.children.length > 0;
        dom.recentSearchesPanel.hidden = !shouldShow;
        if (dom.searchWidget) {
          dom.searchWidget.classList.toggle('has-open-popover', shouldShow);
        }
      }
    });

    dom.searchInput.addEventListener('blur', () => {
      window.setTimeout(() => {
        dom.recentSearchesPanel.hidden = true;
        if (dom.searchWidget) {
          dom.searchWidget.classList.remove('has-open-popover');
        }
      }, 150);
    });

    dom.clearSearchesBtn.addEventListener('mousedown', async (ev) => {
      ev.preventDefault();
      state.recentSearches = [];
      await storage.set({ [STORAGE_KEYS.RECENT_SEARCHES]: [] });
      dom.recentSearchesPanel.hidden = true;
      if (dom.searchWidget) {
        dom.searchWidget.classList.remove('has-open-popover');
      }
    });

    // Weather manual refresh
    dom.weatherRefreshBtn.addEventListener('click', () => fetchWeather(true));

    // To-Do Mission Board
    dom.todoForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const text = dom.todoInput.value.trim();
      if (!text) return;
      state.tasks.unshift({
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        completed: false,
        createdAt: Date.now()
      });
      dom.todoInput.value = '';
      await saveTasks();
      renderTasks();
    });

    dom.todoFilterTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.todoFilter = btn.dataset.todoFilter || 'all';
        renderTasks();
      });
    });

    dom.todoClearCompleted.addEventListener('click', async () => {
      state.tasks = state.tasks.filter((t) => !t.completed);
      await saveTasks();
      renderTasks();
    });

    // Bookmarks
    dom.bookmarkTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.category;
        if (BOOKMARK_CATEGORIES.includes(cat)) {
          state.activeCategory = cat;
          renderBookmarks();
        }
      });
    });

    dom.addBookmarkBtn.addEventListener('click', () => openBookmarkModal(null));
    dom.emptyAddBookmarkBtn.addEventListener('click', () => openBookmarkModal(null));

    dom.bookmarkForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const name = dom.bookmarkNameInput.value.trim();
      const normalizedUrl = normalizeUrl(dom.bookmarkUrlInput.value);
      const category = dom.bookmarkCategorySelect.value;
      const customIcon = dom.bookmarkIconInput.value.trim().slice(0, 4);

      if (!name) {
        dom.bookmarkFormError.textContent = 'Enter a bookmark name.';
        dom.bookmarkFormError.hidden = false;
        return;
      }
      if (!normalizedUrl) {
        dom.bookmarkFormError.textContent = 'Enter a valid http:// or https:// URL.';
        dom.bookmarkFormError.hidden = false;
        return;
      }

      const editId = dom.bookmarkEditId.value;
      if (editId) {
        const idx = state.bookmarks.findIndex((b) => b.id === editId);
        if (idx !== -1) {
          state.bookmarks[idx] = {
            id: editId,
            name,
            url: normalizedUrl,
            category,
            customIcon
          };
        }
      } else {
        state.bookmarks.push({
          id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          url: normalizedUrl,
          category,
          customIcon
        });
      }

      state.activeCategory = category;
      await saveBookmarks();
      renderBookmarks();
      closeModal('bookmark-modal');
    });

    // Settings Modal (accessible via Alt+, keyboard shortcut)
    document.addEventListener('keydown', (ev) => {
      if (ev.altKey && ev.key === ',') {
        ev.preventDefault();
        dom.settingLocationStatus.hidden = true;
        openModal('settings-modal');
      }
    });

    dom.settingLocationApply.addEventListener('click', async () => {
      const nextLoc = dom.settingWeatherLocation.value.trim();
      if (!nextLoc) {
        dom.settingLocationStatus.textContent = 'Please enter a valid city or area name.';
        dom.settingLocationStatus.hidden = false;
        return;
      }
      dom.settingLocationStatus.textContent = 'Resolving location…';
      dom.settingLocationStatus.hidden = false;
      try {
        const coords = await geocodeLocation(nextLoc);
        state.weatherCoords = coords;
        state.hasSavedWeatherCoords = true;
        await storage.set({ [STORAGE_KEYS.WEATHER_COORDS]: coords });
        await persistSettings({ weatherLocation: coords.displayName });
        dom.settingLocationStatus.textContent = `Location set to ${coords.displayName}.`;
        await fetchWeather(true);
      } catch (err) {
        dom.settingLocationStatus.textContent = err.message || 'Location lookup failed.';
      }
    });

    dom.settingWeatherLocation.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        dom.settingLocationApply.click();
      }
    });

    dom.settingTempUnit.addEventListener('change', () => {
      persistSettings({ tempUnit: dom.settingTempUnit.value });
    });

    dom.settingClockFormat.addEventListener('change', () => {
      persistSettings({ clockFormat: dom.settingClockFormat.value });
    });

    dom.settingSearchEngine.addEventListener('change', () => {
      persistSettings({ searchEngine: dom.settingSearchEngine.value });
    });

    dom.settingThemeIntensity.addEventListener('change', () => {
      persistSettings({ themeIntensity: dom.settingThemeIntensity.value });
    });

    dom.settingShowTimer.addEventListener('change', () => {
      const shouldOpen = dom.settingShowTimer.checked;
      if (shouldOpen) {
        closeModal('settings-modal');
        openModal('timer-section');
      } else {
        closeModal('timer-section');
      }
      dom.timerToggleBtn.setAttribute('aria-expanded', String(shouldOpen));
    });

    dom.settingTimerSound.addEventListener('change', () => {
      persistSettings({ timerSound: dom.settingTimerSound.checked });
    });

    dom.testChimeBtn.addEventListener('click', () => {
      const prev = state.settings.timerSound;
      state.settings.timerSound = true;
      playAkatsukiChime();
      state.settings.timerSound = prev;
    });

    dom.settingTimerNotifications.addEventListener('change', async () => {
      const enabled = dom.settingTimerNotifications.checked;
      if (enabled && !IS_EXTENSION_ENV && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch (_err) {
          // Ignore denied permission
        }
      }
      await persistSettings({ timerNotifications: enabled });
    });

    if (dom.layoutLockBtn) {
      dom.layoutLockBtn.addEventListener('click', () => {
        persistSettings({ layoutLocked: !state.settings.layoutLocked });
      });
    }

    if (dom.settingLayoutLock) {
      dom.settingLayoutLock.addEventListener('change', () => {
        persistSettings({ layoutLocked: dom.settingLayoutLock.checked });
      });
    }

    dom.resetLayoutBtn.addEventListener('click', async () => {
      await resetWidgetLayout();
    });

    dom.resetDefaultsBtn.addEventListener('click', () => {
      openModal('confirm-reset-modal');
    });

    dom.confirmResetProceed.addEventListener('click', async () => {
      state.weatherCoords = Object.assign({}, DEFAULT_WEATHER_COORDS);
      await storage.set({ [STORAGE_KEYS.WEATHER_COORDS]: state.weatherCoords });
      await persistSettings(Object.assign({}, DEFAULT_SETTINGS));
      await resetWidgetLayout();
      closeModal('confirm-reset-modal');
      fetchWeather(true);
    });

    // Modal close buttons & backdrop click & Escape key
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (ev) => {
        if (ev.target === backdrop) {
          backdrop.hidden = true;
          if (backdrop.id === 'timer-section') {
            dom.timerToggleBtn.setAttribute('aria-expanded', 'false');
            if (dom.settingShowTimer) dom.settingShowTimer.checked = false;
          }
        }
      });
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop').forEach((modal) => {
          modal.hidden = true;
        });
        dom.timerToggleBtn.setAttribute('aria-expanded', 'false');
        if (dom.settingShowTimer) dom.settingShowTimer.checked = false;
      }
    });

    // Reconcile timer, focus stats, clock, and weather whenever tab becomes visible after background sleep
    document.addEventListener('visibilitychange', async () => {
      if (document.visibilityState !== 'visible') return;
      state.lastRenderedSecond = -1;
      const saved = await storage.get([STORAGE_KEYS.TIMER_STATE, STORAGE_KEYS.FOCUS_STATS]);
      if (saved[STORAGE_KEYS.FOCUS_STATS]) {
        state.focusStats = normalizeFocusStats(saved[STORAGE_KEYS.FOCUS_STATS]);
      }
      if (saved[STORAGE_KEYS.TIMER_STATE]) {
        state.timer = saved[STORAGE_KEYS.TIMER_STATE];
        if (state.timer.status === 'running' && typeof state.timer.endTime === 'number') {
          if (state.timer.endTime <= Date.now()) {
            await completeTimerFromClient();
          } else {
            scheduleLocalTimerTimeout(state.timer.endTime);
            renderTimerControls();
          }
        } else {
          renderTimerControls();
          if (state.timer.status === 'completed' && !state.timer.acknowledged) {
            showTimerCompletionUI(state.timer.completedAt);
          }
        }
      }
      renderFocusStats();
      fetchWeather(false);
    });

    // Cross-tab live sync in Extension mode
    if (IS_EXTENSION_ENV) {
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'local') return;
        if (changes[STORAGE_KEYS.FOCUS_STATS]) {
          state.focusStats = normalizeFocusStats(changes[STORAGE_KEYS.FOCUS_STATS].newValue);
          renderFocusStats();
        }
        if (changes[STORAGE_KEYS.TIMER_STATE]) {
          state.timer = changes[STORAGE_KEYS.TIMER_STATE].newValue || state.timer;
          if (state.timer.status === 'running' && typeof state.timer.endTime === 'number') {
            scheduleLocalTimerTimeout(state.timer.endTime);
          } else {
            clearLocalTimerTimeout();
          }
          renderTimerControls();
          renderFocusStats();
          if (state.timer.status === 'completed' && !state.timer.acknowledged) {
            showTimerCompletionUI(state.timer.completedAt);
          }
        }
        if (changes[STORAGE_KEYS.SETTINGS]) {
          state.settings = Object.assign({}, DEFAULT_SETTINGS, changes[STORAGE_KEYS.SETTINGS].newValue || {});
          applySettingsToUI();
        }
        if (changes[STORAGE_KEYS.TASKS]) {
          state.tasks = Array.isArray(changes[STORAGE_KEYS.TASKS].newValue)
            ? changes[STORAGE_KEYS.TASKS].newValue
            : [];
          renderTasks();
        }
        if (changes[STORAGE_KEYS.BOOKMARKS]) {
          state.bookmarks = Array.isArray(changes[STORAGE_KEYS.BOOKMARKS].newValue)
            ? changes[STORAGE_KEYS.BOOKMARKS].newValue
            : [];
          renderBookmarks();
        }
        if (changes[STORAGE_KEYS.LAYOUT]) {
          state.widgetLayout = normalizeWidgetLayout(changes[STORAGE_KEYS.LAYOUT].newValue);
          applyWidgetLayout();
        }
      });

      chrome.runtime.onMessage.addListener((msg) => {
        if (msg && msg.type === 'TIMER_COMPLETED') {
          storage.get([STORAGE_KEYS.TIMER_STATE, STORAGE_KEYS.FOCUS_STATS]).then((saved) => {
            if (saved[STORAGE_KEYS.FOCUS_STATS]) {
              state.focusStats = normalizeFocusStats(saved[STORAGE_KEYS.FOCUS_STATS]);
            }
            if (saved[STORAGE_KEYS.TIMER_STATE]) {
              state.timer = saved[STORAGE_KEYS.TIMER_STATE];
              renderTimerControls();
            }
            renderFocusStats();
            showTimerCompletionUI(msg.completedAt);
          });
        }
      });
    } else {
      const syncPreviewFromStorage = async () => {
        const saved = await storage.get([
          STORAGE_KEYS.TIMER_STATE,
          STORAGE_KEYS.FOCUS_STATS,
          STORAGE_KEYS.TASKS,
          STORAGE_KEYS.BOOKMARKS,
          STORAGE_KEYS.SETTINGS,
          STORAGE_KEYS.LAYOUT
        ]);
        if (saved[STORAGE_KEYS.FOCUS_STATS]) {
          state.focusStats = normalizeFocusStats(saved[STORAGE_KEYS.FOCUS_STATS]);
          renderFocusStats();
        }
        if (saved[STORAGE_KEYS.TIMER_STATE]) {
          state.timer = saved[STORAGE_KEYS.TIMER_STATE];
          if (state.timer.status === 'running' && typeof state.timer.endTime === 'number') {
            scheduleLocalTimerTimeout(state.timer.endTime);
          } else {
            clearLocalTimerTimeout();
          }
          renderTimerControls();
          renderFocusStats();
          if (state.timer.status === 'completed' && !state.timer.acknowledged) {
            showTimerCompletionUI(state.timer.completedAt);
          }
        }
        if (Array.isArray(saved[STORAGE_KEYS.TASKS])) {
          state.tasks = saved[STORAGE_KEYS.TASKS];
          renderTasks();
        }
        if (Array.isArray(saved[STORAGE_KEYS.BOOKMARKS])) {
          state.bookmarks = saved[STORAGE_KEYS.BOOKMARKS];
          renderBookmarks();
        }
        if (saved[STORAGE_KEYS.SETTINGS]) {
          state.settings = Object.assign({}, DEFAULT_SETTINGS, saved[STORAGE_KEYS.SETTINGS]);
          applySettingsToUI();
        }
        if (saved[STORAGE_KEYS.LAYOUT]) {
          state.widgetLayout = normalizeWidgetLayout(saved[STORAGE_KEYS.LAYOUT]);
          applyWidgetLayout();
        }
      };

      if (previewChannel) {
        previewChannel.addEventListener('message', (ev) => {
          if (ev.data && ev.data.type === 'STORAGE_UPDATED') {
            syncPreviewFromStorage();
          }
        });
      }

      window.addEventListener('storage', (ev) => {
        if (ev.key && ev.key.startsWith('akatsuki_')) {
          syncPreviewFromStorage();
        }
      });
    }
  }

  /* ========================================================================
     12. BOOTSTRAP DASHBOARD
     ======================================================================== */

  function cacheDom() {
    dom.dashboardCanvas = document.getElementById('dashboard-canvas');
    dom.widgets = Array.from(document.querySelectorAll('.dashboard-widget'));
    dom.searchWidget = document.querySelector('[data-widget-id="search"]');
    dom.layoutLockBtn = document.getElementById('layout-lock-btn');
    dom.lockIconOpen = document.getElementById('lock-icon-open');
    dom.lockIconClosed = document.getElementById('lock-icon-closed');

    dom.clockTicks = document.getElementById('clock-ticks');
    dom.handHour = document.getElementById('hand-hour');
    dom.handMinute = document.getElementById('hand-minute');
    dom.handSecond = document.getElementById('hand-second');
    dom.timerRingProgress = document.getElementById('timer-ring-progress');
    dom.timerNeedleGroup = document.getElementById('timer-needle-group');
    dom.digitalClock = document.getElementById('digital-clock');
    dom.dateDisplay = document.getElementById('current-date-display');

    dom.timerToggleWrap = document.getElementById('timer-toggle-wrap');
    dom.timerToggleBtn = document.getElementById('timer-toggle-btn');
    dom.timerToggleLabel = document.getElementById('timer-toggle-label');
    dom.timerSection = document.getElementById('timer-section');
    dom.timerHideBtn = document.getElementById('timer-hide-btn');
    dom.timerStatusText = document.getElementById('timer-status-text');
    dom.timerInputsRow = document.getElementById('timer-inputs-row');
    dom.timerHours = document.getElementById('timer-hours');
    dom.timerMinutes = document.getElementById('timer-minutes');
    dom.timerSeconds = document.getElementById('timer-seconds');
    dom.timerActiveDisplay = document.getElementById('timer-active-display');
    dom.timerRemaining = document.getElementById('timer-remaining');
    dom.timerCompletionEta = document.getElementById('timer-completion-eta');
    dom.timerError = document.getElementById('timer-error');
    dom.timerStartBtn = document.getElementById('timer-start-btn');
    dom.timerPauseBtn = document.getElementById('timer-pause-btn');
    dom.timerResumeBtn = document.getElementById('timer-resume-btn');
    dom.timerResetBtn = document.getElementById('timer-reset-btn');
    dom.timerBanner = document.getElementById('timer-banner');
    dom.timerBannerMessage = document.getElementById('timer-banner-message');
    dom.timerBannerDismiss = document.getElementById('timer-banner-dismiss');

    dom.greetingHeading = document.getElementById('greeting-heading');
    dom.narutoQuote = document.getElementById('naruto-quote');
    dom.quoteText = document.getElementById('quote-text');
    dom.quoteAuthor = document.getElementById('quote-author');
    dom.quoteSeries = document.getElementById('quote-series');
    dom.nextQuoteBtn = document.getElementById('next-quote-btn');

    dom.searchForm = document.getElementById('search-form');
    dom.searchInput = document.getElementById('search-input');
    dom.searchEngineSelect = document.getElementById('search-engine-select');
    dom.recentSearchesPanel = document.getElementById('recent-searches-panel');
    dom.recentSearchesList = document.getElementById('recent-searches-list');
    dom.clearSearchesBtn = document.getElementById('clear-searches-btn');

    dom.weatherLocationName = document.getElementById('weather-location-name');
    dom.weatherUpdated = document.getElementById('weather-updated');
    dom.weatherRefreshBtn = document.getElementById('weather-refresh-btn');
    dom.weatherErrorBanner = document.getElementById('weather-error-banner');
    dom.weatherTemp = document.getElementById('weather-temp');
    dom.weatherCondition = document.getElementById('weather-condition');
    dom.weatherIconSlot = document.getElementById('weather-icon-slot');
    dom.weatherFeelsLike = document.getElementById('weather-feels-like');
    dom.weatherHumidity = document.getElementById('weather-humidity');
    dom.weatherWind = document.getElementById('weather-wind');
    dom.weatherSunrise = document.getElementById('weather-sunrise');
    dom.weatherSunset = document.getElementById('weather-sunset');

    dom.focusTodayValue = document.getElementById('focus-today-value');
    dom.focusTodayMeta = document.getElementById('focus-today-meta');
    dom.focusStreakValue = document.getElementById('focus-streak-value');
    dom.focusStreakMeta = document.getElementById('focus-streak-meta');
    dom.focusFlameIcon = document.getElementById('focus-flame-icon');

    dom.todoSummaryText = document.getElementById('todo-summary-text');
    dom.todoProgressFill = document.getElementById('todo-progress-fill');
    dom.todoPercentText = document.getElementById('todo-percent-text');
    dom.todoForm = document.getElementById('todo-form');
    dom.todoInput = document.getElementById('todo-input');
    dom.todoFilterTabs = Array.from(document.querySelectorAll('[data-todo-filter]'));
    dom.todoClearCompleted = document.getElementById('todo-clear-completed');
    dom.todoList = document.getElementById('todo-list');
    dom.todoEmpty = document.getElementById('todo-empty');
    dom.todoEmptyText = document.getElementById('todo-empty-text');

    dom.bookmarkTabs = Array.from(document.querySelectorAll('#bookmark-tabs [data-category]'));
    dom.bookmarksCountMeta = document.getElementById('bookmarks-count-meta');
    dom.bookmarksGrid = document.getElementById('bookmarks-grid');
    dom.bookmarksEmpty = document.getElementById('bookmarks-empty');
    dom.emptyCategoryName = document.getElementById('empty-category-name');
    dom.addBookmarkBtn = document.getElementById('add-bookmark-btn');
    dom.emptyAddBookmarkBtn = document.getElementById('empty-add-bookmark-btn');

    dom.bookmarkModalTitle = document.getElementById('bookmark-modal-title');
    dom.bookmarkForm = document.getElementById('bookmark-form');
    dom.bookmarkEditId = document.getElementById('bookmark-edit-id');
    dom.bookmarkNameInput = document.getElementById('bookmark-name-input');
    dom.bookmarkUrlInput = document.getElementById('bookmark-url-input');
    dom.bookmarkCategorySelect = document.getElementById('bookmark-category-select');
    dom.bookmarkIconInput = document.getElementById('bookmark-icon-input');
    dom.bookmarkFormError = document.getElementById('bookmark-form-error');
    dom.bookmarkSaveBtn = document.getElementById('bookmark-save-btn');

    dom.settingWeatherLocation = document.getElementById('setting-weather-location');
    dom.settingLocationApply = document.getElementById('setting-location-apply');
    dom.settingLocationStatus = document.getElementById('setting-location-status');
    dom.settingTempUnit = document.getElementById('setting-temp-unit');
    dom.settingClockFormat = document.getElementById('setting-clock-format');
    dom.settingSearchEngine = document.getElementById('setting-search-engine');
    dom.settingThemeIntensity = document.getElementById('setting-theme-intensity');
    dom.settingShowTimer = document.getElementById('setting-show-timer');
    dom.settingTimerSound = document.getElementById('setting-timer-sound');
    dom.settingTimerNotifications = document.getElementById('setting-timer-notifications');
    dom.settingLayoutLock = document.getElementById('setting-layout-lock');
    dom.testChimeBtn = document.getElementById('test-chime-btn');
    dom.resetLayoutBtn = document.getElementById('reset-layout-btn');
    dom.resetDefaultsBtn = document.getElementById('reset-defaults-btn');
    dom.settingsDownloadZip = document.getElementById('settings-download-zip');
    dom.confirmResetProceed = document.getElementById('confirm-reset-proceed');
  }

  async function bootstrap() {
    cacheDom();
    buildClockTicks();
    initWidgetInteractions();
    bindEvents();

    if (IS_EXTENSION_ENV && dom.settingsDownloadZip) {
      dom.settingsDownloadZip.hidden = true;
    }

    // Start unique warm wish greeting & non-repeating quotation fetch immediately in parallel
    const greetingPromise = loadNextWarmGreeting();
    const quotePromise = loadNextNarutoQuote();

    // 1. Load persisted data in one read
    const saved = await storage.get([
      STORAGE_KEYS.SETTINGS,
      STORAGE_KEYS.BOOKMARKS,
      STORAGE_KEYS.TASKS,
      STORAGE_KEYS.TIMER_STATE,
      STORAGE_KEYS.FOCUS_STATS,
      STORAGE_KEYS.WEATHER_CACHE,
      STORAGE_KEYS.WEATHER_COORDS,
      STORAGE_KEYS.RECENT_SEARCHES,
      STORAGE_KEYS.LAYOUT
    ]);

    // Settings (merge with defaults without overwriting user preferences)
    state.settings = Object.assign({}, DEFAULT_SETTINGS, saved[STORAGE_KEYS.SETTINGS] || {});

    // Focus time & daily streak history
    state.focusStats = normalizeFocusStats(saved[STORAGE_KEYS.FOCUS_STATS]);

    // Widget positions & sizes
    state.widgetLayout = normalizeWidgetLayout(saved[STORAGE_KEYS.LAYOUT]);

    // Bookmarks (seed minimal defaults ONLY on first-ever load)
    if (Array.isArray(saved[STORAGE_KEYS.BOOKMARKS])) {
      state.bookmarks = saved[STORAGE_KEYS.BOOKMARKS];
    } else {
      state.bookmarks = DEFAULT_BOOKMARKS.map((b) => Object.assign({}, b));
      await storage.set({ [STORAGE_KEYS.BOOKMARKS]: state.bookmarks });
    }

    // Tasks
    state.tasks = Array.isArray(saved[STORAGE_KEYS.TASKS]) ? saved[STORAGE_KEYS.TASKS] : [];

    // Recent searches
    state.recentSearches = Array.isArray(saved[STORAGE_KEYS.RECENT_SEARCHES])
      ? saved[STORAGE_KEYS.RECENT_SEARCHES]
      : [];

    // Weather coordinates & cache
    if (saved[STORAGE_KEYS.WEATHER_COORDS] && saved[STORAGE_KEYS.WEATHER_COORDS].latitude) {
      state.weatherCoords = saved[STORAGE_KEYS.WEATHER_COORDS];
      state.hasSavedWeatherCoords = true;
    } else {
      state.weatherCoords = Object.assign({}, DEFAULT_WEATHER_COORDS);
      state.hasSavedWeatherCoords = false;
    }
    if (saved[STORAGE_KEYS.WEATHER_CACHE]) {
      state.weatherCache = saved[STORAGE_KEYS.WEATHER_CACHE];
      renderWeather(state.weatherCache, null);
    }

    // Timer state restoration
    if (saved[STORAGE_KEYS.TIMER_STATE]) {
      state.timer = saved[STORAGE_KEYS.TIMER_STATE];
      if (state.timer.status === 'running' && typeof state.timer.endTime === 'number') {
        if (state.timer.endTime <= Date.now()) {
          await completeTimerFromClient();
        } else {
          scheduleLocalTimerTimeout(state.timer.endTime);
          if (IS_EXTENSION_ENV) {
            syncAlarmWithBackground('TIMER_SET_ALARM', { endTime: state.timer.endTime });
          }
        }
      } else if (state.timer.status === 'completed' && !state.timer.acknowledged) {
        showTimerCompletionUI(state.timer.completedAt);
      }
    }

    // Apply all UI views
    applySettingsToUI();
    applyWidgetLayout();
    renderBookmarks();
    renderTasks();
    renderTimerControls();
    renderFocusStats();

    // Start real-time analog/digital clock & countdown ring loop
    window.requestAnimationFrame(tickClocksAndTimer);

    // Ensure initial warm greeting and quote settled, then refresh weather
    await Promise.all([greetingPromise, quotePromise]);
    fetchWeather(false);

    // Periodic 20-minute weather auto-refresh
    state.weatherInterval = window.setInterval(() => {
      fetchWeather(true);
    }, WEATHER_REFRESH_MS);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
