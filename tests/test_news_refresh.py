import datetime as dt
import importlib.util
import unittest
spec = importlib.util.spec_from_file_location('refresh', 'scripts/refresh-news.py')
mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
class FeedTests(unittest.TestCase):
 def test_rejects_unsafe_hosts_future_dates_and_duplicates(self):
  def item(url,date,title='Title'):
   return f'<item><title>{title}</title><link>{url}</link><pubDate>{date}</pubDate></item>'
  good=item('https://www.npr.org/story','Tue, 08 Dec 2026 12:00:00 +0000','A &amp; B')
  raw='<rss><channel>'+good+good+item('https://npr.org.evil.test/story','Tue, 08 Dec 2026 12:00:00 +0000')+item('https://npr.org/future','Tue, 08 Dec 2036 12:00:00 +0000')+item('javascript:alert(1)','Tue, 08 Dec 2026 12:00:00 +0000')+'</channel></rss>'
  rows=mod.parse_feed(raw,'NPR','npr.org',dt.datetime(2026,12,8,22,tzinfo=dt.timezone.utc))
  self.assertEqual(len(rows),1);self.assertEqual(rows[0]['title'],'A & B')
if __name__=='__main__':unittest.main()
