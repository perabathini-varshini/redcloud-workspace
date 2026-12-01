/**
 * AKATSUKI — The Shinobi Dashboard
 * Manifest V3 Background Service Worker
 *
 * Responsibilities:
 * 1. Centralized, serialized non-repeating Naruto quotation selector
 *    (prevents duplicates even when multiple new tabs open simultaneously).
 * 2. Persistent countdown timer completion via chrome.alarms & chrome.notifications.
 * 3. Safe first-time initialization without overwriting existing user data on updates.
 */

/* global chrome, importScripts, AKATSUKI_QUOTES */

importScripts('quotes.js');

const TIMEZONE = 'Asia/Kolkata';
const TIMER_ALARM_NAME = 'akatsuki_timer_complete';
const STORAGE_KEYS = Object.freeze({
  SETTINGS: 'akatsuki_settings',
  QUOTE_STATE: 'akatsuki_quote_state',
  TIMER_STATE: 'akatsuki_timer_state',
  FOCUS_STATS: 'akatsuki_focus_stats'
});

const istDayKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

function shiftDayKey(dayKey, deltaDays) {
  const parts = dayKey.split('-').map(Number);
  const utcDate = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + deltaDays));
  const y = utcDate.getUTCFullYear();
  const m = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utcDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function computeBestStreakFromDaily(dailyMs, todayKey, prevBest) {
  let streak = 0;
  let cursor = todayKey;
  while ((dailyMs[cursor] || 0) >= 1000) {
    streak += 1;
    cursor = shiftDayKey(cursor, -1);
  }
  return Math.max(prevBest || 0, streak);
}

async function recordFocusSegmentFromWorker(timer, endEpochMs) {
  const segStart =
    typeof timer.segmentStartedAt === 'number'
      ? timer.segmentStartedAt
      : typeof timer.startedAt === 'number'
        ? timer.startedAt
        : null;
  if (segStart === null) return;

  const elapsedMs = Math.max(0, Math.min(endEpochMs, timer.endTime || endEpochMs) - segStart);
  if (elapsedMs < 1000) return;

  const sessionKey = String(timer.sessionId || timer.startedAt || segStart);
  const segmentKey = `${sessionKey}-seg-${segStart}`;
  const dayKey = istDayKeyFormatter.format(new Date(endEpochMs));

  const stored = await chrome.storage.local.get(STORAGE_KEYS.FOCUS_STATS);
  const raw = stored[STORAGE_KEYS.FOCUS_STATS] || {};
  const dailyMs = Object.assign({}, raw.dailyMs || {});
  const dailySessions = Object.assign({}, raw.dailySessions || {});
  const recordedSegments = Array.isArray(raw.recordedSegments) ? raw.recordedSegments.slice(-60) : [];
  const recordedSessions = Array.isArray(raw.recordedSessions) ? raw.recordedSessions.slice(-60) : [];

  if (recordedSegments.includes(segmentKey)) {
    return;
  }

  dailyMs[dayKey] = (dailyMs[dayKey] || 0) + elapsedMs;
  recordedSegments.push(segmentKey);

  if (!recordedSessions.includes(sessionKey)) {
    dailySessions[dayKey] = (dailySessions[dayKey] || 0) + 1;
    recordedSessions.push(sessionKey);
  }

  // Prune entries older than 400 days to keep storage compact
  const cutoffKey = shiftDayKey(dayKey, -400);
  for (const key of Object.keys(dailyMs)) {
    if (key < cutoffKey) {
      delete dailyMs[key];
      delete dailySessions[key];
    }
  }

  const bestStreak = computeBestStreakFromDaily(dailyMs, dayKey, raw.bestStreak || 0);

  await chrome.storage.local.set({
    [STORAGE_KEYS.FOCUS_STATS]: {
      dailyMs,
      dailySessions,
      bestStreak,
      recordedSegments: recordedSegments.slice(-60),
      recordedSessions: recordedSessions.slice(-60)
    }
  });
}

const DEFAULT_SETTINGS = Object.freeze({
  weatherLocation: 'BHEL, Hyderabad',
  tempUnit: 'C',
  searchEngine: 'google',
  timerSound: true,
  timerNotifications: true,
  clockFormat: '12',
  themeIntensity: 'balanced'
});

// In-memory promise queues to guarantee strictly atomic quote pops and single-fire timer completions
let quoteQueueLock = Promise.resolve();
let timerCompletionLock = Promise.resolve();

