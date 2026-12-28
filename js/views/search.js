import { escapeHtml, formatKindLabel, getChapterLabel, highlightText } from '../data.js';
import { icon } from '../icons.js';
import { chapterUrl, navigate } from '../router.js';

export function searchEntries(searchIndex, query, typeFilter = 'all') {
  const q = (query || '').trim().toLowerCase();
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);
  const scored = [];

  for (const item of searchIndex) {
    if (typeFilter !== 'all' && item.type !== typeFilter) continue;
    const hayTitle = `${item.titleSi || ''} ${item.titleEn || ''}`.toLowerCase();
    const hayText = (item.text || '').toLowerCase();
    const hayAll = `${hayTitle} ${hayText}`;

    let score = 0;
    let matchedAll = true;
    for (const tk of tokens) {
      if (hayTitle.includes(tk)) score += 12;
      else if (hayText.includes(tk)) score += 4;
      else { matchedAll = false; break; }
    }
    if (!matchedAll) continue;
    if (item.type === 'chapter') score += 5;
    if (item.type === 'term') score += 3;
    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 80).map((s) => s.item);
}

export function buildSnippet(text, query) {
  if (!text) return '';
  const lower = text.toLowerCase();
  const token = (query || '').trim().toLowerCase().split(/\s+/).find(Boolean);
  const idx = token ? lower.indexOf(token) : -1;
  const start = idx > 60 ? idx - 60 : 0;
  const slice = text.slice(start, start + 190);
  return `${start > 0 ? '…' : ''}${slice}${start + 190 < text.length ? '…' : ''}`;
}

export function renderSearch(searchIndex, initialQuery, container) {
  let query = initialQuery || '';
  let typeFilter = 'all';

  container.innerHTML = `
    <div class="view-container">
      <div class="chapter-header">
        <div class="chapter-eyebrow">
          <span class="badge badge-accent">${icon('search', 13)} ගෝලීය සෙවුම</span>
        </div>
        <h1>පුස්තකාලය තුළ සොයන්න</h1>
        <p class="chapter-subtitle">සිංහල වචන, ඉංග්‍රීසි පාරිභාෂික පද, ඓතිහාසික චරිත සහ නීති අංක මගින් ක්ෂණිකව සොයන්න.</p>
        <div class="filter-bar" style="margin-top:12px;">
          <input type="search" id="page-search-input" class="inline-search" style="flex:1;max-width:460px;height:42px;" value="${escapeHtml(query)}" placeholder="උදා: ගැලීලියෝ, Napoleon, reputation, බලය..." aria-label="සෙවුම් පදය">
          <button type="button" class="btn btn-secondary btn-sm btn-active" data-sfilter="all">සියල්ල</button>
          <button type="button" class="btn btn-secondary btn-sm" data-sfilter="chapter">පරිච්ඡේද</button>
          <button type="button" class="btn btn-secondary btn-sm" data-sfilter="topic">මාතෘකා</button>
          <button type="button" class="btn btn-secondary btn-sm" data-sfilter="term">ශබ්දකෝෂ පද</button>
        </div>
      </div>
      <div id="page-search-meta" style="font-size:0.85rem;color:var(--text-muted);margin-bottom:14px;"></div>
      <div id="page-search-results" style="display:grid;gap:10px;"></div>
    </div>
  `;

  const input = container.querySelector('#page-search-input');
  const meta = container.querySelector('#page-search-meta');
  const resEl = container.querySelector('#page-search-results');

  function update() {
    if (!query.trim()) {
      meta.textContent = '';
      resEl.innerHTML = `<div class="empty-state">සෙවුමක් ආරම්භ කිරීමට ඉහත කොටුවේ සිංහල හෝ ඉංග්‍රීසි වචනයක් ලියන්න.</div>`;
      return;
    }
    const results = searchEntries(searchIndex, query, typeFilter);
    meta.textContent = `“${query}” සඳහා ප්‍රතිඵල ${results.length} ක් හමු විය.`;
    if (!results.length) {
      resEl.innerHTML = `<div class="empty-state">කිසිදු ගැළපෙන ප්‍රතිඵලයක් හමු නොවීය. වෙනත් වචනයක් උත්සාහ කරන්න.</div>`;
      return;
    }
    resEl.innerHTML = results.map((item) => {
      const href = chapterUrl(item.chapterId, item.topicId || null);
      const badgeText = item.type === 'chapter'
        ? getChapterLabel(item.chapterNum)
        : item.type === 'term'
        ? 'ශබ්දකෝෂය'
        : formatKindLabel(item.kind);
      return `
        <a href="${href}" class="chapter-card" style="gap:4px;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="badge badge-accent">${escapeHtml(badgeText)}</span>
            <span style="font-size:0.76rem;color:var(--text-muted);">${escapeHtml(getChapterLabel(item.chapterNum))}</span>
          </div>
          <div class="chapter-card-title" style="font-size:0.98rem;">${highlightText(item.titleSi, query)}</div>
          ${item.titleEn ? `<div class="chapter-card-en">${highlightText(item.titleEn, query)}</div>` : ''}
          <p class="chapter-card-summary" style="-webkit-line-clamp:2;">${highlightText(buildSnippet(item.text, query), query)}</p>
        </a>
      `;
    }).join('');
  }

  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      query = input.value;
      history.replaceState(null, '', `#/search?q=${encodeURIComponent(query)}`);
      update();
    }, 120);
  });

  container.querySelectorAll('[data-sfilter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      typeFilter = btn.dataset.sfilter;
      container.querySelectorAll('[data-sfilter]').forEach((b) => b.classList.toggle('btn-active', b === btn));
      update();
    });
  });

  update();
  input.focus();
}
