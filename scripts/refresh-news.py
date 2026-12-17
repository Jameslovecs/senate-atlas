"""Fetch public RSS headlines only. No article bodies, credentials or AI calls."""
import datetime as dt
import email.utils
import hashlib
import json
from pathlib import Path
import urllib.request
import xml.etree.ElementTree as ET
from urllib.parse import urlparse

SOURCES = [('NPR', 'https://feeds.npr.org/1014/rss.xml', 'npr.org'), ('PBS NewsHour', 'https://www.pbs.org/newshour/feeds/rss/politics', 'pbs.org')]

def parse_feed(raw, name, domain, now):
    items = []
    for node in ET.fromstring(raw).findall('./channel/item'):
        title = ' '.join((node.findtext('title') or '').split())
        url = (node.findtext('link') or '').strip()
        host = urlparse(url).hostname or ''
        if not title or len(title) > 300 or urlparse(url).scheme != 'https' or not (host == domain or host.endswith('.' + domain)):
            continue
        try:
            date = email.utils.parsedate_to_datetime(node.findtext('pubDate') or '').astimezone(dt.timezone.utc)
        except (TypeError, ValueError, OverflowError):
            continue
        if date > now + dt.timedelta(minutes=5) or date < now - dt.timedelta(days=14):
            continue
        items.append({'id': 'wire-' + hashlib.sha256(url.encode()).hexdigest()[:16], 'title': title, 'sourceUrl': url, 'sourceName': name, 'publishedAt': date.isoformat()})
    return sorted({x['sourceUrl']: x for x in items}.values(), key=lambda x: x['publishedAt'], reverse=True)[:10]

def main():
    now = dt.datetime.now(dt.timezone.utc)
    target = Path('data/news-wire.json')
    previous = json.loads(target.read_text()) if target.exists() else {'items': [], 'sources': []}
    # Scheduled builds start from Git, so recover the last published snapshot
    # before fetching. This preserves the last good result through an outage.
    try:
        with urllib.request.urlopen('https://jameslovecs.github.io/senate-atlas/news-wire.json', timeout=15) as response:
            published = json.loads(response.read(500_000))
        domains = {name: domain for name, _, domain in SOURCES}
        if isinstance(published.get('items'), list) and isinstance(published.get('sources'), list):
            clean = []
            for x in published['items'][:100]:
                host = urlparse(x.get('sourceUrl', '')).hostname or ''
                domain = domains.get(x.get('sourceName'), '')
                if domain and (host == domain or host.endswith('.' + domain)) and urlparse(x['sourceUrl']).scheme == 'https' and isinstance(x.get('title'),str) and len(x['title']) <= 300 and isinstance(x.get('id'),str):
                    dt.datetime.fromisoformat(x['publishedAt'])
                    clean.append(x)
            previous = {'items': clean, 'sources': published['sources']}
    except Exception:
        pass  # First deployment or offline: use the committed snapshot.
    items, sources = [], []
    for name, url, domain in SOURCES:
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'CivicAtlas/1.0 (+https://github.com/Jameslovecs/senate-atlas)'})
            with urllib.request.urlopen(req, timeout=25) as response:
                raw = response.read(2_000_001)
            if len(raw) > 2_000_000: raise ValueError('Feed too large')
            entries = parse_feed(raw, name, domain, now)
            if not entries: raise ValueError('No recent valid headlines')
            items.extend(entries)
            sources.append({'name': name, 'url': url, 'checkedAt': now.isoformat(), 'ok': True})
        except Exception as error:
            print(f'{name}: refresh failed ({type(error).__name__}); retaining prior dated headlines')
            items.extend(x for x in previous['items'] if x['sourceName'] == name and now-dt.datetime.fromisoformat(x['publishedAt']) <= dt.timedelta(days=14))
            prior = next((s for s in previous['sources'] if s['name'] == name), {})
            sources.append({'name': name, 'url': url, 'checkedAt': prior.get('checkedAt'), 'ok': False})
    cached = {x['id']: x for x in previous['items']}
    for item in items:
        old = cached.get(item['id'], {})
        if old.get('title') == item['title']:
            for key in ('titleZh', 'translation'):
                if key in old: item[key] = old[key]
    result = {'checkedAt': now.isoformat(), 'items': sorted(items, key=lambda x: x['publishedAt'], reverse=True), 'sources': sources}
    target.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    print(f"Saved {len(items)} dated headlines; {sum(s['ok'] for s in sources)}/{len(sources)} sources refreshed")

if __name__ == '__main__': main()
