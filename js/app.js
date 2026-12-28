import { escapeHtml, formatKindLabel, getBookIndex, getChapter, getChapterLabel, getSearchIndex, highlightText } from './data.js';
import { hydrateIcons, icon } from './icons.js';
import { chapterUrl, navigate, parseRoute } from './router.js';
import { store } from './store.js';
import { renderBookmarks } from './views/bookmarks.js';
import { renderChapter } from './views/chapter.js';
import { renderGlossary } from './views/glossary.js';
import { renderHome } from './views/home.js';
import { buildSnippet, renderSearch, searchEntries } from './views/search.js';
import { renderStats } from './views/stats.js';

let bookIndex = null;
let searchIndex = null;
const expandedChapters = new Set();

const mainEl = document.getElementById('main-content');
const sidebarEl = document.getElementById('sidebar');
const sidebarChaptersEl = document.getElementById('sidebar-chapters');
const sidebarBackdrop = document.getElementById('sidebar-backdrop');
const progressFill = document.getElementById('reading-progress-fill');
const backToTopBtn = document.getElementById('back-to-top');
const toastRegion = document.getElementById('toast-region');
const searchModal = document.getElementById('search-modal');
const searchModalInput = document.getElementById('search-modal-input');
const searchModalResults = document.getElementById('search-modal-results');
const settingsBtn = document.getElementById('reader-settings-btn');
const settingsPopover = document.getElementById('reader-settings-popover');

function showToast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  toastRegion.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 220ms ease';
    setTimeout(() => el.remove(), 240);
  }, 2400);
}

function isMobile() {
  return window.innerWidth <= 860;
}

function openMobileSidebar() {
  document.body.classList.add('sidebar-open');
  sidebarBackdrop.hidden = false;
  document.getElementById('sidebar-toggle').setAttribute('aria-expanded', 'true');
}

function closeMobileSidebar() {
  document.body.classList.remove('sidebar-open');
  sidebarBackdrop.hidden = true;
  document.getElementById('sidebar-toggle').setAttribute('aria-expanded', 'false');
}

function updatePreferenceUI() {
  const st = store.get();
  document.getElementById('theme-icon').innerHTML = icon(st.theme === 'dark' ? 'sun' : 'moon', 18);
  settingsPopover.querySelectorAll('[data-font-btn]').forEach((b) =>
    b.classList.toggle('active', b.dataset.fontBtn === st.fontSize)
  );
  settingsPopover.querySelectorAll('[data-width-btn]').forEach((b) =>
    b.classList.toggle('active', b.dataset.widthBtn === st.readingWidth)
  );
  settingsPopover.querySelectorAll('[data-theme-btn]').forEach((b) =>
    b.classList.toggle('active', b.dataset.themeBtn === st.theme)
  );
}

function refreshSidebar(filterQuery = null) {
  if (!bookIndex) return;
  const st = store.get();
  const route = parseRoute();
  const q = (filterQuery !== null ? filterQuery : document.getElementById('sidebar-filter').value || '')
    .trim()
    .toLowerCase();

  const chapters = bookIndex.chapters || [];
  const doneCount = st.completedChapters.length;
  const pct = chapters.length ? Math.round((doneCount / chapters.length) * 100) : 0;

  document.getElementById('sidebar-count').textContent = `${doneCount} / ${chapters.length}`;
  document.getElementById('sidebar-progress-pct').textContent = `${pct}%`;
  document.getElementById('sidebar-progress-fill').style.width = `${pct}%`;

  if (route.name === 'chapter' && route.chapterId) {
    expandedChapters.add(route.chapterId);
  }

  const filtered = chapters.filter((ch) => {
    if (!q) return true;
    return (
      String(ch.number).includes(q) ||
      (ch.titleSi || '').toLowerCase().includes(q) ||
      (ch.titleEn || '').toLowerCase().includes(q)
    );
  });

  sidebarChaptersEl.innerHTML = filtered.map((ch) => {
    const isActiveCh = route.name === 'chapter' && route.chapterId === ch.id;
    const isOpen = expandedChapters.has(ch.id);
    const isDone = st.completedChapters.includes(ch.id);
    const numLabel = ch.number === 0 ? 'පෙ' : String(ch.number).padStart(2, '0');

    return `
      <div class="ch-group">
        <div class="ch-row ${isActiveCh ? 'active' : ''}">
          <a href="${chapterUrl(ch.id)}" class="ch-link">
            <span class="ch-num ${isDone ? 'done' : ''}">${isDone ? icon('check', 12) : numLabel}</span>
            <span class="ch-title-text">${escapeHtml(ch.titleSi)}</span>
          </a>
          <button type="button" class="ch-expand-btn" data-expand-ch="${escapeHtml(ch.id)}" aria-expanded="${isOpen}" aria-label="මාතෘකා පෙන්වන්න / සඟවන්න">
            ${icon('chevronRight', 15)}
          </button>
        </div>
        <div class="ch-topics ${isOpen ? 'open' : ''}">
          ${(ch.topics || []).map((t) => {
            const isActiveT = isActiveCh && route.topicId === t.id;
            const isTDone = st.completedTopics.includes(t.id);
            return `
              <a href="${chapterUrl(ch.id, t.id)}" class="ch-topic-link ${isActiveT ? 'active' : ''} ${isTDone ? 'completed' : ''}">
                <span class="ch-topic-dot" aria-hidden="true"></span>
                <span><strong>${escapeHtml(t.number)}</strong> ${escapeHtml(t.titleSi)}</span>
              </a>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }).join('');

  sidebarChaptersEl.querySelectorAll('[data-expand-ch]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const cid = btn.dataset.expandCh;
      if (expandedChapters.has(cid)) expandedChapters.delete(cid);
      else expandedChapters.add(cid);
      refreshSidebar();
    });
  });

  // Update nav active pills
  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.classList.toggle('active', el.dataset.nav === route.name);
  });
}