/**
 * Fisher-Yates unbiased shuffle.
 * @param {string[]} items
 * @returns {string[]}
 */
function shuffleIds(items) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Build a fresh shuffled queue of all quote IDs, ensuring the first pick does
 * not immediately match lastQuoteId across cycle boundaries.
 * @param {string|null} lastQuoteId
 * @returns {string[]}
 */
function createFreshQuotePool(lastQuoteId) {
  const allIds = AKATSUKI_QUOTES.map((q) => q.id);
  const shuffled = shuffleIds(allIds);
  if (lastQuoteId && shuffled.length > 1 && shuffled[0] === lastQuoteId) {
    const swapIdx = 1 + Math.floor(Math.random() * (shuffled.length - 1));
    const tmp = shuffled[0];
    shuffled[0] = shuffled[swapIdx];
    shuffled[swapIdx] = tmp;
  }
  return shuffled;
}

/**
 * Atomically selects the next unused Naruto quotation and persists updated state.
 */
function getNextUniqueQuote() {
  const task = quoteQueueLock.then(async () => {
    const validIdSet = new Set(AKATSUKI_QUOTES.map((q) => q.id));
    const stored = await chrome.storage.local.get(STORAGE_KEYS.QUOTE_STATE);
    const prev = stored[STORAGE_KEYS.QUOTE_STATE] || {
      unusedIds: [],
      history: [],
      lastQuoteId: null,
      cycle: 0
    };

    // Filter valid IDs and deduplicate in case storage was ever externally edited
    let unusedIds = Array.isArray(prev.unusedIds)
      ? Array.from(new Set(prev.unusedIds.filter((id) => validIdSet.has(id))))
      : [];
    let history = Array.isArray(prev.history) ? prev.history.slice(-200) : [];
    let cycle = typeof prev.cycle === 'number' && prev.cycle >= 0 ? prev.cycle : 0;
    const lastQuoteId = prev.lastQuoteId || null;

    if (unusedIds.length === 0) {
      unusedIds = createFreshQuotePool(lastQuoteId);
      cycle += 1;
    }

    const selectedId = unusedIds.shift();
    history.push(selectedId);

    const nextState = {
      unusedIds,
      history,
      lastQuoteId: selectedId,
      cycle
    };

    await chrome.storage.local.set({ [STORAGE_KEYS.QUOTE_STATE]: nextState });

    const quote =
      AKATSUKI_QUOTES.find((q) => q.id === selectedId) || AKATSUKI_QUOTES[0];

    return {
      quote,
      remainingInCycle: unusedIds.length,
      totalQuotes: AKATSUKI_QUOTES.length,
      cycle
    };
  });

  // Ensure queue never gets permanently poisoned if a storage error occurs
  quoteQueueLock = task.catch(() => {});
  return task;
}

/**
 * Schedule or reschedule the persistent Chrome alarm for timer completion.
 * @param {number} endTime Epoch timestamp in ms
 */
async function scheduleTimerAlarm(endTime) {
  await chrome.alarms.clear(TIMER_ALARM_NAME);
  if (typeof endTime !== 'number' || Number.isNaN(endTime)) {
    return;
  }
  if (endTime <= Date.now()) {
    await handleTimerCompletion();
    return;
  }
  await chrome.alarms.create(TIMER_ALARM_NAME, { when: endTime });
}

/**
 * Clear active timer alarm.
 */
async function clearTimerAlarm() {
  await chrome.alarms.clear(TIMER_ALARM_NAME);
}

/**
 * Serialized timer completion handler: prevents duplicate notifications if
 * chrome.alarms and an active dashboard tab trigger simultaneously.
 */
