# Copy audit: replace promises with reported facts

Audit date: 2026-12-04. Scope: `src/civics.js`, `src/hearings.js`, `data/government.json`, `data/learning-guide.json`, and `data/politics-events.json`. I also read the hearing records consumed by the renderer to keep the proposed examples within the existing evidence. This memo is the only file written for this assignment. All proposals below are original; they have not been applied to the product.

## Main finding

The earlier Chinese revision made sentences easier to read, but the page openings still sound like a course advertisement. “Make sense of,” “看懂,” “one clearer picture,” and repeated questions about what readers should understand delay the actual information. English also retains abstractions that the Chinese revision removed. In several places the two languages make different promises: the English homepage offers general orientation while the Chinese promises to understand American politics in 30 minutes.

A second problem is presentation of evidence. The hearing renderer repeatedly explains what a statement, connection, or appearance cannot prove. Those distinctions matter, but repeating them above and below the same material makes the page sound defensive. Name the source next to the claim, describe the recorded action, and put the exact limits in one short methods note. Keep a qualification beside a claim when removing it would change that claim's meaning.

The most important substantive correction is the court panel's “CHECKED BY / 谁能限制它的权力” box. Presidential nomination and Senate confirmation explain how justices get their jobs. Presented as a generic check on courts, they can suggest that the appointing politicians control decisions. Label the appointment process directly.

## What the three researched comparators contribute

These are complementary examples, not a ranking. The benchmark research and its full notes are in [EDITORIAL_BENCHMARKS.md](EDITORIAL_BENCHMARKS.md).

