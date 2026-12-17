import json,os
from pathlib import Path
lines=['## News quality checks','']
for name in ['translation-eval','feed-eval']:
 path=Path('artifacts',name+'.json')
 if path.exists():
  report=json.loads(path.read_text())
  if name=='translation-eval':
   s=report['summary'];cases=report.get('modelEval',[])
   lines += [f"- Translations: {s['passed']} passed, {s['held']} held.",f"- Model regression cases: {sum(x['passed'] for x in cases)}/{len(cases)} passed."]
  else:lines += [f"- Feed freshness and integrity: {'PASS' if report['passed'] else 'FAIL'}. Items: {report['items']}."]
 else:lines += [f'- {name}: did not complete. See job logs.']
lines += ['', 'Download **news-quality-report** from this run for per-case results. A failed publishing gate keeps the prior public website.']
text='\n'.join(lines)+'\n'
print(text)
if os.environ.get('GITHUB_STEP_SUMMARY'):
 with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as out:out.write(text)
