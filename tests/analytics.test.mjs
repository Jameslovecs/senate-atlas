import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { analyticsPage, analyticsDisabled, createPageViewTracker, ANALYTICS_OPTOUT } from "../src/analytics.js";
import { createAnalyticsWorker, recordView, readSummary } from "../worker/index.js";

const migration = await readFile(new URL("../drizzle/0000_same_silver_samurai.sql", import.meta.url), "utf8");
const pages = { "/home":{en:"Home",zh:"首页",href:"https://jameslovecs.github.io/senate-atlas/#home"}, "/people/CA":{en:"California",zh:"加利福尼亚",href:"https://jameslovecs.github.io/senate-atlas/#people?state=CA"} };
const assets = { "/admin": {type:"text/html",body:"Private dashboard"}, "/admin/dashboard.js":{type:"text/javascript",body:"private"} };
class TestDB {
  constructor(){this.db=new DatabaseSync(":memory:");this.db.exec(migration);}
  prepare(sql){ const self=this; return {sql,values:[],bind(...values){return {...this,values};}}; }
  async batch(statements){ this.db.exec("BEGIN"); try {const results=statements.map(s=>({results:this.db.prepare(s.sql).all(...s.values)}));this.db.exec("COMMIT");return results;}catch(error){this.db.exec("ROLLBACK");throw error;} }
  close(){this.db.close();}
}
const origin = "https://senate-context-ranran.jamesbonds520.chatgpt.site";
const event = (page="/home")=>({version:1,eventId:crypto.randomUUID(),page,language:"zh"});
const headers = {Origin:"https://jameslovecs.github.io","Content-Type":"application/json","User-Agent":"Mozilla/5.0"};
const request = (body,extra={})=>new Request(origin+"/api/analytics/view",{method:"POST",headers:{...headers,...extra},body:JSON.stringify(body)});

test("analytics sends only approved page identifiers and omits personal questions and search terms",()=>{
  assert.equal(analyticsPage("ask",{q:"private question",question:"secret"}),"/ask");
  assert.equal(analyticsPage("search",{q:"medical or political search"}),"/search");
  assert.equal(analyticsPage("people",{state:"CA",q:"private"}),"/people/CA");
  assert.equal(analyticsPage("compare",{ids:"private choices"}),"/compare");
  assert.equal(analyticsPage("profile/W000817"),"/profile/W000817");
  assert.equal(analyticsPage("unknown/secret"),null);
  assert.equal(analyticsPage("profile/foo<script>"),null);
  assert.equal(analyticsPage("profile/foo/private"),null);
});

test("one page opening counts once, cosmetic rerenders do not, and navigation/reload can count again",()=>{
  const sent=[], options={hostname:"jameslovecs.github.io",send:e=>sent.push(e),uuid:()=>crypto.randomUUID()};
  const tracker=createPageViewTracker(options);
  tracker.track("home",{},"en");tracker.track("home",{},"en");
  tracker.track("people",{state:"CA"},"zh");tracker.track("people",{state:"CA",page:"2"},"zh");
  tracker.track("home",{},"en");
  createPageViewTracker(options).track("home",{},"en");
  assert.equal(sent.length,5);assert.equal(new Set(sent.map(e=>e.eventId)).size,5);
  assert.deepEqual(Object.keys(sent[0]),["version","eventId","page","language"]);
  assert.equal(sent.filter(e=>e.page==="/people/CA").length,2);
});

test("hidden tabs, local previews, privacy signals and browser opt-out do not inflate counts",()=>{
  const sent=[];let visible=false,disabled=false;
  const tracker=createPageViewTracker({hostname:"jameslovecs.github.io",send:e=>sent.push(e),uuid:()=>crypto.randomUUID(),visible:()=>visible,disabled:()=>disabled});
  tracker.track("home",{},"en");tracker.track("ask",{},"en");assert.equal(sent.length,0);
  visible=true;tracker.flush();assert.equal(sent.length,1);assert.equal(sent[0].page,"/ask");
  disabled=true;tracker.track("home",{},"en");assert.equal(sent.length,1);
  createPageViewTracker({hostname:"localhost",send:e=>sent.push(e),uuid:()=>crypto.randomUUID()}).track("home",{},"en");assert.equal(sent.length,1);
  assert.equal(analyticsDisabled({getItem:key=>key===ANALYTICS_OPTOUT?"1":null}),true);
  assert.equal(analyticsDisabled(null,{doNotTrack:"1"}),true);
  assert.equal(analyticsDisabled(null,{globalPrivacyControl:true}),true);
  assert.equal(analyticsDisabled({getItem(){throw Error("blocked storage");}}),false);
});

