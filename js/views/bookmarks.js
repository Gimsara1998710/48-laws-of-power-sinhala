import { escapeHtml, getChapterLabel } from '../data.js';
import { icon } from '../icons.js';
import { chapterUrl } from '../router.js';
import { store } from '../store.js';

export function renderBookmarks(bookIndex, container, helpers) {
  const { showToast } = helpers;
  function draw() {
    const st = store.get();
    const bms = st.bookmarks || [];
    const recent = st.recent || [];

    container.innerHTML = `
      <div class="view-container">
        <div class="chapter-header">
          <div class="chapter-eyebrow">
            <span class="badge badge-accent">${icon('bookmark', 13)} සුරැකුම් සහ ඉතිහාසය</span>
          </div>
          <h1>සුරැකි පිටු සලකුණු (${bms.length})</h1>
          <p class="chapter-subtitle">ඔබගේ බ්‍රව්සරයේ දේශීයව (LocalStorage) සුරකින ලද වැදගත් පරිච්ඡේද සහ මාතෘකා.</p>
        </div>

        ${bms.length ? `
          <div class="chapters-grid">
            ${bms.map((b, i) => `
              <div class="chapter-card" style="gap:6px;">
                <div class="chapter-card-top">
                  <span class="badge badge-gold">${escapeHtml(getChapterLabel(b.chapterNum))}</span>
                  <button type="button" class="icon-btn" data-remove-bm="${i}" title="සුරැකුම ඉවත් කරන්න" aria-label="සුරැකුම ඉවත් කරන්න">
                    ${icon('trash', 15)}
                  </button>
                </div>
                <a href="${chapterUrl(b.chapterId, b.topicId)}" class="chapter-card-title" style="text-decoration:none;">
                  ${escapeHtml(b.titleSi)}
                </a>
                <div class="chapter-card-foot">
                  <span>${b.topicId ? 'මාතෘකා සලකුණ' : 'පරිච්ඡේද සලකුණ'}</span>
                  <a href="${chapterUrl(b.chapterId, b.topicId)}" style="font-weight:600;">විවෘත කරන්න →</a>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `<div class="empty-state">ඔබ තවමත් කිසිදු පිටු සලකුණක් එක් කර නොමැත. ඕනෑම පරිච්ඡේදයක ඇති “සුරකින්න” බොත්තම ඔබන්න.</div>`}

        <div class="section-head" style="margin-top:36px;">
          <h2>මෑතකදී නැරඹූ පරිච්ඡේද (${recent.length})</h2>
        </div>
        ${recent.length ? `
          <div class="chapters-grid">
            ${recent.map((r) => `
              <a href="${chapterUrl(r.chapterId, r.topicId)}" class="chapter-card">
                <div class="chapter-card-top">
                  <span class="badge badge-muted">${escapeHtml(getChapterLabel(r.chapterNum))}</span>
                </div>
                <div class="chapter-card-title">${escapeHtml(r.titleSi)}</div>
              </a>
            `).join('')}
          </div>
        ` : `<div class="empty-state">තවමත් කියවීමේ ඉතිහාසයක් නොමැත.</div>`}
      </div>
    `;

    container.querySelectorAll('[data-remove-bm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = bms[Number(btn.dataset.removeBm)];
        if (!b) return;
        store.toggleBookmark(b);
        showToast('පිටු සලකුණ ඉවත් කරන ලදී.');
        draw();
      });
    });
  }
  draw();
}
