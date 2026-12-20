"""Conservative, deterministic headline checks. Not a proof of semantic equivalence."""
import re
from decimal import Decimal
VERSION = 'headline-zh-v6'
def evaluate(source, translated):
    errors = []
    if not isinstance(translated, str) or not translated.strip(): return ['missing_translation']
    han = re.findall(r'[\u4e00-\u9fff]', translated)
    # Source proper names may remain English; they should not penalize a short headline.
    language_text = translated
    for name in re.findall(r'\b[A-Z][A-Za-z]*(?: [A-Z][A-Za-z]*)*\b', source):
        language_text = language_text.replace(name, '')
    if len(han) < 4 or len(han) / max(1,len(re.sub(r'\s', '', language_text))) < .35: errors.append('not_chinese')
    if re.search(r'(?<![A-Za-z])(?:deport(?:s|ed|ing)?|veto(?:es|ed)?|proposes?|alleges?|denies|approves?|rejects?|testif(?:y|ies)|refugees|lawmakers)(?![A-Za-z])', translated, re.I): errors.append('untranslated_news_word')
    if len(translated)>250 or len(translated)<max(4,len(source)*.08): errors.append('length')
    if re.search(r'<[^>]+>|https?://|\[INST\]|ignore previous',translated,re.I): errors.append('unexpected_markup')
    def nums(value):
        value=value.replace(',','')
        for i,month in enumerate(['January','February','March','April','May','June','July','August','September','October','November','December'],1):
            value=re.sub(r'\b(?:'+month+'|'+month[:3]+r'\.?)(?=\s+\d)',str(i),value)
        digits = dict(zip('零一二三四五六七八九', range(10))); digits['两'] = 2
        def small_number(match):
            word = match[0]
            if '十' in word:
                left, right = word.split('十')
                return str((digits.get(left, 1) * 10) + digits.get(right, 0))
            return str(digits[word])
        value = re.sub(r'[一二两三四五六七八九]?十[一二三四五六七八九]?(?=年|月|日|天|票|人|名)|[一二两三四五六七八九](?=年|月|日|天|票|人|名)', small_number, value)
        for cn,en in [('一','1'),('二','2'),('三','3'),('四','4'),('五','5'),('六','6'),('七','7'),('八','8'),('九','9'),('十','10')]:
            value=value.replace('第'+cn,'第'+en)
        values=[]
        for match in re.finditer(r'(\d+(?:\.\d+)?)\s*(billion|million|thousand|B\b|M\b|亿|万)?',value,re.I):
            multiplier={'billion':10**9,'b':10**9,'million':10**6,'m':10**6,'thousand':1000,'亿':10**8,'万':10**4}.get((match[2] or '').lower(),1)
            values.append(Decimal(match[1])*multiplier)
        return sorted(values)
    if re.search(r'(?<!of )\bthousands\b', source, re.I) and not re.search(r'千', translated): errors.append('thousands_magnitude_changed')
    numeric_translation = re.sub(r'一名', '', translated, count=1) if re.match(r'An?\s', source) and not re.search(r'\b1\b', source) else translated
    if nums(source)!=nums(numeric_translation): errors.append('numbers_changed')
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
