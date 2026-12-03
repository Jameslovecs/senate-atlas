import re,json,xml.etree.ElementTree as ET,urllib.request,concurrent.futures,pathlib
from bs4 import BeautifulSoup
root=pathlib.Path(__file__).resolve().parents[1]
xml=ET.parse('/tmp/senate-context.xml').getroot()
txt=open('/tmp/senate-directory.txt').read()
soup=BeautifulSoup(open('/tmp/senate-committees.html').read(),'html.parser')
comm={}
for a in soup.select('a[name]'):
 block=a.parent.parent
 arr=[]
 for strong in block.select('strong'):
  link=strong.find('a')
  if link and 'committee_memberships_' in link.get('href',''):
   arr.append({'name':strong.get_text(' ',strip=True),'url':'https://www.senate.gov'+link['href']})
 if arr: comm[a['name']]=arr
members=[]
for m in xml.findall('member'):
 d={c.tag:(c.text or '').strip() for c in m};name=d['first_name']+' '+d['last_name'];last=d['last_name'].upper()
 pattern=r'(?m)^([A-Z][A-Z .’\'()\-\n]*'+re.escape(last)+r'), (?:Democrat|Republican|Independent),'
 hits=list(re.finditer(pattern,txt))
 chosen=next((h for h in hits if d['first_name'].split()[0].upper() in h.group(1)),None)
 if not chosen and len(hits)==1: chosen=hits[0]
 bio=''
 if chosen:
  bio=txt[chosen.start():].split('Congressional Office')[0]
  bio=re.sub(r'(\w)-\n(\w)',r'\1\2',bio)
  bio=re.sub(r'\s+',' ',bio).strip()
  if len(bio)>6000: bio=''
 sections={}
 if bio:
  labels=list(re.finditer(r'(education|professional history|military service|election history|professional|committees):',bio,re.I))
  for i,h in enumerate(labels):
   sections[h.group(1).lower()]=bio[h.end():labels[i+1].start() if i+1<len(labels) else len(bio)].strip(' ;')
 d.update(name=name,id=d['bioguide_id'],bio=bio,sections=sections,committees=comm.get(d['last_name']+d['state'],[]))
 members.append(d)
(root/'dist/data.json').write_text(json.dumps({'retrieved':'2026-12-03','bioEdition':'2026-02-20','members':members},ensure_ascii=False))
print('Members',len(members),'Biographies',sum(bool(m['bio']) for m in members),'Committees',sum(bool(m['committees']) for m in members))
print('Missing bios',[m['name'] for m in members if not m['bio']])
def portrait(m):
 try:
  url='https://raw.githubusercontent.com/unitedstates/images/gh-pages/congress/225x275/'+m['id']+'.jpg'
  data=urllib.request.urlopen(url,timeout=15).read();(root/'dist/portraits'/ (m['id']+'.jpg')).write_bytes(data)
  return True
 except Exception:return False
with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex: print('Portraits',sum(ex.map(portrait,members)))
