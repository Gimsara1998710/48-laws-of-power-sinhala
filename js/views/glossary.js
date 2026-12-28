import { escapeHtml, getChapterLabel, highlightText } from '../data.js';
import { icon } from '../icons.js';
import { chapterUrl } from '../router.js';

export function renderGlossary(bookIndex, container) {
  const terms = bookIndex.glossary || [];
  let query = '';

  container.innerHTML = `
    <div class="view-container">
      <div class="chapter-header">
        <div class="chapter-eyebrow">
          <span class="badge badge-gold">${icon('book', 13)} පාරිභාෂික ශබ්දකෝෂය</span>
          <span class="badge badge-muted">පද ${terms.length}</span>
        </div>
        <h1>වැදගත් පද සහ නිර්වචන</h1>
        <p class="chapter-subtitle">මුළු පොත පුරා හමුවන ප්‍රධාන ඉංග්‍රීසි පද සහ ඒවායේ සිංහල අර්ථ දැක්වීම්.</p>
        <div style="margin-top:12px;">
          <input type="search" id="glossary-filter" class="inline-search" style="width:100%;max-width:420px;height:40px;" placeholder="සිංහල හෝ ඉංග්‍රීසි පදයක් සොයන්න..." aria-label="ශබ්දකෝෂය පෙරන්න">
        </div>
      </div>
      <div id="glossary-count" style="font-size:0.84rem;color:var(--text-muted);margin-bottom:12px;"></div>
      <div class="terms-grid" id="glossary-grid"></div>
    </div>
  `;

  const grid = container.querySelector('#glossary-grid');
  const countEl = container.querySelector('#glossary-count');

  function update() {
    const q = query.trim().toLowerCase();
    const list = q
      ? terms.filter((t) =>
          (t.termSi || '').toLowerCase().includes(q) ||
          (t.termEn || '').toLowerCase().includes(q) ||
          (t.definitionSi || '').toLowerCase().includes(q)
        )
      : terms;

    countEl.textContent = `පෙන්වන පද: ${list.length} / ${terms.length}`;
    if (!list.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">ගැළපෙන පද හමු නොවීය.</div>`;
      return;
    }

    grid.innerHTML = list.map((t) => `
      <div class="term-card" style="display:flex;flex-direction:column;gap:4px;">
        <div class="term-si">${highlightText(t.termSi, query)}</div>
        <div class="term-en">${highlightText(t.termEn, query)}</div>
        <p class="term-def">${highlightText(t.definitionSi, query)}</p>
        <div style="margin-top:auto;padding-top:8px;">
          <a href="${chapterUrl(t.chapterId)}" style="font-size:0.76rem;font-weight:600;">
            ${escapeHtml(getChapterLabel(t.chapterNum))} වෙත යන්න →
          </a>
        </div>
      </div>
    `).join('');
  }

  container.querySelector('#glossary-filter').addEventListener('input', (e) => {
    query = e.target.value;
    update();
  });
  update();
}
