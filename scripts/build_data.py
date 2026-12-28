#!/usr/bin/env python3
"""
Build and validate data/book-index.json and data/search-index.json
from all chapter JSON files in data/chapters/.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHAPTERS_DIR = os.path.join(ROOT, 'data', 'chapters')
DATA_DIR = os.path.join(ROOT, 'data')

REQUIRED_KEYS = ['id', 'number', 'titleSi', 'titleEn', 'topics']


def count_words(text):
    return len(text.split()) if text else 0


def main():
    files = sorted(f for f in os.listdir(CHAPTERS_DIR) if f.endswith('.json'))
    chapters_meta = []
    search_index = []
    glossary = []
    seen_numbers = set()
    total_topics = 0
    errors = []

    for fname in files:
        path = os.path.join(CHAPTERS_DIR, fname)
        try:
            with open(path, encoding='utf-8') as f:
                ch = json.load(f)
        except Exception as exc:
            errors.append(f'{fname}: JSON parse error: {exc}')
            continue

        for k in REQUIRED_KEYS:
            if k not in ch:
                errors.append(f'{fname}: missing required key "{k}"')

        num = ch.get('number')
        seen_numbers.add(num)
        cid = ch.get('id')
        topics = ch.get('topics', [])
        total_topics += len(topics)

        # Estimate word count across all Sinhala content in this chapter
        wc = count_words(ch.get('judgment', {}).get('si', '')) + count_words(ch.get('summarySi', ''))
        topic_summaries = []

        for t in topics:
            body_parts = list(t.get('paragraphsSi', []))
            body_parts.extend(t.get('interpretationSi', []))
            if t.get('quote', {}).get('textSi'):
                body_parts.append(t['quote']['textSi'])
            for ex in t.get('subExamples', []):
                body_parts.append(f"{ex.get('titleSi', '')} {ex.get('textSi', '')}")
            body_parts.extend(t.get('keyPointsSi', []))
            full_text = ' '.join(body_parts)
            wc += count_words(full_text)

            topic_summaries.append({
                'id': t.get('id'),
                'number': t.get('number'),
                'kind': t.get('kind', 'intro'),
                'titleSi': t.get('titleSi', ''),
                'titleEn': t.get('titleEn', ''),
            })

            search_index.append({
                'type': 'topic',
                'chapterId': cid,
                'chapterNum': num,
                'topicId': t.get('id'),
                'kind': t.get('kind', 'intro'),
                'titleSi': f"{t.get('number', '')} {t.get('titleSi', '')}".strip(),
                'titleEn': t.get('titleEn', ''),
                'text': full_text[:1800],
            })

        terms = ch.get('terms', [])
        for tm in terms:
            glossary.append({
                'termSi': tm.get('termSi', ''),
                'termEn': tm.get('termEn', ''),
                'definitionSi': tm.get('definitionSi', ''),
                'chapterId': cid,
                'chapterNum': num,
            })
            search_index.append({
                'type': 'term',
                'chapterId': cid,
                'chapterNum': num,
                'titleSi': tm.get('termSi', ''),
                'titleEn': tm.get('termEn', ''),
                'text': tm.get('definitionSi', ''),
            })

        reading_minutes = max(2, round(wc / 130))

        chapters_meta.append({
            'id': cid,
            'number': num,
            'type': ch.get('type', 'law' if num else 'preface'),
            'slug': ch.get('slug', cid),
            'file': fname,
            'bookPages': ch.get('bookPages', ''),
            'titleSi': ch.get('titleSi', ''),
            'titleEn': ch.get('titleEn', ''),
            'subtitleSi': ch.get('subtitleSi', ''),
            'summarySi': ch.get('summarySi', ''),
            'judgmentSi': ch.get('judgment', {}).get('si', ''),
            'topicCount': len(topics),
            'termCount': len(terms),
            'wordCount': wc,
            'readingMinutes': reading_minutes,
            'hasQuiz': bool(ch.get('learningAids', {}).get('quiz')),
            'uncertaintyCount': len(ch.get('uncertaintyNotes', [])),
            'topics': topic_summaries,
        })

        search_index.append({
            'type': 'chapter',
            'chapterId': cid,
            'chapterNum': num,
            'titleSi': ch.get('titleSi', ''),
            'titleEn': ch.get('titleEn', ''),
            'text': f"{ch.get('judgment', {}).get('si', '')} {ch.get('summarySi', '')}",
        })

    chapters_meta.sort(key=lambda c: c['number'])
    glossary.sort(key=lambda g: g['termEn'].lower())

    missing = [n for n in range(0, 49) if n not in seen_numbers]

    book_index = {
        'book': {
            'titleSi': 'බලයේ නීති 48',
            'titleEn': 'The 48 Laws of Power',
            'author': 'Robert Greene & Joost Elffers',
            'edition': 'Profile Books (2000 Paperback / 1998 First Edition)',
            'language': 'si',
        },
        'totalChapters': len(chapters_meta),
        'totalTopics': total_topics,
        'totalTerms': len(glossary),
        'missingNumbers': missing,
        'chapters': chapters_meta,
        'glossary': glossary,
    }

    with open(os.path.join(DATA_DIR, 'book-index.json'), 'w', encoding='utf-8') as f:
        json.dump(book_index, f, ensure_ascii=False, indent=2)

    with open(os.path.join(DATA_DIR, 'search-index.json'), 'w', encoding='utf-8') as f:
        json.dump(search_index, f, ensure_ascii=False)

    print(f'Chapters built : {len(chapters_meta)} / 49')
    print(f'Total topics   : {total_topics}')
    print(f'Total terms    : {len(glossary)}')
    print(f'Search entries : {len(search_index)}')
    if missing:
        print(f'MISSING chapters: {missing}')
    else:
        print('COMPLETE! All chapters 0..48 accounted for.')
    if errors:
        print('ERRORS:')
        for e in errors:
            print('  -', e)
        sys.exit(1)


if __name__ == '__main__':
    main()