function handleTimerCompletion() {
  const task = timerCompletionLock.then(async () => {
    const data = await chrome.storage.local.get([
      STORAGE_KEYS.TIMER_STATE,
      STORAGE_KEYS.SETTINGS
    ]);

    const timer = data[STORAGE_KEYS.TIMER_STATE];
    const settings = Object.assign({}, DEFAULT_SETTINGS, data[STORAGE_KEYS.SETTINGS] || {});

    if (!timer || timer.status !== 'running') {
      return;
    }

    // Guard against premature firing (reschedule if more than 1.5s remain)
    if (typeof timer.endTime === 'number' && timer.endTime - Date.now() > 1500) {
      await chrome.alarms.clear(TIMER_ALARM_NAME);
      await chrome.alarms.create(TIMER_ALARM_NAME, { when: timer.endTime });
      return;
    }

    await chrome.alarms.clear(TIMER_ALARM_NAME);

    const completedAt = Date.now();
    await recordFocusSegmentFromWorker(timer, completedAt);

    const completedState = {
      status: 'completed',
      initialDurationMs: timer.initialDurationMs || 0,
      remainingMs: 0,
      startedAt: timer.startedAt || null,
      segmentStartedAt: null,
      sessionId: timer.sessionId || null,
      endTime: timer.endTime || completedAt,
      completedAt,
      acknowledged: false
    };

    await chrome.storage.local.set({ [STORAGE_KEYS.TIMER_STATE]: completedState });

    if (settings.timerNotifications !== false && chrome.notifications) {
      try {
        const iconUrl =
          chrome.runtime && typeof chrome.runtime.getURL === 'function'
            ? chrome.runtime.getURL('assets/icons/icon-128.png')
            : 'assets/icons/icon-128.png';

        chrome.notifications.create(
          `akatsuki-timer-${completedAt}`,
          {
            type: 'basic',
            iconUrl,
            title: 'AKATSUKI TIMER COMPLETE',
            message: 'Your countdown has ended.',
            priority: 2,
            requireInteraction: true
          },
          () => {
            // Read lastError safely so blocked OS notifications never surface as uncaught runtime errors
            void (chrome.runtime && chrome.runtime.lastError);
          }
        );
      } catch (_err) {
        // Notifications may be blocked by OS or browser settings; dashboard handles fallback.
      }
    }

    // Notify any open Akatsuki New Tab pages immediately
    try {
      await chrome.runtime.sendMessage({
        type: 'TIMER_COMPLETED',
        completedAt
      });
    } catch (_err) {
      // No open dashboard tabs listening — storage state will show completion when reopened.
    }
  });

  timerCompletionLock = task.catch(() => {});
  return task;
}

/**
 * Restore running timer alarm if service worker wakes up or browser starts.
 */
async function reconcileTimerOnStartup() {
  try {
    const data = await chrome.storage.local.get(STORAGE_KEYS.TIMER_STATE);
    const timer = data[STORAGE_KEYS.TIMER_STATE];
    if (!timer || timer.status !== 'running' || typeof timer.endTime !== 'number') {
      return;
    }
    if (timer.endTime <= Date.now()) {
      await handleTimerCompletion();
    } else {
      await scheduleTimerAlarm(timer.endTime);
    }
  } catch (_err) {
    // Ignore transient startup storage errors
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  try {
    const existing = await chrome.storage.local.get([
      STORAGE_KEYS.QUOTE_STATE,
      STORAGE_KEYS.SETTINGS
    ]);

    const toWrite = {};
    if (!existing[STORAGE_KEYS.QUOTE_STATE]) {
      toWrite[STORAGE_KEYS.QUOTE_STATE] = {
        unusedIds: createFreshQuotePool(null),
        history: [],
        lastQuoteId: null,
        cycle: 1
      };
    }
    if (!existing[STORAGE_KEYS.SETTINGS]) {
      toWrite[STORAGE_KEYS.SETTINGS] = Object.assign({}, DEFAULT_SETTINGS);
    }

    if (Object.keys(toWrite).length > 0) {
      await chrome.storage.local.set(toWrite);
    }

    await reconcileTimerOnStartup();
  } catch (_err) {
    // Preserve stability on install/update
  }
});

chrome.runtime.onStartup.addListener(() => {
  reconcileTimerOnStartup();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm && alarm.name === TIMER_ALARM_NAME) {
    handleTimerCompletion();
  }
});

chrome.notifications.onClicked.addListener((notificationId) => {
  if (notificationId && notificationId.startsWith('akatsuki-timer-')) {
    chrome.notifications.clear(notificationId);
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message.type !== 'string') {
    return false;
  }

  if (message.type === 'GET_NEXT_QUOTE') {
    getNextUniqueQuote()
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  if (message.type === 'TIMER_SET_ALARM') {
    scheduleTimerAlarm(message.endTime)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  if (message.type === 'TIMER_CLEAR_ALARM') {
    clearTimerAlarm()
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  if (message.type === 'TIMER_FORCE_COMPLETE') {
    handleTimerCompletion()
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  return false;
});
