"""Merge reviewed question imports (../interview-import/out*.json, decision == "add") into the practice bank.

Each new question goes into its topic in src/data/interviewPractice.json, and into src/data/interviewOrder.json
right after the last existing question of the same level, so topics keep their easy-to-hard order.
Usage: python3 scripts/interview/merge_imports.py ../interview-import/out1.json [...]
"""
import json, re, sys

PRACTICE = 'src/data/interviewPractice.json'
ORDER = 'src/data/interviewOrder.json'
LEVELS = ['junior', 'mid', 'senior', 'staff']
BANNED = re.compile(r'\b(delve|crucial|landscape|leverage|robust|seamless|in today\'s)\b', re.I)
COMPANY = re.compile(r'\b(Anthropic|OpenAI|Google|DeepMind|Meta|xAI|Mistral|Cohere|DeepSeek|Moonshot|Alibaba|Microsoft|Amazon|Apple|NVIDIA|Tesla|Uber|Netflix|Airbnb|Perplexity|Cognition)\b')


def slug(text: str) -> str:
    return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')[:60]


def main(paths: list[str]) -> None:
    practice = json.load(open(PRACTICE))
    order = json.load(open(ORDER))
    topics = {t['id']: t for t in practice['topics']}
    seen = {q['title'].strip().lower() for t in practice['topics'] for q in t['questions']}
    level_of = {q['id']: q.get('level', 'mid') for t in practice['topics'] for q in t['questions']}
    added, rejected = 0, []
    for path in paths:
        for row in json.load(open(path)):
            if row.get('decision') != 'add':
                continue
            q, topic = row.get('question') or {}, row.get('topic')
            title, answer, points = q.get('title', '').strip(), q.get('answer', '').strip(), q.get('keyPoints') or []
            words = len(answer.split())
            problem = (
                'unknown topic' if topic not in topics else
                'duplicate title' if title.lower() in seen else
                'answer length %d' % words if not 60 <= words <= 260 else
                'keyPoints' if not 3 <= len(points) <= 6 else
                'level' if q.get('level') not in LEVELS else
                'banned word' if BANNED.search(answer + title) else
                'company name' if COMPANY.search(title + answer) else None
            )
            if problem:
                rejected.append((path, row.get('n'), problem, title[:70]))
                continue
            qid = f"ext:{topic}:{slug(title)}"
            topics[topic]['questions'].append({
                'id': qid, 'title': title, 'answer': answer, 'level': q['level'],
                'keyPoints': points, 'difficulty': q.get('difficulty', 'medium'),
            })
            seen.add(title.lower())
            level_of[qid] = q['level']
            ids = order.setdefault(topic, [x['id'] for x in topics[topic]['questions'][:-1]])
            rank = LEVELS.index(q['level'])
            pos = max((i + 1 for i, x in enumerate(ids) if LEVELS.index(level_of.get(x, 'mid')) <= rank), default=0)
            ids.insert(pos, qid)
            added += 1
    open(PRACTICE, 'w').write(json.dumps(practice, indent=2, ensure_ascii=False) + '\n')
    open(ORDER, 'w').write(json.dumps(order, indent=1, ensure_ascii=False) + '\n')
    print(f'added {added}, rejected {len(rejected)}')
    for r in rejected:
        print('  rejected', *r)


if __name__ == '__main__':
    main(sys.argv[1:])
