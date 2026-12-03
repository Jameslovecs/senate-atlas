import json,re,unicodedata
from bs4 import BeautifulSoup
from urllib.parse import unquote
p='dist/data.json';x=json.load(open(p));html=open('/tmp/senate-committees.html').read()
def norm(s):return ''.join(c for c in unicodedata.normalize('NFKD',unquote(s)) if not unicodedata.combining(c)).replace(' ','').lower()
chunks=re.split(r'<a name="([^"]+)">',html);mapping={}
for i in range(1,len(chunks),2):
 soup=BeautifulSoup(chunks[i+1],'html.parser');arr=[]
 for st in soup.select('strong'):
  a=st.find('a')
  if a and 'committee_memberships_' in a.get('href',''):arr.append({'name':st.get_text(' ',strip=True),'url':'https://www.senate.gov'+a['href']})
 mapping[norm(chunks[i])]=arr
for m in x['members']:
 m['committees']=mapping.get(norm(m['last_name']+m['state']),[])
 m['bio']=re.sub(r'^SENATORS\s+','',m['bio'])
 if m['first_name'].split()[0].upper() not in m['bio'].split(',')[0]:print('Name difference:',m['name'],m['bio'][:100])
 if m['name']=='Darline Graham':
  m['bio']='';m['sections']={}
  from pathlib import Path
  portrait=Path('dist/portraits')/(m['id']+'.jpg')
  if portrait.exists():portrait.unlink()
print('banking',sum(any('SSBK' in c['url'] for c in m['committees']) for m in x['members']))
print('missing committee',[m['name'] for m in x['members'] if not m['committees']])
json.dump(x,open(p,'w'),ensure_ascii=False)
