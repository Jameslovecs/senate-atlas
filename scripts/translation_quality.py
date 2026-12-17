"""Conservative, deterministic headline checks. Not a proof of semantic equivalence."""
import re
from decimal import Decimal
VERSION = 'headline-zh-v4'
def evaluate(source, translated):
    errors = []
    if not isinstance(translated, str) or not translated.strip(): return ['missing_translation']
    han = re.findall(r'[\u4e00-\u9fff]', translated)
    if len(han) < 4 or len(han) / max(1,len(re.sub(r'\s', '', translated))) < .35: errors.append('not_chinese')
    if len(translated)>250 or len(translated)<max(4,len(source)*.08): errors.append('length')
    if re.search(r'<[^>]+>|https?://|\[INST\]|ignore previous',translated,re.I): errors.append('unexpected_markup')
    def nums(value):
        value=value.replace(',','')
        for i,month in enumerate(['January','February','March','April','May','June','July','August','September','October','November','December'],1):
            value=re.sub(r'\b'+month+r'(?=\s+\d)',str(i),value)
        for cn,en in [('一','1'),('二','2'),('三','3'),('四','4'),('五','5'),('六','6'),('七','7'),('八','8'),('九','9'),('十','10')]:
            value=value.replace('第'+cn,'第'+en)
        values=[]
        for match in re.finditer(r'(\d+(?:\.\d+)?)\s*(billion|million|thousand|B\b|M\b|亿|万)?',value,re.I):
            multiplier={'billion':10**9,'b':10**9,'million':10**6,'m':10**6,'thousand':1000,'亿':10**8,'万':10**4}.get((match[2] or '').lower(),1)
            values.append(Decimal(match[1])*multiplier)
        return sorted(values)
    if nums(source)!=nums(translated): errors.append('numbers_changed')
    checks=[(r'(?<!White )\bHouse\b',r'众议院|众院','house'),(r'\bSenate\b',r'参议院|参院','senate'),(r'\bSupreme Court\b',r'最高法院','supreme_court'),(r'\balleg(?:e[sd]?|ations?)\b',r'指控|声称|据称|涉嫌|被控|称','allegation'),(r'\bveto\w*\b',r'否决','veto'),(r'\bpropos(?:e[sd]?|al)\b',r'提议|提出|拟|建议|提案','proposal'),(r'\bnot\b|\bnever\b|\bwon.t\b',r'不|未|没有|无|拒绝|非','negation')]
    for pattern,expected,key in checks:
        if key=='senate' and re.search(r'Senate (?:race|election)',source): expected=r'参议院|参院|参议员'
        if re.search(pattern,source) and not re.search(expected,translated):errors.append(key+'_lost')
    additional = [(r'\bSCOTUS\b',r'最高法院','scotus'),(r'\bDOJ\b',r'司法部','doj'),(r'\boverrid(?:e[sd]?|ing)\b',r'推翻|否决权|撤销','override'),(r'\bCommerce Secretary\b',r'商务部长','commerce_secretary'),(r'\bto hear\b',r'将|定于|拟|准备|计划','future_hearing'),(r'\bmay\b|\bcould\b',r'可能|或|也许','uncertainty'),(r'\bclose investigation\b',r'结束|结案|终止','investigation_closed'),(r'\bno criminal laws broken\b',r'没有|未|无','no_crime'),(r'\bdenies?\b',r'否认','denial')]
    for pattern,expected,key in additional:
        if re.search(pattern,source,re.I) and not re.search(expected,translated):errors.append(key+'_lost')
    if re.search(r'\bSenate (?:comes next|vote)\b|setting up Senate vote',source,re.I) and not re.search(r'参议院.*(?:下一步|接下来|随后|将|表决|投票)|(?:下一步|接下来|随后|将).*参议院',translated):errors.append('senate_next_step_lost')
    if re.search(r'\bvotes (?:\d+[–-]\d+ )?on\b',source,re.I) and not re.search(r'pass|approv',source,re.I) and re.search(r'通过|批准',translated):errors.append('vote_result_invented')
    if 'English-only' in source and not re.search(r'仅|只',translated):errors.append('english_only_lost')
    if 'Medicaid' in source and '医疗补助' not in translated:errors.append('medicaid_lost')
    if re.search(r'(.)\1{5,}',translated) or re.search(r'(.{4,})\1\1',translated):errors.append('repetition')
    return errors
