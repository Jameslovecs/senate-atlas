"""Publishing gate: freshness, provenance and translated-title integrity."""
import datetime as dt,hashlib,json
from pathlib import Path
from translation_quality import evaluate, VERSION

def check_feed(data,now):
    errors=[];ids=set();held=0
    if not data.get('items'):errors.append('empty_feed')
    successful=[s for s in data.get('sources',[]) if s.get('ok') and s.get('checkedAt') and now-dt.datetime.fromisoformat(s['checkedAt'])<dt.timedelta(hours=12)]
    if not successful:errors.append('no_fresh_source')
    for item in data.get('items',[]):
        if item['id'] in ids:errors.append('duplicate_id')
        ids.add(item['id'])
        date=dt.datetime.fromisoformat(item['publishedAt'])
        if date>now+dt.timedelta(minutes=5) or now-date>dt.timedelta(days=14):errors.append('invalid_age:'+item['id'])
        t=item.get('translation',{})
        if t.get('sourceHash')!=hashlib.sha256(item['title'].encode()).hexdigest():errors.append('translation_source_mismatch:'+item['id'])
        if t.get('status')=='passed':
            if t.get('evalVersion')!=VERSION or evaluate(item['title'],item.get('titleZh')):errors.append('invalid_translation:'+item['id'])
        elif t.get('status')=='held' and not item.get('titleZh'):held+=1
        else:errors.append('missing_translation_state:'+item['id'])
    if held>max(2,len(data.get('items',[]))//4):errors.append('too_many_held_translations')
    return errors

def main():
    data=json.loads(Path('data/news-wire.json').read_text());errors=check_feed(data,dt.datetime.now(dt.timezone.utc))
    Path('artifacts').mkdir(exist_ok=True)
    Path('artifacts/feed-eval.json').write_text(json.dumps({'passed':not errors,'errors':errors,'items':len(data['items'])},indent=2)+'\n')
    print('Feed quality:', 'PASS' if not errors else errors)
    if errors:raise SystemExit(1)
if __name__=='__main__':main()
