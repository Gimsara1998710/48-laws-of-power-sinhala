import { downloadTextFile, escapeHtml, getChapterLabel } from '../data.js';
import { icon } from '../icons.js';
import { chapterUrl } from '../router.js';
import { store } from '../store.js';

export function renderStats(bookIndex, container, helpers) {
  const { showToast, refreshSidebar } = helpers;

  function draw() {
    const st = store.get();
    const chapters = bookIndex.chapters || [];
    const totalCh = chapters.length;
    const totalTopics = bookIndex.totalTopics || 0;
    const doneCh = st.completedChapters.length;
    const pct = totalCh ? Math.round((doneCh / totalCh) * 100) : 0;

    const quizEntries = Object.entries(st.quizResults || {});
    const quizCorrect = quizEntries.reduce((s, [, v]) => s + (v.correct || 0), 0);
    const quizTotal = quizEntries.reduce((s, [, v]) => s + (v.total || 0), 0);
    const quizPct = quizTotal ? Math.round((quizCorrect / quizTotal) * 100) : 0;

    container.innerHTML = `
      <div class="view-container">
        <div class="chapter-header">
          <div class="chapter-eyebrow">
            <span class="badge badge-teal">${icon('chart', 13)} කියවීමේ ප්‍රගතිය</span>
          </div>
          <h1>ඉගෙනුම් සංඛ්‍යාලේඛන පුවරුව</h1>
          <p class="chapter-subtitle">ඔබගේ සියලුම ප්‍රගති දත්ත ආරක්ෂිතව ඔබගේ උපාංගයේ (LocalStorage) පමණක් ගබඩා වේ.</p>
          <div class="chapter-toolbar">
            <button type="button" class="btn btn-secondary btn-sm" id="export-progress-btn">
              ${icon('download', 15)} ප්‍රගතිය බාගත කරන්න (.json)
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="reset-progress-btn" style="color:var(--danger);">
              ${icon('trash', 15)} ප්‍රගතිය යළි පිහිටුවන්න
            </button>
          </div>
        </div>

        <section class="stats-grid">
          <div class="stat-card" data-tone="crimson">
            <div class="stat-label">සමස්ත සම්පූර්ණත්වය</div>
            <div class="stat-value">${pct}%</div>
            <div class="mini-progress-track" style="margin-top:8px">
              <div class="mini-progress-fill" style="width:${pct}%"></div>
            </div>
          </div>
          <div class="stat-card" data-tone="indigo">
            <div class="stat-label">සම්පූර්ණ පරිච්ඡේද</div>
            <div class="stat-value">${doneCh} / ${totalCh}</div>
            <div class="stat-sub">සම්පූර්ණ මාතෘකා: ${st.completedTopics.length} / ${totalTopics}</div>
          </div>
          <div class="stat-card" data-tone="gold">
            <div class="stat-label">ප්‍රශ්නාවලි නිරවද්‍යතාව</div>
            <div class="stat-value">${quizTotal ? `${quizPct}%` : '—'}</div>
            <div class="stat-sub">${quizTotal ? `${quizCorrect} / ${quizTotal} නිවැරදියි (${quizEntries.length} පරි.)` : 'තවමත් ප්‍රශ්නාවලියක් කර නොමැත'}</div>
          </div>
          <div class="stat-card" data-tone="teal">
            <div class="stat-label">කියවීමේ කාලය</div>
            <div class="stat-value">වි. ${st.readingMinutes || 0}</div>
            <div class="stat-sub">ක්‍රියාකාරී දින: ${st.streakDays.length}</div>
          </div>
        </section>

        <div class="section-head">
          <h2>පරිච්ඡේද 49 හි සිතියම</h2>
          <div style="display:flex;gap:8px;font-size:0.78rem;">
            <span class="badge badge-success">සම්පූර්ණයි</span>
            <span class="badge badge-gold">ආරම්භ කළ</span>
            <span class="badge badge-muted">නොකියවූ</span>
          </div>
        </div>

        <div class="chapter-matrix">
          ${chapters.map((ch) => {
            const isDone = st.completedChapters.includes(ch.id);
            const isStarted = !isDone && st.recent.some((r) => r.chapterId === ch.id);
            const cls = isDone ? 'done' : isStarted ? 'started' : '';
            return `
              <a href="${chapterUrl(ch.id)}" class="matrix-cell ${cls}" title="${escapeHtml(getChapterLabel(ch.number))}: ${escapeHtml(ch.titleSi)}">
                <span>${ch.number === 0 ? 'පෙර' : String(ch.number).padStart(2, '0')}</span>
              </a>
            `;
          }).join('')}
        </div>
      </div>
    `;

    container.querySelector('#export-progress-btn').addEventListener('click', () => {
      downloadTextFile('48-laws-sinhala-progress.json', store.exportData(), 'application/json;charset=utf-8');
      showToast('ප්‍රගති දත්ත බාගත විය!');
    });

    container.querySelector('#reset-progress-btn').addEventListener('click', () => {
      if (!confirm('ඔබගේ සියලුම පිටු සලකුණු, කියවීමේ ප්‍රගතිය සහ ප්‍රශ්නාවලි ලකුණු මැකීමට අවශ්‍යද?')) return;
      store.resetProgress();
      refreshSidebar();
      showToast('ප්‍රගතිය යළි පිහිටුවන ලදී.');
      draw();
    });
  }
  draw();
}
