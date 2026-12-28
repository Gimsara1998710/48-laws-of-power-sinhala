// Content loader, caching, search highlighting, and Markdown export helpers
let bookIndexCache = null;
let searchIndexCache = null;
const chapterCache = new Map();

export async function getBookIndex() {
  if (bookIndexCache) return bookIndexCache;
  const res = await fetch('./data/book-index.json');
  if (!res.ok) throw new Error('book-index.json පූරණය කළ නොහැක.');
  bookIndexCache = await res.json();
  return bookIndexCache;
}

export async function getSearchIndex() {
  if (searchIndexCache) return searchIndexCache;
  const res = await fetch('./data/search-index.json');
  if (!res.ok) throw new Error('search-index.json පූරණය කළ නොහැක.');
  searchIndexCache = await res.json();
  return searchIndexCache;
}

export async function getChapter(chapterId) {
  if (chapterCache.has(chapterId)) return chapterCache.get(chapterId);
  const idx = await getBookIndex();
  const meta = idx.chapters.find((c) => c.id === chapterId || c.slug === chapterId);
  if (!meta) throw new Error(`පරිච්ඡේදය හමු නොවීය: ${chapterId}`);
  const res = await fetch(`./data/chapters/${meta.file}`);
  if (!res.ok) throw new Error(`පරිච්ඡේද ගොනුව පූරණය කළ නොහැක: ${meta.file}`);
  const data = await res.json();
  chapterCache.set(chapterId, data);
  chapterCache.set(data.id, data);
  return data;
}

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function highlightText(text, query) {
  const safe = escapeHtml(text || '');
  const trimmed = (query || '').trim();
  if (!trimmed) return safe;
  const tokens = trimmed
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!tokens.length) return safe;
  const re = new RegExp(`(${tokens.join('|')})`, 'gi');
  return safe.replace(re, '<mark>$1</mark>');
}

export function estimateReadingMinutes(wordCountOrChars) {
  // Sinhala reading speed ~110-140 words/min (~700 chars/min)
  const mins = Math.max(1, Math.round(wordCountOrChars / 140));
  return mins;
}

export function chapterToMarkdown(chapter) {
  const lines = [
    `# ${chapter.number === 0 ? 'පෙරවදන' : `නීතිය ${String(chapter.number).padStart(2, '0')}`}: ${chapter.titleSi}`,
    `_${chapter.titleEn}_ (මුල් පොතේ පිටු: ${chapter.bookPages || '—'})`,
    '',
  ];
  if (chapter.judgment?.si) {
    lines.push('## මූලික විනිශ්චය (Judgment)', `> ${chapter.judgment.si}`, '');
  }
  if (chapter.summarySi) {
    lines.push('## සාරාංශය', chapter.summarySi, '');
  }
  (chapter.topics || []).forEach((t) => {
    lines.push(`## ${t.number} ${t.titleSi}`);
    if (t.titleEn) lines.push(`_${t.titleEn}_`);
    lines.push('');
    (t.paragraphsSi || []).forEach((p) => lines.push(p, ''));
    if (t.interpretationSi?.length) {
      lines.push(`### ${t.interpretationTitleSi || 'විග්‍රහය'}`, '');
      t.interpretationSi.forEach((p) => lines.push(p, ''));
    }
    if (t.subExamples?.length) {
      t.subExamples.forEach((ex) => {
        lines.push(`**${ex.titleSi}:** ${ex.textSi}`, '');
      });
    }
    if (t.quote?.textSi) {
      lines.push(`> "${t.quote.textSi}" — ${t.quote.attribution || ''}`, '');
    }
    if (t.keyPointsSi?.length) {
      lines.push('**ප්‍රධාන කරුණු:**');
      t.keyPointsSi.forEach((kp) => lines.push(`- ${kp}`));
      lines.push('');
    }
  });
  if (chapter.terms?.length) {
    lines.push('## වැදගත් පද (Glossary)');
    chapter.terms.forEach((tm) => {
      lines.push(`- **${tm.termSi} (${tm.termEn}):** ${tm.definitionSi}`);
    });
    lines.push('');
  }
  if (chapter.learningAids?.disclaimerSi) {
    lines.push('---', `_${chapter.learningAids.disclaimerSi}_`, '');
    if (chapter.learningAids.keyTakeawaysSi?.length) {
      lines.push('### ප්‍රධාන පාඩම්');
      chapter.learningAids.keyTakeawaysSi.forEach((k) => lines.push(`- ${k}`));
      lines.push('');
    }
    if (chapter.learningAids.practicalExampleSi) {
      lines.push('### ප්‍රායෝගික උදාහරණය', chapter.learningAids.practicalExampleSi, '');
    }
  }
  return lines.join('\n');
}

export function downloadTextFile(filename, content, mime = 'text/markdown;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatKindLabel(kind) {
  const map = {
    judgment: 'විනිශ්චය',
    transgression: 'උල්ලංඝනය',
    observance: 'අනුගමනය',
    keys: 'බලයේ යතුරු',
    image: 'රූපකය',
    authority: 'උපුටා දැක්වීම',
    reversal: 'ප්‍රතිවිරුද්ධය',
    part: 'කොටස',
    fable: 'උපමා කථාව',
    intro: 'හැඳින්වීම',
  };
  return map[kind] || 'මාතෘකාව';
}

export function getChapterLabel(num) {
  return num === 0 ? 'පෙරවදන' : `නීතිය ${String(num).padStart(2, '0')}`;
}