test("collector validates origins and payloads, deduplicates retries, and counts real reload receipts",async()=>{
  const DB=new TestDB(),worker=createAnalyticsWorker({pages,assets}),env={DB,ANALYTICS_OWNER_EMAIL:"owner@example.test"};
  try {
    const first=event();assert.equal((await worker.fetch(request(first),env)).status,204);
    assert.equal((await worker.fetch(request(first),env)).status,204);
    assert.equal((await worker.fetch(request(event()),env)).status,204);
    assert.equal((await readSummary(DB,7,pages)).total,2);
    for(const [body,extra,status] of [[event(),{Origin:"https://evil.test"},403],[{...event(),page:"/search?q=private"},{},400],[{...event(),question:"private"},{},400],[{...event(),eventId:"bad"},{},400],[event(),{"Content-Type":"text/plain"},415]]) assert.equal((await worker.fetch(request(body,extra),env)).status,status);
    for(const extra of [{DNT:"1"},{"Sec-GPC":"1"},{"User-Agent":"SearchBot"}]) assert.equal((await worker.fetch(request(event(),extra),env)).status,204);
    assert.equal((await readSummary(DB,7,pages)).total,2);
    const preflight=await worker.fetch(new Request(origin+"/api/analytics/view",{method:"OPTIONS",headers:{Origin:headers.Origin}}),env);
    assert.equal(preflight.status,204);assert.equal(preflight.headers.get("Access-Control-Allow-Origin"),headers.Origin);
    assert.equal(preflight.headers.has("Access-Control-Allow-Credentials"),false);
    assert.equal((await worker.fetch(request(event()),{})).status,503);
  }finally{DB.close();}
});

test("daily totals persist across worker instances, group by UTC, and expire only deduplication receipts",async()=>{
  const DB=new TestDB();
  try{
    await recordView(DB,event(),"github-pages",new Date("2026-12-01T23:59:59Z"));
    await recordView(DB,{...event("/people/CA"),language:"en"},"github-pages",new Date("2026-12-02T00:00:00Z"));
    await recordView(DB,event(),"github-pages",new Date("2026-12-04T12:00:00Z"));
    const result=await readSummary(DB,7,pages,new Date("2026-12-04T18:00:00Z"));
    assert.equal(result.total,3);assert.equal(result.today,1);assert.equal(result.period,3);assert.equal(result.daily.length,7);
    assert.equal(result.daily.find(d=>d.day==="2026-12-03").views,0);
    assert.equal(result.pages[0].page,"/home");assert.equal(result.pages[0].views,2);
    assert.equal(DB.db.prepare("SELECT COUNT(*) AS n FROM analytics_receipts").get().n,1);
    assert.equal((await readSummary(DB,7,pages,new Date("2027-01-01T00:00:00Z"))).period,0);
    assert.equal((await readSummary(DB,7,pages,new Date("2027-01-01T00:00:00Z"))).total,3);
  }finally{DB.close();}
});

test("statistics and dashboard assets reject anonymous and other accounts; only verified owner identity succeeds",async()=>{
  const DB=new TestDB(),worker=createAnalyticsWorker({pages,assets}),env={DB,ANALYTICS_OWNER_EMAIL:"owner@example.test"};
  try{
    for(const path of ["/api/analytics/summary","/admin/dashboard.js"]){
      const denied=await worker.fetch(new Request(origin+path),env);assert.equal(denied.status,401);assert.match(denied.headers.get("Cache-Control"),/no-store/);assert.equal(denied.headers.has("Access-Control-Allow-Origin"),false);
      assert.equal((await worker.fetch(new Request(origin+path,{headers:{"oai-authenticated-user-id":"other","oai-authenticated-user-email":"other@example.test"}}),env)).status,403);
      assert.equal((await worker.fetch(new Request(origin+path,{headers:{"oai-authenticated-user-email":"owner@example.test"}}),env)).status,401);
    }
    const login=await worker.fetch(new Request(origin+"/admin?lang=zh"),env);assert.equal(login.status,302);assert.equal(login.headers.get("Location"),"/signin-with-chatgpt?return_to=%2Fadmin%3Flang%3Dzh");
    const identity={"oai-authenticated-user-id":"owner-verified-by-platform","oai-authenticated-user-email":"owner@example.test"};
    const html=await worker.fetch(new Request(origin+"/admin",{headers:identity}),env);assert.equal(html.status,200);assert.match(html.headers.get("Content-Security-Policy"),/frame-ancestors 'none'/);
    const stats=await worker.fetch(new Request(origin+"/api/analytics/summary?days=30",{headers:identity}),env);assert.equal(stats.status,200);assert.equal((await stats.json()).total,0);
    assert.equal((await worker.fetch(new Request(origin+"/api/analytics/summary?days=999",{headers:identity}),env)).status,400);
    assert.equal((await worker.fetch(new Request(origin+"/admin",{headers:identity}),{DB})).status,503);
    const home=await worker.fetch(new Request(origin+"/"),env);assert.equal(home.headers.get("Location"),"https://jameslovecs.github.io/senate-atlas/");
  }finally{DB.close();}
});
