import { escapeHtml, getChapterLabel } from '../data.js';
import { icon } from '../icons.js';
import { chapterUrl } from '../router.js';
import { store } from '../store.js';

function getDailyChapter(chapters) {
  if (!chapters.length) return null;
  const now = new Date();
  const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
  return chapters[dayOfYear % chapters.length];
}

export function renderHome(bookIndex, container) {
  const st = store.get();
  const chapters = bookIndex.chapters || [];
  const totalChapters = chapters.length;
  const totalTopics = bookIndex.totalTopics || 0;
  const totalTerms = bookIndex.totalTerms || 0;
  const completedChCount = st.completedChapters.length;
  const completedTopicsCount = st.completedTopics.length;
  const pct = totalChapters ? Math.round((completedChCount / totalChapters) * 100) : 0;

  const daily = getDailyChapter(chapters.filter((c) => c.number > 0)) || chapters[0];
  const lastVisited = st.lastVisited;
  const continueHref = lastVisited
    ? chapterUrl(lastVisited.chapterId, lastVisited.topicId)
    : chapterUrl(chapters[0]?.id || 'preface');

  const continueLabel = lastVisited
    ? `කියවීම ඉදිරියට: ${getChapterLabel(lastVisited.chapterNum)}`
    : 'පෙරවදනින් ආරම්භ කරන්න';

  const recentItems = (st.recent || []).slice(0, 4);

  container.innerHTML = `
    <div class="view-container">
      <section class="hero">
        <div class="hero-eyebrow">${icon('spark', 14)} රොබට් ග්‍රීන් (Robert Greene) • මුල් කෘතිය ඇසුරින්</div>
        <h1>බලයේ නීති 48<br><span style="color:var(--accent-text);font-size:0.76em;font-weight:600;">සිංහල ඩිජිටල් අධ්‍යයන පුස්තකාලය</span></h1>
        <p class="hero-subtitle">
          <em>The 48 Laws of Power</em> ග්‍රන්ථයේ මූලික අර්ථය, ඓතිහාසික නිදසුන්, උපමා සහ පාරිභාෂික පද සුරකිමින්,
          ආධුනිකයන්ට පවා පහසුවෙන් අවබෝධ කරගත හැකි පැහැදිලි සිංහලෙන් සකස් කළ සම්පූර්ණ අධ්‍යයන වේදිකාවකි.
        </p>
        <div class="hero-actions">
          <a href="${continueHref}" class="btn btn-primary">
            ${icon('arrowRight', 17)} ${escapeHtml(continueLabel)}
          </a>
          <a href="#/chapter/law-01" class="btn btn-secondary">
            ${icon('book', 17)} නීතිය 01 සිට ඉගෙනගන්න
          </a>
          <button type="button" class="btn btn-secondary" id="hero-random-btn">
            ${icon('shuffle', 17)} අහඹු පාඩමක්
          </button>
        </div>
        <div class="hero-meta">
          <span><strong>${totalChapters}</strong> පරිච්ඡේද (පෙරවදන + නීති 48)</span>
          <span><strong>${totalTopics}</strong> මාතෘකා කොටස්</span>
          <span><strong>${totalTerms}</strong> ශබ්දකෝෂ පද</span>
          <span>නොබැඳි (Offline) කියවීමට PWA සූදානම්</span>
        </div>
      </section>

      <section class="stats-grid" aria-label="ඉගෙනුම් සංඛ්‍යාලේඛන">
        <div class="stat-card" data-tone="crimson">
          <div class="stat-label">සම්පූර්ණ කළ පරිච්ඡේද</div>
          <div class="stat-value">${completedChCount} / ${totalChapters}</div>
          <div class="mini-progress-track" style="margin-top:8px">
            <div class="mini-progress-fill" style="width:${pct}%"></div>
          </div>
        </div>
        <div class="stat-card" data-tone="indigo">
          <div class="stat-label">සම්පූර්ණ කළ මාතෘකා</div>
          <div class="stat-value">${completedTopicsCount}</div>
          <div class="stat-sub">මුළු මාතෘකා ${totalTopics} න්</div>
        </div>
        <div class="stat-card" data-tone="gold">
          <div class="stat-label">සුරැකි පිටු සලකුණු</div>
          <div class="stat-value">${st.bookmarks.length}</div>
          <div class="stat-sub"><a href="#/bookmarks">සුරැකුම් බලන්න →</a></div>
        </div>
        <div class="stat-card" data-tone="teal">
          <div class="stat-label">ක්‍රියාකාරී දින ගණන</div>
          <div class="stat-value">${st.streakDays.length}</div>
          <div class="stat-sub">ඇස්තමේන්තු කියවීම: වි. ${st.readingMinutes || 0}</div>
        </div>
      </section>

      <section class="highlights-grid">
        ${daily ? `
        <article class="highlight-card">
          <span class="badge badge-gold">${icon('spark', 13)} අද දවසේ නිර්දේශිත පාඩම</span>
          <h3>${escapeHtml(getChapterLabel(daily.number))}: ${escapeHtml(daily.titleSi)}</h3>
          <p>${escapeHtml(daily.summarySi || daily.judgmentSi || '')}</p>
          <div class="card-footer">
            <a href="${chapterUrl(daily.id)}" class="btn btn-secondary btn-sm">
              පාඩම කියවන්න ${icon('arrowRight', 15)}
            </a>
          </div>
        </article>` : ''}

        <article class="highlight-card">
          <span class="badge badge-teal">${icon('clock', 13)} මෑතකදී කියවූ පරිච්ඡේද</span>
          ${recentItems.length ? `
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:4px;">
              ${recentItems.map((r) => `
                <a href="${chapterUrl(r.chapterId, r.topicId)}" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:8px;background:var(--bg-page);border:1px solid var(--border-subtle);text-decoration:none;color:var(--text-primary);font-size:0.86rem;">
                  <span><strong>${escapeHtml(getChapterLabel(r.chapterNum))}:</strong> ${escapeHtml(r.titleSi)}</span>
                  <span style="color:var(--text-muted);">${icon('chevronRight', 15)}</span>
                </a>
              `).join('')}
            </div>
          ` : `
            <p>ඔබ තවමත් කිසිදු පරිච්ඡේදයක් කියවා නොමැත. පෙරවදනින් හෝ පහත ලැයිස්තුවෙන් ඔබ කැමති ඕනෑම නීතියකින් කියවීම ආරම්භ කරන්න.</p>
          `}
        </article>
      </section>

      <div class="section-head">
        <h2>සියලුම පරිච්ඡේද (${totalChapters})</h2>
        <div class="filter-bar">
          <input type="search" id="home-ch-filter" class="inline-search" placeholder="නීතිය, මාතෘකාව හෝ අංකය..." aria-label="පරිච්ඡේද පෙරන්න">
          <button type="button" class="btn btn-secondary btn-sm btn-active" data-ch-tab="all">සියල්ල</button>
          <button type="button" class="btn btn-secondary btn-sm" data-ch-tab="unread">නොකියවූ</button>
          <button type="button" class="btn btn-secondary btn-sm" data-ch-tab="done">සම්පූර්ණ</button>
        </div>
      </div>

      <section class="chapters-grid" id="home-chapters-grid" aria-label="පරිච්ඡේද ලැයිස්තුව"></section>

      <footer class="site-footer">
        <div>මූලාශ්‍රය: <em>The 48 Laws of Power</em> — Robert Greene &amp; Joost Elffers (1998/2000).</div>
        <div>අධ්‍යයන ආධාරක, සාරාංශ සහ ප්‍රශ්නාවලි මුල් පොතෙන් වෙන් කර පැහැදිලිව දක්වා ඇත.</div>
      </footer>
    </div>
  `;

  let activeTab = 'all';
  let query = '';

  const grid = container.querySelector('#home-chapters-grid');
  function renderGrid() {
    const q = query.trim().toLowerCase();
    const list = chapters.filter((ch) => {
      const isDone = st.completedChapters.includes(ch.id);
      if (activeTab === 'done' && !isDone) return false;
      if (activeTab === 'unread' && isDone) return false;
      if (!q) return true;
      return (
        String(ch.number).includes(q) ||
        (ch.titleSi || '').toLowerCase().includes(q) ||
        (ch.titleEn || '').toLowerCase().includes(q) ||
        (ch.summarySi || '').toLowerCase().includes(q)
      );
    });

    if (!list.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">ගැළපෙන පරිච්ඡේද හමු නොවීය.</div>`;
      return;
    }

    grid.innerHTML = list.map((ch) => {
      const isDone = st.completedChapters.includes(ch.id);
      const bookmarked = store.isBookmarked(ch.id, null);
      const pal = ch.number % 5;
      const badgeTone = isDone
        ? 'badge-success'
        : ['badge-accent', 'badge-indigo', 'badge-teal', 'badge-gold', 'badge-plum'][pal];
      return `
        <a href="${chapterUrl(ch.id)}" class="chapter-card" data-palette="${pal}">
          <div class="chapter-card-top">
            <span class="badge ${badgeTone}">
              ${isDone ? icon('check', 12) : ''} ${escapeHtml(getChapterLabel(ch.number))}
            </span>
            <span style="display:flex;align-items:center;gap:6px;color:var(--text-muted);font-size:0.75rem;">
              ${bookmarked ? `<span style="color:var(--gold);">${icon('bookmarkFill', 14)}</span>` : ''}
              පිටු ${escapeHtml(ch.bookPages || '—')}
            </span>
          </div>
          <div class="chapter-card-title">${escapeHtml(ch.titleSi)}</div>
          <div class="chapter-card-en">${escapeHtml(ch.titleEn)}</div>
          <p class="chapter-card-summary">${escapeHtml(ch.summarySi || ch.judgmentSi || '')}</p>
          <div class="chapter-card-foot">
            <span>මාතෘකා ${ch.topicCount} • වි. ~${ch.readingMinutes || 5}</span>
            <span style="color:var(--indigo-text);font-weight:600;">කියවන්න ${icon('arrowRight', 13)}</span>
          </div>
        </a>
      `;
    }).join('');
  }

  renderGrid();

  container.querySelector('#home-ch-filter').addEventListener('input', (e) => {
    query = e.target.value;
    renderGrid();
  });

  container.querySelectorAll('[data-ch-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.getAttribute('data-ch-tab');
      container.querySelectorAll('[data-ch-tab]').forEach((b) => b.classList.toggle('btn-active', b === btn));
      renderGrid();
    });
  });

  container.querySelector('#hero-random-btn').addEventListener('click', () => {
    document.getElementById('random-topic-btn')?.click();
  });
}
