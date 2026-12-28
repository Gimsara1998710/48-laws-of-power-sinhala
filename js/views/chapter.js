import {
  chapterToMarkdown,
  downloadTextFile,
  escapeHtml,
  formatKindLabel,
  getChapterLabel,
} from '../data.js';
import { icon } from '../icons.js';
import { chapterUrl } from '../router.js';
import { store } from '../store.js';

export function renderChapter(bookIndex, chapter, activeTopicId, container, helpers) {
  const { showToast, refreshSidebar } = helpers;
  const chapters = bookIndex.chapters || [];
  const idx = chapters.findIndex((c) => c.id === chapter.id);
  const prevCh = idx > 0 ? chapters[idx - 1] : null;
  const nextCh = idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : null;

  const chMeta = chapters[idx] || {};
  const topicIds = (chapter.topics || []).map((t) => t.id);
  const chDone = store.isChapterCompleted(chapter.id);
  const chBookmarked = store.isBookmarked(chapter.id, null);

  // Record visit
  const activeTopic = activeTopicId
    ? (chapter.topics || []).find((t) => t.id === activeTopicId)
    : null;
  store.recordVisit({
    chapterId: chapter.id,
    topicId: activeTopic?.id || null,
    titleSi: activeTopic ? `${chapter.titleSi} — ${activeTopic.titleSi}` : chapter.titleSi,
    chapterNum: chapter.number,
  });

  // Update document title for SEO / browser tab
  document.title = `${getChapterLabel(chapter.number)}: ${chapter.titleSi} — බලයේ නීති 48`;

  const relatedList = (chapter.relatedLaws || [])
    .map((num) => chapters.find((c) => c.number === num))
    .filter(Boolean);

  container.innerHTML = `
    <div class="reader-container">
      <nav class="breadcrumbs" aria-label="මාවත">
        <a href="#/">මුල් පිටුව</a>
        <span>›</span>
        <a href="${chapterUrl(chapter.id)}">${escapeHtml(getChapterLabel(chapter.number))}</a>
        ${activeTopic ? `<span>›</span><span>${escapeHtml(activeTopic.number)} ${escapeHtml(activeTopic.titleSi)}</span>` : ''}
      </nav>

      <header class="chapter-header">
        <div class="chapter-eyebrow">
          <span class="badge ${chapter.number === 0 ? 'badge-gold' : 'badge-accent'}">${escapeHtml(getChapterLabel(chapter.number))}</span>
          <span class="badge badge-muted">මුල් පිටු: ${escapeHtml(chapter.bookPages || '—')}</span>
          <span class="badge badge-muted">${icon('clock', 12)} විනාඩි ~${chMeta.readingMinutes || 6}</span>
          <span class="badge badge-teal">මූලාශ්‍ර පදනම් කරගත් අන්තර්ගතය</span>
        </div>
        <h1>${escapeHtml(chapter.titleSi)}</h1>
        <p class="chapter-en-title">${escapeHtml(chapter.titleEn)}</p>
        ${chapter.subtitleSi ? `<p class="chapter-subtitle">${escapeHtml(chapter.subtitleSi)}</p>` : ''}

        <div class="chapter-toolbar">
          <button type="button" class="btn btn-secondary btn-sm ${chDone ? 'btn-success' : ''}" id="ch-complete-btn">
            ${icon('checkCircle', 15)} ${chDone ? 'සම්පූර්ණයි ✓' : 'සම්පූර්ණ කළ බව සලකුණු කරන්න'}
          </button>
          <button type="button" class="btn btn-secondary btn-sm ${chBookmarked ? 'btn-active' : ''}" id="ch-bookmark-btn">
            ${icon(chBookmarked ? 'bookmarkFill' : 'bookmark', 15)} ${chBookmarked ? 'සුරැකිණි' : 'සුරකින්න'}
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="ch-share-btn">
            ${icon('share', 15)} සබැඳිය පිටපත් කරන්න
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="ch-download-btn">
            ${icon('download', 15)} සටහන් (.md)
          </button>
          <button type="button" class="btn btn-secondary btn-sm" id="ch-print-btn">
            ${icon('printer', 15)} මුද්‍රණය
          </button>
        </div>
      </header>

      ${chapter.judgment?.si ? `
        <section class="judgment-box" aria-label="මූලික විනිශ්චය">
          <div class="judgment-box-label">මූලික විනිශ්චය (Judgment)</div>
          <p>${escapeHtml(chapter.judgment.si)}</p>
          ${chapter.judgment.enSummary ? `<p class="judgment-en">${escapeHtml(chapter.judgment.enSummary)}</p>` : ''}
        </section>
      ` : ''}

      ${chapter.uncertaintyNotes?.length ? `
        <details class="uncertainty-box">
          <summary>${icon('alert', 16)} මූලාශ්‍ර OCR අපැහැදිලි තැන් පිළිබඳ සටහන් (${chapter.uncertaintyNotes.length})</summary>
          <ul>
            ${chapter.uncertaintyNotes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}
          </ul>
        </details>
      ` : ''}

      <section class="chapter-toc" aria-label="පරිච්ඡේදයේ පටුන">
        <h2 class="chapter-toc-title">${icon('list', 15)} මෙම පරිච්ඡේදයේ මාතෘකා (${(chapter.topics || []).length})</h2>
        <ul class="chapter-toc-list">
          ${(chapter.topics || []).map((t) => `
            <li>
              <a href="${chapterUrl(chapter.id, t.id)}" data-jump-topic="${escapeHtml(t.id)}">
                <span class="toc-num">${escapeHtml(t.number)}</span>
                <span>${escapeHtml(t.titleSi)}</span>
              </a>
            </li>
          `).join('')}
        </ul>
      </section>

      <div id="topics-stream">
        ${(chapter.topics || []).map((t, ti, arr) => {
          const isActive = activeTopicId === t.id;
          const isDone = store.isTopicCompleted(t.id);
          const isBm = store.isBookmarked(chapter.id, t.id);
          const prevT = ti > 0 ? arr[ti - 1] : null;
          const nextT = ti < arr.length - 1 ? arr[ti + 1] : null;
          const kindToneMap = {
            judgment: 'badge-gold',
            transgression: 'badge-accent',
            observance: 'badge-teal',
            keys: 'badge-indigo',
            image: 'badge-plum',
            authority: 'badge-gold',
            reversal: 'badge-accent',
            fable: 'badge-plum',
            part: 'badge-indigo',
            intro: 'badge-teal',
          };
          const kindTone = kindToneMap[t.kind] || 'badge-muted';
          return `
            <article class="topic-card ${isActive ? 'topic-active-highlight' : ''}" id="topic-${escapeHtml(t.id)}" data-topic-id="${escapeHtml(t.id)}" data-kind="${escapeHtml(t.kind || 'intro')}">
              <div class="topic-head">
                <div style="flex:1;min-width:200px;">
                  <div class="topic-badges">
                    <span class="badge ${kindTone}">${escapeHtml(t.number)}</span>
                    <span class="badge ${kindTone}">${escapeHtml(formatKindLabel(t.kind))}</span>
                    ${t.historicalPeriod ? `<span class="badge badge-gold">${escapeHtml(t.historicalPeriod)}</span>` : ''}
                    ${t.isSourceBased ? `<span class="badge badge-teal">මූල ග්‍රන්ථය</span>` : ''}
                  </div>
                  <h2>${escapeHtml(t.titleSi)}</h2>
                  ${t.titleEn ? `<div class="topic-en-sub">${escapeHtml(t.titleEn)}</div>` : ''}
                </div>
                <div class="topic-actions">
                  <button type="button" class="icon-btn ${isDone ? 'btn-success' : ''}" data-topic-complete="${escapeHtml(t.id)}" title="${isDone ? 'සම්පූර්ණයි' : 'සම්පූර්ණ කළ බව සලකුණු කරන්න'}" aria-label="මාතෘකාව සම්පූර්ණ කළ බව සලකුණු කරන්න">
                    ${icon('checkCircle', 17)}
                  </button>
                  <button type="button" class="icon-btn ${isBm ? 'btn-active' : ''}" data-topic-bookmark="${escapeHtml(t.id)}" data-topic-title="${escapeHtml(t.titleSi)}" title="${isBm ? 'සුරැකුම ඉවත් කරන්න' : 'සුරකින්න'}" aria-label="මාතෘකාව සුරකින්න">
                    ${icon(isBm ? 'bookmarkFill' : 'bookmark', 17)}
                  </button>
                  <button type="button" class="icon-btn" data-topic-copy="${escapeHtml(t.id)}" title="පෙළ පිටපත් කරන්න" aria-label="මාතෘකාවේ පෙළ පිටපත් කරන්න">
                    ${icon('copy', 16)}
                  </button>
                  <button type="button" class="icon-btn" data-topic-link="${escapeHtml(t.id)}" title="මාතෘකා සබැඳිය පිටපත් කරන්න" aria-label="මාතෘකා සබැඳිය පිටපත් කරන්න">
                    ${icon('share', 16)}
                  </button>
                </div>
              </div>

              <div class="topic-body">
                ${(t.paragraphsSi || []).map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
                ${t.attribution ? `<p style="font-weight:700;color:var(--text-muted);text-align:right;margin-top:8px;">— ${escapeHtml(t.attribution)}</p>` : ''}
              </div>

              ${t.interpretationSi?.length ? `
                <div class="interpretation-block">
                  <h3>${escapeHtml(t.interpretationTitleSi || 'විග්‍රහය (Interpretation)')}</h3>
                  ${t.interpretationSi.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
                </div>
              ` : ''}

              ${t.subExamples?.length ? `
                <div class="sub-examples-grid">
                  ${t.subExamples.map((ex) => `
                    <div class="sub-example">
                      <h4>${escapeHtml(ex.titleSi)}</h4>
                      <p>${escapeHtml(ex.textSi)}</p>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${t.quote?.textSi ? `
                <blockquote class="topic-quote">
                  <p>“${escapeHtml(t.quote.textSi)}”</p>
                  ${t.quote.attribution ? `<cite>— ${escapeHtml(t.quote.attribution)}</cite>` : ''}
                </blockquote>
              ` : ''}

              ${t.keyPointsSi?.length ? `
                <div class="key-points-box">
                  <h4>ප්‍රධාන කරුණු</h4>
                  <ul>
                    ${t.keyPointsSi.map((kp) => `<li>${escapeHtml(kp)}</li>`).join('')}
                  </ul>
                </div>
              ` : ''}

              ${(prevT || nextT) ? `
                <div class="topic-pager">
                  ${prevT ? `<a href="${chapterUrl(chapter.id, prevT.id)}">← පෙර මාතෘකාව: ${escapeHtml(prevT.number)}</a>` : '<span></span>'}
                  ${nextT ? `<a href="${chapterUrl(chapter.id, nextT.id)}">ඊළඟ මාතෘකාව: ${escapeHtml(nextT.number)} →</a>` : '<span></span>'}
                </div>
              ` : ''}
            </article>
          `;
        }).join('')}
      </div>

      ${chapter.terms?.length ? `
        <section style="margin-top:28px;" aria-label="පාරිභාෂික පද">
          <div class="section-head" style="margin-top:0;">
            <h2>වැදගත් පද සහ නිර්වචන</h2>
            <a href="#/glossary" class="btn btn-ghost btn-sm">සම්පූර්ණ ශබ්දකෝෂය →</a>
          </div>
          <div class="terms-grid">
            ${chapter.terms.map((tm) => `
              <div class="term-card">
                <div class="term-si">${escapeHtml(tm.termSi)}</div>
                <div class="term-en">${escapeHtml(tm.termEn)}</div>
                <p class="term-def">${escapeHtml(tm.definitionSi)}</p>
              </div>
            `).join('')}
          </div>
        </section>
      ` : ''}

      ${chapter.learningAids ? `
        <section class="learning-aids-section" aria-label="අතිරේක අධ්‍යයන ආධාරක">
          <h2 style="font-family:var(--font-serif);margin:0 0 12px;font-size:1.3rem;">අතිරේක අධ්‍යයන ආධාරක</h2>
          <div class="aids-disclaimer">
            <span style="color:var(--teal);flex-shrink:0;">${icon('info', 18)}</span>
            <span>${escapeHtml(chapter.learningAids.disclaimerSi || 'මෙම කොටස මුල් පොතේ සෘජු උපුටා දැක්වීම් නොව ඉගෙනීම පහසු කිරීම සඳහා සකස් කළ අතිරේක ආධාරක වේ.')}</span>
          </div>

          ${chapter.learningAids.keyTakeawaysSi?.length ? `
            <div class="aid-block">
              <h3>${icon('spark', 16)} ප්‍රධාන පාඩම් සාරාංශය</h3>
              <ul style="margin:0;padding-left:20px;">
                ${chapter.learningAids.keyTakeawaysSi.map((k) => `<li>${escapeHtml(k)}</li>`).join('')}
              </ul>
            </div>
          ` : ''}

          ${chapter.learningAids.practicalExampleSi ? `
            <div class="aid-block">
              <h3>${icon('book', 16)} ප්‍රායෝගික නිදසුන</h3>
              <p style="margin:0;">${escapeHtml(chapter.learningAids.practicalExampleSi)}</p>
            </div>
          ` : ''}

          ${chapter.learningAids.faqs?.length ? `
            <div class="aid-block">
              <h3>${icon('info', 16)} නිතර අසන ප්‍රශ්න (FAQ)</h3>
              ${chapter.learningAids.faqs.map((f) => `
                <details class="faq-item">
                  <summary>${escapeHtml(f.qSi)}</summary>
                  <p>${escapeHtml(f.aSi)}</p>
                </details>
              `).join('')}
            </div>
          ` : ''}

          ${chapter.learningAids.quiz?.length ? `
            <div class="aid-block" id="chapter-quiz">
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
                <h3 style="margin:0;">${icon('checkCircle', 16)} දැනුම පරීක්ෂණ ප්‍රශ්නාවලිය</h3>
                <span class="badge badge-muted" id="quiz-score-badge">පිළිතුරු සපයා නැත</span>
              </div>
              ${chapter.learningAids.quiz.map((q, qi) => `
                <div class="quiz-question" data-qi="${qi}" data-answer="${q.correctIndex}">
                  <p class="quiz-q-text">${qi + 1}. ${escapeHtml(q.questionSi)}</p>
                  <div class="quiz-options">
                    ${(q.optionsSi || []).map((opt, oi) => `
                      <button type="button" class="quiz-opt" data-oi="${oi}">${escapeHtml(opt)}</button>
                    `).join('')}
                  </div>
                  <div class="quiz-explain" hidden>${escapeHtml(q.explanationSi || '')}</div>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </section>
      ` : ''}

      ${relatedList.length ? `
        <section style="margin-top:24px;">
          <h3 style="font-size:0.95rem;color:var(--text-muted);margin:0;">සම්බන්ධිත නීති</h3>
          <div class="related-laws">
            ${relatedList.map((rc) => `
              <a href="${chapterUrl(rc.id)}" class="related-pill">
                <strong>${escapeHtml(getChapterLabel(rc.number))}:</strong> ${escapeHtml(rc.titleSi)}
              </a>
            `).join('')}
          </div>
        </section>
      ` : ''}

      <nav class="pager" aria-label="පෙර සහ ඊළඟ පරිච්ඡේද">
        ${prevCh ? `
          <a href="${chapterUrl(prevCh.id)}" class="pager-card" data-pager="prev">
            <span class="pager-label">← පෙර පරිච්ඡේදය</span>
            <span class="pager-title">${escapeHtml(getChapterLabel(prevCh.number))}: ${escapeHtml(prevCh.titleSi)}</span>
          </a>
        ` : '<div></div>'}
        ${nextCh ? `
          <a href="${chapterUrl(nextCh.id)}" class="pager-card next" data-pager="next">
            <span class="pager-label">ඊළඟ පරිච්ඡේදය →</span>
            <span class="pager-title">${escapeHtml(getChapterLabel(nextCh.number))}: ${escapeHtml(nextCh.titleSi)}</span>
          </a>
        ` : '<div></div>'}
      </nav>
    </div>
  `;

  // Wire chapter toolbar actions
  container.querySelector('#ch-complete-btn').addEventListener('click', (e) => {
    const done = store.toggleChapterCompleted(chapter.id, topicIds);
    e.currentTarget.classList.toggle('btn-success', done);
    e.currentTarget.innerHTML = `${icon('checkCircle', 15)} ${done ? 'සම්පූර්ණයි ✓' : 'සම්පූර්ණ කළ බව සලකුණු කරන්න'}`;
    container.querySelectorAll('[data-topic-complete]').forEach((b) => {
      b.classList.toggle('btn-success', store.isTopicCompleted(b.dataset.topicComplete));
    });
    showToast(done ? 'පරිච්ඡේදය සම්පූර්ණ කළ බව සලකුණු විය.' : 'සම්පූර්ණ සලකුණ ඉවත් කරන ලදී.');
    refreshSidebar();
  });

  container.querySelector('#ch-bookmark-btn').addEventListener('click', (e) => {
    const bm = store.toggleBookmark({
      chapterId: chapter.id,
      topicId: null,
      titleSi: chapter.titleSi,
      chapterNum: chapter.number,
    });
    e.currentTarget.classList.toggle('btn-active', bm);
    e.currentTarget.innerHTML = `${icon(bm ? 'bookmarkFill' : 'bookmark', 15)} ${bm ? 'සුරැකිණි' : 'සුරකින්න'}`;
    showToast(bm ? 'පිටු සලකුණක් එක් කරන ලදී.' : 'පිටු සලකුණ ඉවත් කරන ලදී.');
  });

  container.querySelector('#ch-share-btn').addEventListener('click', async () => {
    const url = location.href;
    try {
      await navigator.clipboard.writeText(url);
      showToast('පරිච්ඡේද සබැඳිය පිටපත් කරන ලදී!');
    } catch {
      showToast(url);
    }
  });

  container.querySelector('#ch-download-btn').addEventListener('click', () => {
    const md = chapterToMarkdown(chapter);
    downloadTextFile(`${chapter.id}-sinhala-notes.md`, md);
    showToast('සටහන් ගොනුව බාගත වෙමින් පවතී...');
  });

  container.querySelector('#ch-print-btn').addEventListener('click', () => window.print());

  // Wire topic buttons
  container.querySelectorAll('[data-topic-complete]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tid = btn.dataset.topicComplete;
      const done = store.toggleTopicCompleted(tid);
      btn.classList.toggle('btn-success', done);
      showToast(done ? 'මාතෘකාව සම්පූර්ණ ලෙස සලකුණු විය.' : 'සලකුණ ඉවත් කරන ලදී.');
      refreshSidebar();
    });
  });

  container.querySelectorAll('[data-topic-bookmark]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tid = btn.dataset.topicBookmark;
      const bm = store.toggleBookmark({
        chapterId: chapter.id,
        topicId: tid,
        titleSi: `${chapter.titleSi} — ${btn.dataset.topicTitle}`,
        chapterNum: chapter.number,
      });
      btn.classList.toggle('btn-active', bm);
      btn.innerHTML = icon(bm ? 'bookmarkFill' : 'bookmark', 17);
      showToast(bm ? 'මාතෘකාව සුරැකුණි.' : 'සුරැකුම ඉවත් කරන ලදී.');
    });
  });

  container.querySelectorAll('[data-topic-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const tid = btn.dataset.topicCopy;
      const topic = (chapter.topics || []).find((t) => t.id === tid);
      if (!topic) return;
      const txt = [
        `${topic.number} ${topic.titleSi}`,
        ...(topic.paragraphsSi || []),
        ...(topic.interpretationSi || []),
      ].join('\n\n');
      try {
        await navigator.clipboard.writeText(txt);
        showToast('මාතෘකාවේ පෙළ පිටපත් කරන ලදී!');
      } catch {
        showToast('පිටපත් කිරීමට නොහැකි විය.');
      }
    });
  });

  container.querySelectorAll('[data-topic-link]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const tid = btn.dataset.topicLink;
      const url = `${location.origin}${location.pathname}${chapterUrl(chapter.id, tid)}`;
      try {
        await navigator.clipboard.writeText(url);
        showToast('මාතෘකා සබැඳිය පිටපත් කරන ලදී!');
      } catch {
        showToast(url);
      }
    });
  });

  // Wire Quiz interaction
  const quizEl = container.querySelector('#chapter-quiz');
  if (quizEl) {
    const questions = quizEl.querySelectorAll('.quiz-question');
    const scoreBadge = quizEl.querySelector('#quiz-score-badge');
    const answered = new Map();

    questions.forEach((qEl) => {
      const qi = Number(qEl.dataset.qi);
      const ans = Number(qEl.dataset.answer);
      const explain = qEl.querySelector('.quiz-explain');
      const opts = qEl.querySelectorAll('.quiz-opt');

      opts.forEach((opt) => {
        opt.addEventListener('click', () => {
          if (answered.has(qi)) return;
          const chosen = Number(opt.dataset.oi);
          const isCorrect = chosen === ans;
          answered.set(qi, isCorrect);
          opts.forEach((o, i) => {
            o.disabled = true;
            if (i === ans) o.classList.add('correct');
            else if (i === chosen && !isCorrect) o.classList.add('wrong');
          });
          if (explain) explain.hidden = false;

          const correctCount = [...answered.values()].filter(Boolean).length;
          scoreBadge.textContent = `ලකුණු: ${correctCount} / ${questions.length}`;
          scoreBadge.className = `badge ${correctCount === questions.length ? 'badge-success' : 'badge-gold'}`;
          if (answered.size === questions.length) {
            store.saveQuizResult(chapter.id, correctCount, questions.length);
          }
        });
      });
    });
  }

  // Smooth scroll to active topic if requested via unique URL
  if (activeTopicId) {
    requestAnimationFrame(() => {
      const el = container.querySelector(`#topic-${CSS.escape(activeTopicId)}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  } else {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}
