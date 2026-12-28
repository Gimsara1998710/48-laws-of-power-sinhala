// LocalStorage-backed state store with pub/sub notifications
const STORAGE_KEY = 'laws48_si_state_v1';

const DEFAULT_STATE = {
  theme: 'light',
  fontSize: 'md',
  readingWidth: 'normal',
  bookmarks: [],           // [{ chapterId, topicId?, titleSi, chapterNum, addedAt }]
  completedTopics: [],     // ['law-01-judgment', ...]
  completedChapters: [],   // ['law-01', ...]
  recent: [],              // [{ chapterId, topicId?, titleSi, chapterNum, visitedAt }]
  lastVisited: null,       // { chapterId, topicId?, titleSi, chapterNum, visitedAt }
  quizResults: {},         // { [chapterId]: { correct, total, updatedAt } }
  readingMinutes: 0,
  streakDays: [],          // ['2026-12-23', ...]
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_STATE, ...parsed };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

let state = loadState();
const listeners = new Set();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
  listeners.forEach((fn) => fn(state));
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const store = {
  get: () => state,
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  setPreference(key, value) {
    if (!['theme', 'fontSize', 'readingWidth'].includes(key)) return;
    state = { ...state, [key]: value };
    this.applyPreferences();
    persist();
  },

  applyPreferences() {
    const html = document.documentElement;
    html.setAttribute('data-theme', state.theme || 'light');
    html.setAttribute('data-font-size', state.fontSize || 'md');
    html.setAttribute('data-reading-width', state.readingWidth || 'normal');
  },

  isBookmarked(chapterId, topicId = null) {
    return state.bookmarks.some(
      (b) => b.chapterId === chapterId && (b.topicId || null) === (topicId || null)
    );
  },

  toggleBookmark({ chapterId, topicId = null, titleSi, chapterNum }) {
    const exists = this.isBookmarked(chapterId, topicId);
    const bookmarks = exists
      ? state.bookmarks.filter(
          (b) => !(b.chapterId === chapterId && (b.topicId || null) === (topicId || null))
        )
      : [
          { chapterId, topicId, titleSi, chapterNum, addedAt: Date.now() },
          ...state.bookmarks,
        ];
    state = { ...state, bookmarks };
    persist();
    return !exists;
  },

  isTopicCompleted(topicId) {
    return state.completedTopics.includes(topicId);
  },

  toggleTopicCompleted(topicId) {
    const exists = state.completedTopics.includes(topicId);
    const completedTopics = exists
      ? state.completedTopics.filter((id) => id !== topicId)
      : [...state.completedTopics, topicId];
    state = { ...state, completedTopics };
    this.touchStreak();
    persist();
    return !exists;
  },

  isChapterCompleted(chapterId) {
    return state.completedChapters.includes(chapterId);
  },

  toggleChapterCompleted(chapterId, topicIds = []) {
    const exists = state.completedChapters.includes(chapterId);
    let completedChapters;
    let completedTopics = new Set(state.completedTopics);

    if (exists) {
      completedChapters = state.completedChapters.filter((id) => id !== chapterId);
      topicIds.forEach((id) => completedTopics.delete(id));
    } else {
      completedChapters = [...state.completedChapters, chapterId];
      topicIds.forEach((id) => completedTopics.add(id));
    }

    state = {
      ...state,
      completedChapters,
      completedTopics: [...completedTopics],
    };
    this.touchStreak();
    persist();
    return !exists;
  },

  recordVisit({ chapterId, topicId = null, titleSi, chapterNum }) {
    const entry = { chapterId, topicId, titleSi, chapterNum, visitedAt: Date.now() };
    const filtered = state.recent.filter((r) => r.chapterId !== chapterId);
    state = {
      ...state,
      lastVisited: entry,
      recent: [entry, ...filtered].slice(0, 12),
    };
    this.touchStreak();
    persist();
  },

  touchStreak() {
    const today = todayKey();
    if (!state.streakDays.includes(today)) {
      state = { ...state, streakDays: [...state.streakDays, today].slice(-90) };
    }
  },

  addReadingMinute() {
    state = { ...state, readingMinutes: (state.readingMinutes || 0) + 1 };
    persist();
  },

  saveQuizResult(chapterId, correct, total) {
    state = {
      ...state,
      quizResults: {
        ...state.quizResults,
        [chapterId]: { correct, total, updatedAt: Date.now() },
      },
    };
    this.touchStreak();
    persist();
  },

  exportData() {
    return JSON.stringify(state, null, 2);
  },

  resetProgress() {
    state = {
      ...DEFAULT_STATE,
      theme: state.theme,
      fontSize: state.fontSize,
      readingWidth: state.readingWidth,
    };
    persist();
  },
};
