from collections import Counter
from pathlib import Path
import json

here = Path(__file__).resolve().parent
archive = here.parent / '2026-12-16-whole-body'
knowledge = here.parents[1] / 'knowledge'


def read(path):
    return json.loads(path.read_text())


def records(folder):
    return [r for path in sorted((archive / folder).glob('*.json')) for r in read(path)]


queries = {r['muscle']: set(map(str, r['pmids'])) for r in records('queries')
           if r['muscle'] in {'extensor_carpi_ulnaris', 'flexor_carpi_ulnaris'}}
papers = {str(p['pmid']): p for p in records('papers')}
rows = read(here / 'screening.json')
by_id = {r['pmid']: r for r in rows}
assert set(by_id) == set.union(*queries.values())
assert len(queries) == 2 and len(rows) == len(by_id) == 80
assert Counter(r['decision'] for r in rows) == dict(exclude=37, background=17, boundary=15, context=8, notice=3)
for r in rows:
    assert papers[r['pmid']]['screen'] == r['prior'] and r['reason']
    assert set(r['topics']) == {k for k, ids in queries.items() if r['pmid'] in ids}
    if r['prior'] == 'check_notice':
        assert r['decision'] == 'notice' and r['related']
    if 'design' in r:
        assert r['design'] and r['finding'] and r['limit']
assert sum('design' in r for r in rows) == 18
guide = read(knowledge / 'wrist-observation.json')
assert set(guide['references']) == {r['pmid'] for r in rows if r['decision'] == 'context'}
assert set(guide['references']) == {k for c in guide['contexts'].values() for k in c['studies']}
assert set(guide['landmarks']) == set(read(knowledge / 'wrist.json')['muscles'])
assert set(guide['contexts']) == set(read(knowledge / 'wrist-contexts.json'))
demos = {r['id']: r for r in read(knowledge / 'wrist-demos.json')['items']}
video = read(here / 'frames.json')
assert len(video['videos']) == len(demos) == 13
assert {r['id'] for r in video['videos']} == set(demos)
for r in video['videos']:
    assert r['url'] == demos[r['id']]['url']
    assert len(set(r['sampleSeconds'])) == 5 and sorted(r['sampleSeconds']) == r['sampleSeconds']
    assert all(r[k] for k in ['motion', 'support', 'application'])
assert demos['11']['directions'] == ['extend', 'ulnar']
gaps = read(here / 'gaps.json')
extra = {k for g in gaps for k, _ in g['studies']} - by_id.keys()
unscreened = {k for k, v in papers.items() if v['screen'] == 'unscreened'}
print('Original records', len(papers), 'original unscreened', len(unscreened))
print('Review of ECU/FCU', len(rows), 'newly screened', len(unscreened & by_id.keys()))
print('Additional records from unscreened pool', sorted(extra & unscreened))
print('Remaining unscreened in original pool', len(unscreened - by_id.keys() - extra))
print('Verified study links, video observations, landmarks and context mapping')