- **Ballotpedia:** separate present office, earlier work, and dated committee assignments. This makes a biography usable without treating every past title as current. Apply that separation to the site's official-source profiles; do not copy biographical facts from the comparator. See its [Tim Scott profile](https://ballotpedia.org/Tim_Scott) and [Elizabeth Warren profile](https://ballotpedia.org/Elizabeth_Warren).
- **AP:** put the named actor, action, and procedural result before background. Explain a procedural term when it becomes necessary to follow the story. Examples reviewed were the [Ratcliffe confirmation report](https://apnews.com/article/a73ceaef42086d46a728979189a9826b) and [Cornyn nomination-hold report](https://apnews.com/article/d6960b6119e4e3585cd54c2423b26493). The review used AP material through the search service's AP index; direct page requests returned 403. Do not imply that a browser read of the full live pages succeeded.
- **BBC Chinese:** use short paragraphs, explicit subjects, and attributed verbs such as “said,” “denied,” and “alleged”; explain what an institution can do before explaining its limits. See the [Huang hearing report](https://www.bbc.com/zhongwen/articles/ckr5g7z3dmljo/trad) and [Congressional-powers explainer](https://www.bbc.com/zhongwen/articles/cm8xzky58xw7o/trad). Borrow the clarity, not dramatic openings, inferred motives, or a fixed 67-vote rule detached from attendance.

These articles are writing samples only. None of their event claims or current-office facts should be imported into this site without the site's own source verification. In particular, a stronger news headline elsewhere does not justify strengthening the site's existing Huang testimony summary.

## Priority replacements

“Before” quotes the audited copy, sometimes a labeled excerpt. Each “After” is a proposed English/Chinese pair, not an additional factual claim to publish without its existing citations. Keep the same record dates and source references. P0 should precede smaller label changes; P1 improves the articles themselves; P2 is cleanup after the lead copy is fixed.

### 01 — P0: replace the homepage's promise of mastery

**Copy type:** UI headline and homepage introduction.

Location: `src/civics.js`, home hero H1 and lead.

**Before EN:** “Make sense of American politics.”

**Before ZH:** “30分钟，看懂美国政治。”

**After EN:** **Congress, the president and the courts.** “Congress passes federal laws. The president and agencies carry them out. Courts decide legal disputes. Six lessons explain these jobs; the event reports show them in use.”

**After ZH:** **国会、总统和法院，各自能做什么。** “国会通过联邦法律，总统和行政机构执行法律，法院审理法律争议。六节短课介绍它们各自的权力，再用听证会、立法和判决说明具体怎么运作。”

Reason: a bounded description of the actual product replaces an untestable promise. Keep the time estimate below the course title, not as a claim about mastering all American politics.

### 02 — P0: describe the course, not the transformation it promises

**Copy type:** UI course headline, description and CTA.

Location: `src/civics.js`, learn-page heading, home learning panel, course CTA.

**Before EN:** “U.S. politics in 30 minutes.” / “SIX LESSONS. ONE CLEARER PICTURE.”

**Before ZH:** “30分钟，弄懂美国政治的基本规则。” / “每节五分钟，从零开始。”

**After EN:** **Six lessons on the federal government.** “Congress, lawmaking, presidential powers, federal agencies, courts and political news. Allow about five minutes per lesson.” CTA: “Read lesson 1.”

**After ZH:** **六节课，认识美国联邦政府。** “从国会两院讲到法案怎样成法，再看总统、行政机构和法院能做什么，最后练习读一则政治新闻。每节预计五分钟。” 按钮：“阅读第一课”。

Reason: the current 0–5, 5–10 minute sequence looks like a timetable or completion guarantee. Use “about 5 min / 约5分钟” for each item. Preserve progress controls; remove the promise that readers will never need to look anything up again.

### 03 — P0: replace the undefined “who decides?” question

**Copy type:** UI section heading and orientation text.

Location: `src/civics.js`, home branch section and institutions-page introduction.

**Before EN:** “Who can actually decide?” / “THE INSTITUTION MAP”

**Before ZH:** “这件事，到底谁说了算？” / “国会、白宫与法院”

**After EN:** **Who passes a law, who carries it out, who reviews a legal challenge.** “Follow a bill, an executive order or a court case through the institutions that can act on it.”

**After ZH:** **谁通过法律，谁执行，谁审查争议。** “选一个法案、一道行政命令或一宗诉讼，看它分别需要国会、总统或法院作出什么决定。”

Reason: there is no named “this” in the existing heading. A bill, order, or case gives the reader an object to follow. The scenario itself must still state jurisdiction and required legislative steps.

### 04 — P0: let the directory identify its contents

**Copy type:** UI directory headline and description.

Location: `src/civics.js`, people-page heading.

**Before EN:** “Put a person behind the title.”

**Before ZH:** “让每个职位，回到具体的人。”

**After EN:** **Members of Congress.** “Find a senator or representative by name, state, party or district. Each profile lists the member's office, earlier work and committee assignments.”

**After ZH:** **查找参议员和众议员。** “按姓名、州、党派或选区查找。人物页列出目前的职位、过去的工作经历和委员会任职。”

Reason: the slogan tells the reader nothing about the search. Keep the separate Court and administration links. Do not promise reviewed policy positions for every member when that coverage is incomplete.

### 05 — P0: make the event index a useful catalogue

**Copy type:** UI index headline and description.

Location: `src/civics.js`, events-page heading and deck.

**Before EN:** “Understand the event, not just the headline.”

**Before ZH:** “选一件事，看看谁说了什么、结果是什么。”

**After EN:** **Hearings, laws and court decisions.** “Four hearing reports and two historical cases, with dates, named participants and links to the official records.”

**After ZH:** **听证会、法律通过与法院判决。** “这里收录四场听证会和两个历史案例，列明日期、相关人物，并链接官方记录。”

Reason: the categories are already in the product. Tell readers what is available. Derive counts from the data if possible; a fixed count will become wrong as the library grows. “Worked example” can become “Historical case / 历史案例.”

### 06 — P2: replace the methods-page slogan with a method

**Copy type:** Methods-page headline and explanatory paragraph.

Location: `src/civics.js`, about-page title and opening.

**Before EN:** “Useful context. Traceable facts.”

**Before ZH:** “背景讲清楚，事实查得到。”

**After EN:** **Sources and review dates.** “Profiles use official rosters and biographies. Hearing reports distinguish written testimony, official statements and the committee's event record. Each page gives its review date.”

**After ZH:** **资料来自哪里，核对到哪一天。** “人物资料以官方名册和传记为依据。听证会报道分清书面证词、官方声明和委员会活动记录。每页标明核对日期。”

Reason: describe the editorial work instead of praising it. Keep the independent-publication disclosure here, along with translation and coverage notes; those do not need to be repeated in every opening paragraph.

### 07 — P0: lead the selected hearing with its recorded action

**Copy type:** Actual hearing report lead; a separate short library label.

Location: `src/hearings.js`, generic title/intro and selected event header; example uses existing `huang-ai-exports-2026-12-03` data.

**Before EN:** “What was this hearing about?” / “Choose a hearing. See what was discussed, who the speakers are, and what their statements mean.”

**Before ZH:** “这场听证会讲什么？” / “选一场听证会，先看在讨论什么，再认识发言的人，了解他们各自的主张。”

**After EN:** Library heading: **Senate hearings.** Selected-event lead: “At the December 3, 2026 Banking Committee hearing, senators examined access to NVIDIA chips by restricted buyers. Tim Scott asked NVIDIA to preserve customer-check and export-license records. Jensen Huang described the company's safeguards in written testimony.”

**After ZH:** 目录标题：**参议院听证会。** 本场导语：“2026年12月3日，参议院银行委员会审查受限制的买家获取英伟达芯片的问题。斯科特要求英伟达保留客户审查和出口许可等记录；黄仁勋在书面证词中陈述了公司的防范做法。”

Reason: a date, named institution, subject, and recorded request are more informative than a promise to explain. This is an example for the selected record, not a global title for all hearings. Preserve “asked to preserve”; do not upgrade it to “ordered production,” “subpoenaed,” or “proved a violation.”

### 08 — P0: make relevance headings describe the actual issue

**Copy type:** UI section headings only.

Location: `src/hearings.js`, `readerContext()` first box.

**Before EN:** “Why should I care?”

**Before ZH:** “这和我有什么关系？”

**After EN:** For the chip hearing: **Who can buy or use advanced AI chips.** For the stablecoin hearing: **Whether users can redeem their money.**

**After ZH:** 芯片听证会：**哪些买家能购买或使用先进AI芯片。** 稳定币听证会：**用户能否把钱兑回来。**

Reason: an issue-specific heading answers the question before the paragraph begins. Keep these as topics of the recorded discussion, not claims that users lost money or that a buyer violated restrictions. The existing `readerGuide.whyCare` text can supply the content; no new event is needed.

### 09 — P0: report the outcome before listing what did not happen

**Copy type:** Actual hearing outcome paragraph and its heading.

Location: `src/hearings.js`, `readerContext()` second box and the chip hearing's existing outcome text.

**Before EN:** “What did this hearing change?” / “The record includes public statements and a demand that NVIDIA preserve documents.”

**Before ZH:** “开完听证会，就有新规定了吗？” / “现有记录包括各方公开表态，以及要求英伟达保存文件的通知。”

**After EN:** **Scott asked NVIDIA to preserve records.** “The published material records that request and the speakers' statements. It does not include a final finding that NVIDIA violated export rules.”

**After ZH:** **斯科特要求英伟达保留记录。** “公开材料记载了这项要求和各方的说法，尚不能据此认定英伟达违反出口规定。”

Reason: keep the evidentiary limitation beside the precise action it qualifies. Put the general lesson “a hearing does not enact a law” in the lesson or methods note, rather than making it the main result of every hearing. Do not imply that every senator listed attended or questioned Huang in person.

### 10 — P0: identify a speaker's statement, not an enduring “stance”

**Copy type:** Actual attributed claim and its source label.

Location: `src/hearings.js`, `positionCard()` label and introductory attribution.

**Before EN:** “In plain language” / “Who they are. What they said.”

**Before ZH:** “一句话看懂立场” / “他们是谁，又说了什么？”

**After EN:** Label: **What the speaker argued.** Example: “Kevin Cramer argued that sales revenue did not justify providing advanced technology to China.” Source label: “Published statement” or “Written testimony,” whichever the record actually supports.

**After ZH:** 标签：**他在这次讨论中提出了什么。** 示例：“克拉默认为，销售收入不足以成为向中国提供先进技术的理由。” 按实际来源标明“公开声明”或“书面证词”。

Reason: an attributed claim is stronger reporting than a label promising to simplify a person's whole political outlook. Do not label a claim as testimony if the source is an office's later account. Names, current party, and state can remain separate identity fields.

### 11 — P1: remove the implication that the relationship panel knows motives

**Copy type:** UI people-panel heading and instructions.

Location: `src/hearings.js`, `people`, `map`, `mapIntro`, and connection headings.

**Before EN:** “Follow the relationships” / “Select a person to see their role, background, and documented connections.”

**Before ZH:** “这些人分别来做什么？” / “点开一位人物，看看他为什么参与这场听证会、以前做过什么，以及和其他人的工作关系。”

**After EN:** **Senators, witnesses and organizations.** “Select a name to see the role listed in the record, the person's earlier work and the organization represented.”

**After ZH:** **参议员、证人与所属机构。** “点开姓名，查看记录中列明的角色、此前的工作经历，以及代表的机构。”

Reason: “why this person participated” promises knowledge of motivation. A listed role, employer or public action supports a narrower, useful description. Where a connection is a public action rather than employment, label the action itself: “requested records from / 要求其保留记录.”

### 12 — P0: consolidate hearing disclaimers without losing the attendance boundary

**Copy type:** Source/methods note; consolidate existing repetitions.

Location: `src/hearings.js`, `declared`, `relationNote`, `participationNote`, sourcebook and repeated overview/footer notes.

**Before EN, excerpt:** “Connections describe documented roles and public actions. They do not imply personal alliances, hidden motives, or agreement.”

**Before ZH, excerpt:** “这里展示的是公开记录中的工作关系和行动，不能据此判断私人关系或动机。”

**After EN:** One source note: **How people are listed.** “Witnesses follow the committee's official list. Senators are included when a cited record supports their role. These profiles are not an attendance roll. Statements remain attributed to their speakers.”

**After ZH:** 在来源区集中说明：**人物名单怎么整理。** “证人按委员会官方名单收录；参议员须有相关记录说明其在本次事件中的角色。这不是现场签到表。各人的说法均标明是谁提出的。”

Reason: the current attendance note is rendered in multiple places. Keep it once near the roster or source list, and keep record-specific uncertainty with the affected person. Removing the generic hidden-motives disclaimer is not permission to add inferred alliances. Replace unsupported relationship language with sourced role labels.

### 13 — P1: make follow-up questions look like reporting questions

**Copy type:** Editorial follow-up questions and their label.

Location: `src/hearings.js`, `prep`, `prepNote`, and question label.

**Before EN:** “Want to go further? Follow these questions” / “Optional questions to guide your own reading. We wrote these; they are not quotes from the hearing.”

**Before ZH:** “还想多了解一点？接着看这几个问题” / “下面是我们整理的延伸阅读问题，帮你继续查资料；不是听证会上的原话。”

**After EN:** **Questions for follow-up reporting.** “Editorial questions based on the cited records.” Example: “Do customer and export-license records support NVIDIA's account?”

**After ZH:** **后续需要核查的问题。** “编辑根据所引资料提出的问题。” 示例：“客户审查和出口许可记录，是否支持英伟达的说法？”

Reason: the label establishes authorship without a long reassurance. Do not say “questions the witnesses failed to answer” unless the full record was checked. Remove repeated “Watch for / 可以继续关注” from the question itself.

### 14 — P0: distinguish appointment from control over judicial decisions

**Copy type:** Actual institutional explanation and a corrected label.

Location: `src/civics.js`, `branchInfo.court.check` rendered under `CHECKED BY`.

**Before EN:** “CHECKED BY — Presidential nomination · Senate confirmation”

**Before ZH:** “谁能限制它的权力 — 总统提名 · 参议院确认”

**After EN:** **How Supreme Court justices are appointed.** “The president nominates a candidate; the Senate decides whether to consent. After confirmation, the president makes the appointment.”

**After ZH:** **最高法院大法官怎样产生。** “总统提名人选，参议院决定是否同意。参议院确认后，总统正式任命。”

Reason: a politician's role in appointment is not a power to instruct the justice how to decide a case. Use a branch-specific heading rather than forcing all three branches into one “checked by” caption. The existing learning guide already supplies this distinction.

### 15 — P1: use the State Department example to make the institution legible

**Copy type:** Actual department description and example.

Location: `data/government.json`, department `state`, mission/example; department introduction in `src/civics.js`.

**Before EN:** “Leads U.S. diplomacy and foreign relations, negotiates international agreements, and provides passport and consular services.”

**Before ZH:** “美国的国务院主要管外交：与其他国家交涉、谈判国际协议，也办理护照、为海外美国公民提供领事服务。”

**After EN:** “The State Department conducts U.S. diplomacy and negotiates international agreements. It also handles U.S. passports and consular services. A U.S. citizen applying for or renewing a passport deals with this department.”

**After ZH:** “美国国务院负责外交，与其他国家谈判国际协议，也办理美国护照和领事事务。美国公民申请新护照或换发护照，找的就是这个部门。”

Reason: a named institution plus an existing everyday example is more useful than the generic caption “与你有什么关系.” The Chinese name 国务院 needs its U.S. function stated immediately. Keep the leader's name in the dated leader field rather than copying it into an evergreen mission paragraph.

### 16 — P1: turn Treasury's abstract mission into actions

**Copy type:** Actual department description and example.

Location: `data/government.json`, department `treasury`, mission/example.

**Before EN:** “Manages federal finances, including tax collection, government payments, currency and public debt.”

**Before ZH:** “管理联邦政府的财政，处理收税、政府付款、货币和国债等事务。”

**After EN:** “Treasury collects federal taxes, pays government bills and manages public debt and currency matters. Its Internal Revenue Service receives federal income-tax returns.”

**After ZH:** “财政部收取联邦税款、支付政府账单，并管理国债和货币事务。纳税人向其下属的国税局（IRS）申报联邦所得税。”

Reason: retain the department's scope while giving the reader recognizable actions. Do not turn “currency” into a claim that Treasury sets interest rates or does the Federal Reserve's work. More detail on printing or coinage would require the corresponding source, rather than an unsourced expansion.

### 17 — P1: lead a justice's biography with the job before the Court

**Copy type:** Actual biographical paragraph.

Location: `data/government.json`, justice `roberts`, summary; apply the same ordering selectively to other biographies.

**Before EN, opening:** “Roberts earned his undergraduate and law degrees at Harvard.”

**Before ZH, opening:** “罗伯茨的本科和法学学位都来自哈佛。”

**After EN:** “Before joining the Supreme Court, Roberts served on the D.C. Circuit appeals court. He had worked in private practice, the White House and the Justice Department, including as principal deputy solicitor general. He earned his undergraduate and law degrees at Harvard.”

**After ZH:** “进入最高法院前，罗伯茨是哥伦比亚特区巡回联邦上诉法院法官。他还曾在律师事务所、白宫和司法部工作，在司法部担任过首席副诉讼总长。他的本科和法学学位都来自哈佛。”

Reason: the earlier job is more relevant to understanding the appointment than opening nine profiles with a university name. Keep education, but do not use it to imply ideology, expertise on an unmentioned issue, or likely votes. A difficult official title can remain in the biography; a functional explanation needs a source and should not be invented from its sound.

### 18 — P1: put the House–Senate difference in the title

**Copy type:** Actual lesson opening and its title.

Location: `data/learning-guide.json`, lesson `house-senate` title/deck.

**Before EN:** “House and Senate: two different kinds of representation”

**Before ZH:** “众议院和参议院有什么不同”

**After EN:** **Two Senate seats per state; House seats follow population.** “The House has 435 statutory voting seats. The Senate has 100 seats, two for each state. Ordinary federal bills need both chambers to approve identical text.”

**After ZH:** **参议院每州两席，众议院按人口分配。** “众议院依法设有435个全院表决席位；参议院有100席，每州两席。一般联邦法案要由两院通过完全相同的文本。”

Reason: the title should deliver the central comparison. Keep the existing vacancy and six additional nonvoting-member explanations in the body. Never change 435 statutory seats into a guarantee that 435 voting members are currently serving.

### 19 — P1: remove translated procedural metaphors

**Copy type:** Actual lesson paragraph and its heading.

Location: `data/learning-guide.json`, lesson `bill-law` section 0 (section currently titled as below).

**Before EN:** “An idea needs a legislative vehicle”

**Before ZH:** “先由议员正式提出法案”

**After EN:** **A member of Congress introduces a bill.** “A bill proposes a new law or a change to an existing one. After introduction, it usually goes to a committee. The committee may hear evidence, change the text or take no further action.”

**After ZH:** **议员先向众议院或参议院提出法案。** “法案是制定新法律或修改现有法律的提议。正式提出后，通常交给委员会。委员会可以听取意见、修改内容，也可能不再处理。”

Reason: “legislative vehicle” is insider vocabulary when the intended action is simply introduction. The Chinese is already clearer than the English; align both around the same actor and step. Keep the later two-chamber, presidential-action and effective-date distinctions.

### 20 — P1: explain appropriations through the budget request

**Copy type:** Actual lesson paragraph and its heading.

Location: `data/learning-guide.json`, lesson `executive-agencies`, section 3.

**Before EN:** “Authority also needs resources and scrutiny”

**Before ZH:** “有权执行，也要有经费并接受检查”

**After EN:** **The president requests money; Congress considers appropriations.** “A presidential budget is a proposal. It does not authorize the requested spending. Funding must be provided through law; Congress also examines agencies through hearings and investigations.”

**After ZH:** **总统提出预算，国会审议拨款。** “总统的预算是一份用钱计划，不能凭这份计划直接花钱。拨款还须通过立法。国会也会开听证会、进行调查，检查行政机构如何执行法律。”

Reason: this gives “resources” and “scrutiny” an actor and an action. Do not imply that a committee hearing itself supplies money or that either chamber alone can enact an appropriation.

### 21 — P1: make cloture intelligible without the false 60-vote rule

**Copy type:** Actual lesson explanation.

Location: `data/learning-guide.json`, lesson `reading-news`, section 1 and glossary `cloture`.

**Before EN, excerpt:** “In the Senate, cloture limits debate so the chamber can move toward a decision.”

**Before ZH, excerpt:** “参议院有一种叫‘终结辩论’的程序，用来限制继续辩论的时间，推动议院作出决定。”

**After EN:** “A Senate vote to limit debate is not a vote to pass the bill. This procedure is called cloture. For most legislation it generally needs three-fifths of senators duly chosen and sworn—usually 60 when there are 100. Final passage usually uses a simple majority.”

**After ZH:** “参议院投票限制辩论时间，不等于已经通过法案。这种程序叫‘终结辩论’。对大多数立法事项，通常需要已依法产生并宣誓就职的参议员中五分之三支持；100人时通常是60票。最终通过法案，通常按简单多数表决。”

Reason: explain the difference before naming the procedure. Retain exceptions and applicable voting rules in the surrounding explanation. Do not write “all Senate bills need 60 votes.” Keep the separate impeachment rule: two-thirds of senators present, not always 67.

### 22 — P0: give the GENIUS article a dated news result

**Copy type:** Actual historical-event lead and headline.

Location: `data/politics-events.json`, event `genius-act-2025`, title/deck/opening.

**Before EN:** “When a stablecoin bill became a law” / “The GENIUS Act shows why a hearing, a chamber vote, and a signed law are three different milestones.”

**Before ZH:** “稳定币法案怎样成为法律” / “从 GENIUS 法案可以看出：开过听证会、一院投票通过、总统签署，是三件不同的事。”

**After EN:** **The GENIUS Act became law on July 18, 2025.** “The Senate passed the payment-stablecoin bill on June 17. The House approved it 308–122 on July 17, with two members not voting. It became Public Law 119-27 the next day.”

**After ZH:** **GENIUS法案于2025年7月18日成为法律。** “参议院6月17日通过这项支付型稳定币法案。众议院7月17日以308票赞成、122票反对通过，另有2人未投票。次日，它成为第119-27号公法。”

Reason: give the reader the event before explaining what a milestone is. Existing sources: `genius-law` and `genius-house`. Keep the effective-date discussion later in the article; enactment alone does not establish today's implementation of every requirement. Do not claim the linked February hearing caused passage.

### 23 — P0: explain the Supreme Court holding before the case-name shorthand

**Copy type:** Actual historical-event lead and headline.

Location: `data/politics-events.json`, event `loper-bright-2024`, title and first section.

**Before EN:** “When the Court redrew a rule for reviewing agencies”

**Before ZH:** “Loper Bright 案：法院怎样判断行政机构有没有越权”

**After EN:** **Supreme Court requires judges to assess agencies' legal authority independently.** “On June 28, 2024, the Court overruled Chevron in Loper Bright. Judges cannot defer to an agency's legal interpretation merely because a statute is ambiguous. The Court vacated the lower-court judgments and sent the cases back for further proceedings.”

**After ZH:** **最高法院要求法官独立判断行政机构是否越权。** “2024年6月28日，最高法院在Loper Bright案中推翻Chevron判例确立的规则。法院不能仅因法律有歧义，就直接接受行政机构的解释。最高法院撤销了下级法院判决，把相关案件交回继续审理。”

Reason: “redrew a rule” conceals the actual holding. Treat Chevron and Loper Bright as names of precedents/cases, not self-explanatory doctrines or Chinese transliterations. Retain the next paragraph's two limits: lawful delegations to agencies still matter, and older decisions are not invalid merely because they used Chevron. Existing source: `loper-opinion`.

### 24 — P2: replace generic caution furniture with event-specific boundaries

**Copy type:** Event-specific explanatory note and link labels.

Location: `src/civics.js`, event-page `What this does not mean`, related-hearing note and historical-status footer.

**Before EN:** “What this does not mean” / “Related subject matter; this link does not claim that one hearing caused the law.”

**Before ZH:** “这不意味着什么” / “主题相关；此链接并不表示该法律由这一场听证会直接导致。”

**After EN:** GENIUS box: **Check the law's effective dates.** “July 18, 2025 is the enactment date. Check the law's own provisions for when particular requirements apply.” Related link: “Earlier debate: the February 26, 2025 digital-assets hearing.” Loper Bright box: **What the ruling left in place.**

**After ZH:** GENIUS说明框：**各项规定何时生效，要看法律原文。** “2025年7月18日是成法日期，具体要求从哪天适用，须看相应条款。” 相关链接：“此前的讨论：2025年2月26日数字资产听证会。” Loper Bright说明框：**判决保留了哪些规则。**

Reason: chronology and a precise legal boundary are useful; repeated denials of claims the article never makes are not. The link label describes an earlier discussion without asserting causation. Retain the review date once. The Loper Bright box should contain the actual delegation/precedent limits, not a generic assurance that every possible later development is outside scope.

## Integration checks

1. **Preserve the evidence's strength.** “Said,” “argued,” “asked,” “announced,” “passed,” and “ruled” are different verbs. A senator's account of questioning is not a transcript; written testimony is not proof of every claim it contains. A request to preserve documents is not a request to produce them.
2. **Keep the date attached to the role.** Current membership does not prove attendance at an older hearing. Do not replace the site's December 4, 2026 officeholders with remembered earlier rosters.
3. **Keep precise legal limits, remove repeated self-protection.** Regular returned vetoes, two-chamber agreement, appropriations through legislation, cloture exceptions, impeachment's two-thirds of those present, statutory House seats, and judicial jurisdiction remain in the relevant explanation. None is optional merely because a sentence is shorter without it.
4. **Translate the reported meaning, not an English slogan.** Both languages should identify the same action and result. Chinese does not need a transliterated doctrine name before explaining the rule. Personal and case names should remain identifiable and searchable.
5. **Put facts before instructions to the reader.** Prefer “The House approved the bill 308–122” to “Learn what the vote means.” Use questions when the page actually answers a distinct question, not as repeated furniture around every paragraph.
6. **Keep coverage claims testable.** Display counts from data. Keep reading times as estimates. Avoid claims of mastery, complete attendance, exhaustive policy positions, or a live news service.

No product data, English source text, UI code, IDs, quiz answers, or source URLs were changed in this audit. The before/after proposals are for editorial review and selective implementation.