async function handleRoute() {
  if (!bookIndex) return;
  const route = parseRoute();
  if (isMobile()) closeMobileSidebar();
  settingsPopover.hidden = true;
  settingsBtn.setAttribute('aria-expanded', 'false');

  try {
    if (route.name === 'home') {
      document.title = 'බලයේ නීති 48 — සිංහල ඩිජිටල් අධ්‍යයන පුස්තකාලය';
      renderHome(bookIndex, mainEl);
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else if (route.name === 'chapter') {
      mainEl.innerHTML = `<div class="loading-state"><div class="spinner"></div><p>පරිච්ඡේදය පූරණය වෙමින් පවතී...</p></div>`;
      const ch = await getChapter(route.chapterId);
      renderChapter(bookIndex, ch, route.topicId, mainEl, { showToast, refreshSidebar });
    } else if (route.name === 'search') {
      document.title = 'සෙවුම — බලයේ නීති 48';
      if (!searchIndex) searchIndex = await getSearchIndex();
      renderSearch(searchIndex, route.query, mainEl);
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else if (route.name === 'glossary') {
      document.title = 'ශබ්දකෝෂය — බලයේ නීති 48';
      renderGlossary(bookIndex, mainEl);
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else if (route.name === 'bookmarks') {
      document.title = 'සුරැකුම් — බලයේ නීති 48';
      renderBookmarks(bookIndex, mainEl, { showToast });
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else if (route.name === 'stats') {
      document.title = 'ඉගෙනුම් ප්‍රගතිය — බලයේ නීති 48';
      renderStats(bookIndex, mainEl, { showToast, refreshSidebar });
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  } catch (err) {
    mainEl.innerHTML = `
      <div class="empty-state">
        <h2>දෝෂයක් සිදු විය</h2>
        <p>${escapeHtml(err.message || 'අන්තර්ගතය පූරණය කිරීමට නොහැකි විය.')}</p>
        <a href="#/" class="btn btn-primary">මුල් පිටුවට යන්න</a>
      </div>
    `;
  }

  refreshSidebar();
  updateScrollProgress();
}

function updateScrollProgress() {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
  progressFill.style.width = `${pct}%`;
  backToTopBtn.hidden = scrollTop < 420;
}

// Search Modal
async function openSearchModal() {
  searchModal.hidden = false;
  searchModalInput.focus();
  if (!searchIndex) {
    try {
      searchIndex = await getSearchIndex();
    } catch {
      searchModalResults.innerHTML = `<p class="search-empty-hint">සෙවුම් දර්ශකය පූරණය කළ නොහැක.</p>`;
    }
  }
}

function closeSearchModal() {
  searchModal.hidden = true;
}

function renderModalSearch() {
  const q = searchModalInput.value;
  if (!q.trim()) {
    searchModalResults.innerHTML = `<p class="search-empty-hint">පරිච්ඡේද, නීති, උපමා, ඓතිහාසික කථා සහ පද සෙවීමට වචනයක් ලියන්න.</p>`;
    return;
  }
  if (!searchIndex) return;
  const results = searchEntries(searchIndex, q).slice(0, 14);
  if (!results.length) {
    searchModalResults.innerHTML = `<p class="search-empty-hint">“${escapeHtml(q)}” සඳහා ප්‍රතිඵල හමු නොවීය.</p>`;
    return;
  }
  searchModalResults.innerHTML = results.map((item) => {
    const href = chapterUrl(item.chapterId, item.topicId || null);
    const label = item.type === 'term' ? 'ශබ්දකෝෂය' : item.type === 'chapter' ? 'පරිච්ඡේදය' : formatKindLabel(item.kind);
    return `
      <a href="${href}" class="search-result-item" data-close-modal="1">
        <div class="search-result-meta">
          <span class="badge badge-accent">${escapeHtml(getChapterLabel(item.chapterNum))}</span>
          <span>${escapeHtml(label)}</span>
        </div>
        <div class="search-result-title">${highlightText(item.titleSi, q)}</div>
        <div class="search-result-snippet">${highlightText(buildSnippet(item.text, q), q)}</div>
      </a>
    `;
  }).join('');

  searchModalResults.querySelectorAll('[data-close-modal]').forEach((a) => {
    a.addEventListener('click', closeSearchModal);
  });
}

// Random Topic Feature
function goRandomTopic() {
  if (!bookIndex?.chapters?.length) return;
  const chs = bookIndex.chapters;
  const ch = chs[Math.floor(Math.random() * chs.length)];
  const topics = ch.topics || [];
  const t = topics.length ? topics[Math.floor(Math.random() * topics.length)] : null;
  navigate(chapterUrl(ch.id, t?.id || null));
  showToast(`අහඹු පාඩම: ${getChapterLabel(ch.number)}`);
}

// Bootstrap
async function init() {
  store.applyPreferences();
  hydrateIcons(document);
  updatePreferenceUI();

  // Wire global controls
  document.getElementById('sidebar-toggle').addEventListener('click', () => {
    if (isMobile()) {
      document.body.classList.contains('sidebar-open') ? closeMobileSidebar() : openMobileSidebar();
    } else {
      document.body.classList.toggle('sidebar-collapsed');
    }
  });
  document.getElementById('sidebar-close').addEventListener('click', closeMobileSidebar);
  sidebarBackdrop.addEventListener('click', closeMobileSidebar);
  document.getElementById('sidebar-filter').addEventListener('input', (e) => refreshSidebar(e.target.value));
  document.getElementById('random-topic-btn').addEventListener('click', goRandomTopic);

  document.getElementById('theme-toggle').addEventListener('click', () => {
    const next = store.get().theme === 'dark' ? 'light' : 'dark';
    store.setPreference('theme', next);
    updatePreferenceUI();
  });

  settingsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = settingsPopover.hidden;
    settingsPopover.hidden = !open;
    settingsBtn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => {
    if (!settingsPopover.hidden && !settingsPopover.contains(e.target) && e.target !== settingsBtn) {
      settingsPopover.hidden = true;
      settingsBtn.setAttribute('aria-expanded', 'false');
    }
  });

  settingsPopover.querySelectorAll('[data-font-btn]').forEach((b) =>
    b.addEventListener('click', () => { store.setPreference('fontSize', b.dataset.fontBtn); updatePreferenceUI(); })
  );
  settingsPopover.querySelectorAll('[data-width-btn]').forEach((b) =>
    b.addEventListener('click', () => { store.setPreference('readingWidth', b.dataset.widthBtn); updatePreferenceUI(); })
  );
  settingsPopover.querySelectorAll('[data-theme-btn]').forEach((b) =>
    b.addEventListener('click', () => { store.setPreference('theme', b.dataset.themeBtn); updatePreferenceUI(); })
  );

  // Search modal events
  document.getElementById('search-trigger').addEventListener('click', openSearchModal);
  document.getElementById('search-modal-close').addEventListener('click', closeSearchModal);
  searchModal.addEventListener('click', (e) => { if (e.target === searchModal) closeSearchModal(); });
  let modalTimer;
  searchModalInput.addEventListener('input', () => {
    clearTimeout(modalTimer);
    modalTimer = setTimeout(renderModalSearch, 90);
  });
  searchModalInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && searchModalInput.value.trim()) {
      const q = searchModalInput.value.trim();
      closeSearchModal();
      navigate(`#/search?q=${encodeURIComponent(q)}`);
    }
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (e.key === 'Escape') {
      closeSearchModal();
      settingsPopover.hidden = true;
      settingsBtn.setAttribute('aria-expanded', 'false');
      if (isMobile()) closeMobileSidebar();
      return;
    }
    if (isTyping) return;
    if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      openSearchModal();
    } else if (e.key === 'ArrowRight') {
      const next = mainEl.querySelector('[data-pager="next"]');
      if (next) navigate(next.getAttribute('href'));
    } else if (e.key === 'ArrowLeft') {
      const prev = mainEl.querySelector('[data-pager="prev"]');
      if (prev) navigate(prev.getAttribute('href'));
    }
  });

  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  backToTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  window.addEventListener('hashchange', handleRoute);

  // Track approximate active reading time (1 min ticks when tab visible on a chapter)
  setInterval(() => {
    if (document.visibilityState === 'visible' && parseRoute().name === 'chapter') {
      store.addReadingMinute();
    }
  }, 60000);

  // Load book index and render initial route
  try {
    bookIndex = await getBookIndex();
    await handleRoute();
  } catch (err) {
    mainEl.innerHTML = `<div class="empty-state"><h2>පුස්තකාලය පූරණය කළ නොහැක</h2><p>${escapeHtml(err.message)}</p></div>`;
  }

  // Register lightweight PWA Service Worker (works on http://localhost and https://)
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
