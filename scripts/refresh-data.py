#!/usr/bin/env python3
"""Fetch official roster/assignments to a review candidate, never directly to production."""
import argparse, datetime, hashlib, json, pathlib, re, unicodedata, urllib.parse, urllib.request, xml.etree.ElementTree as ET
from html.parser import HTMLParser
ROOT = pathlib.Path(__file__).resolve().parents[1]
ROSTER = 'https://www.senate.gov/general/contact_information/senators_cfm.xml'
ASSIGNMENTS = 'https://www.senate.gov/general/committee_assignments/assignments.htm'
def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFKD',urllib.parse.unquote(s)) if not unicodedata.combining(c)).lower().replace(' ','')
class CommitteeParser(HTMLParser):
    def __init__(self):
        super().__init__(); self.strong = 0; self.url = None; self.parts=[]; self.records=[]
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if tag=='strong':self.strong+=1;self.parts=[];self.url=None
        if tag=='a' and self.strong and 'committee_memberships_' in attrs.get('href',''):self.url=urllib.parse.urljoin(ASSIGNMENTS,attrs['href'])
    def handle_data(self,text):
        if self.strong:self.parts.append(text)
    def handle_endtag(self,tag):
        if tag=='strong' and self.strong:
            if self.url:self.records.append({'name':re.sub(r'\s+',' ',' '.join(self.parts)).strip(),'url':self.url})
            self.strong-=1

def download(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'SenateAtlas/1.0 public-records-research'}),timeout=45) as r:return r.read()
def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--output',default='data/candidate');args=parser.parse_args()
    out=(ROOT/args.output).resolve();out.mkdir(parents=True,exist_ok=True)
    if out==ROOT/'data':raise SystemExit('Use a candidate folder; review changes before replacing live data.')
    old=json.loads((ROOT/'data/senators.json').read_text());previous={m['id']:m for m in old['members']}
    roster=download(ROSTER);html=download(ASSIGNMENTS);tree=ET.fromstring(roster)
    chunks=re.split(r'<a name="([^"]+)">',html.decode());committees={}
    for i in range(1,len(chunks),2):
        c=CommitteeParser();c.feed(chunks[i+1]);committees[norm(chunks[i])]=c.records
    if len(committees)<90:raise SystemExit('Unexpected committee page structure; candidate not written.')
    members=[];identity_changes=[]
    for node in tree.findall('member'):
        m={child.tag:(child.text or '').strip() for child in node};m['id']=m['bioguide_id'];m['name']=m['first_name']+' '+m['last_name']
        if m['id']=='K000383':m['name']='Angus S. King, Jr.'
        prior=previous.get(m['id']);same=prior and norm(prior['name'])==norm(m['name'])
        m['bio']=prior['bio'] if same else '';m['sections']=prior['sections'] if same else {}
        m['committees']=committees.get(norm(m['last_name']+m['state']),[])
        if prior and not same:identity_changes.append({'id':m['id'],'before':prior['name'],'after':m['name']})
        members.append(m)
    if not 90<=len(members)<=100:raise SystemExit('Unexpected roster count; candidate not written.')
    ids={m['id'] for m in members};date=datetime.datetime.now(datetime.timezone.utc).date().isoformat()
    result={**old,'retrieved':date,'members':members}
    report={'retrieved':date,'records':len(members),'added':sorted(ids-set(previous)),'removed':sorted(set(previous)-ids),'identityChanges':identity_changes,'missingBiographies':[m['name'] for m in members if not m['bio']],'missingCommittees':[m['name'] for m in members if not m['committees']],'sourceHashes':{ROSTER:hashlib.sha256(roster).hexdigest(),ASSIGNMENTS:hashlib.sha256(html).hexdigest()}}
    (out/'senators.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');(out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(report,indent=2));print('Candidate only. Review biographies, identities, summaries, and committee changes before copying into data/.')
if __name__=='__main__':main()
