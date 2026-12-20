import copy,datetime as dt,hashlib,importlib.util,json,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path('scripts').resolve()))
from translation_quality import evaluate,VERSION
spec=importlib.util.spec_from_file_location('eval_news','scripts/eval-news.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
class QualityTests(unittest.TestCase):
 def test_fixed_examples_reject_meaning_changing_mutations(self):
  for case in json.loads(Path('data/translation-eval-cases.json').read_text()):
   self.assertTrue(evaluate(case['en'],case['bad']),case['id'])
 def test_language_and_missing_translation(self):
  self.assertIn('missing_translation',evaluate('House votes',None))
  self.assertIn('not_chinese',evaluate('House votes','House votes'))
  self.assertIn('numbers_changed',evaluate('Senate votes 51-49','参议院以52比48票表决'))
  self.assertEqual(evaluate('House overrides veto. Senate comes next','众议院推翻否决，下一步由参议院表决。'),[])
 def test_legitimate_numbers_dates_and_uncertainty(self):
  self.assertEqual(evaluate('Senate may vote','参议院可能表决'),[])
  self.assertEqual(evaluate('Spend $3.9B','支出39亿美元'),[])
  self.assertEqual(evaluate('Supreme Court to hear on December 19','最高法院将于12月19日审理'),[])
 def test_observed_live_translation_regressions(self):
  self.assertEqual(evaluate("Tense moments at Turning Point USA's 'America Fest'", 'Turning Point USA“美国节”现场紧张时刻'), [])
  self.assertEqual(evaluate('Hearing on Dec. 31', '听证会将于12月31日举行'), [])
  self.assertEqual(evaluate('A U.S. soldier was convicted', '一名美国士兵被定罪'), [])
  self.assertEqual(evaluate('Deport 2 people on Dec. 31', '12月31日驱逐两人'), [])
  self.assertEqual(evaluate('Cuts face a 2-year delay', '削减计划推迟两年'), [])
  self.assertIn('numbers_changed', evaluate('Cuts face a 2-year delay', '削减计划推迟三年'))
  self.assertIn('untranslated_news_word', evaluate('Rubio moves to deport thousands', '鲁比奥拟 deport 数千人'))
  self.assertEqual(evaluate('Rubio moves to deport thousands', '鲁比奥拟驱逐数千人出境'), [])
  self.assertIn('thousands_magnitude_changed', evaluate('Rubio moves to deport thousands', '鲁比奥拟驱逐数万人出境'))
 def test_white_house_is_not_the_house_of_representatives(self):
  self.assertEqual(evaluate('White House announces policy','白宫宣布新政策'),[])
 def test_feed_health_rejects_stale_duplicate_and_wrong_source_translation(self):
  now=dt.datetime(2026,12,17,18,tzinfo=dt.timezone.utc)
  title='House votes';item={'id':'test','title':title,'titleZh':'众议院进行表决','publishedAt':now.isoformat(),'translation':{'status':'passed','evalVersion':VERSION,'sourceHash':hashlib.sha256(title.encode()).hexdigest()}}
  data={'items':[item],'sources':[{'ok':True,'checkedAt':now.isoformat()}]}
  self.assertEqual(mod.check_feed(data,now),[])
  bad=copy.deepcopy(data);bad['items'][0]['title']='Senate votes';self.assertTrue(any('source_mismatch' in x for x in mod.check_feed(bad,now)))
  bad=copy.deepcopy(data);bad['items']*=2;self.assertIn('duplicate_id',mod.check_feed(bad,now))
  self.assertIn('no_fresh_source',mod.check_feed(data,now+dt.timedelta(days=2)))
  bad=copy.deepcopy(data);bad['items'][0]['publishedAt']=(now+dt.timedelta(days=1)).isoformat();self.assertTrue(any('invalid_age' in x for x in mod.check_feed(bad,now)))
if __name__=='__main__':unittest.main()
