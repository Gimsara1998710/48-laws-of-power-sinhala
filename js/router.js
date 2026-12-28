// Lightweight hash-based SPA router with unique chapter & topic URLs
export function parseRoute() {
  const raw = (location.hash || '#/').replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const params = new URLSearchParams(queryPart || '');
  const segments = pathPart.split('/').filter(Boolean);

  if (segments.length === 0) return { name: 'home', params };
  if (segments[0] === 'chapter' && segments[1]) {
    if (segments[2] === 'topic' && segments[3]) {
      return { name: 'chapter', chapterId: segments[1], topicId: segments[3], params };
    }
    return { name: 'chapter', chapterId: segments[1], topicId: null, params };
  }
  if (segments[0] === 'search') return { name: 'search', query: params.get('q') || '', params };
  if (segments[0] === 'glossary') return { name: 'glossary', params };
  if (segments[0] === 'bookmarks') return { name: 'bookmarks', params };
  if (segments[0] === 'stats') return { name: 'stats', params };
  return { name: 'home', params };
}

export function navigate(hash) {
  if (location.hash === hash) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = hash;
  }
}

export function chapterUrl(chapterId, topicId = null) {
  return topicId ? `#/chapter/${chapterId}/topic/${topicId}` : `#/chapter/${chapterId}`;
}
