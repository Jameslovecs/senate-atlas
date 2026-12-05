import { readFile, writeFile, mkdir, cp } from "node:fs/promises";
import { civicStates, regionName, textOf } from "../src/civics-model.js";
import { route } from "../src/model.js";

export async function buildAnalytics(dataset) {
  const base = "https://jameslovecs.github.io/senate-atlas/", pages = {};
  const add = (path, en, zh, view = path.slice(1), params = {}) => { pages[path] = { en, zh, href: base + route(view, params) }; };
  for (const [view,en,zh] of [
    ["home","Home","首页"],["learn","Start here","30分钟入门"],["people","People","人物库"],["institutions","Three branches","三权分立"],
    ["events","Hearings & cases","听证会与历史案例"],["topics","Topics & events","热点与事件"],["ask","Ask the guide","问答"],["search","Site search","全站搜索"],
    ["glossary","Glossary","术语速查"],["about","Sources & method","来源与方法"],["photos","Photo credits","照片来源"],["directory","Senate directory","参议员目录"],
    ["committees","Committees","委员会"],["saved","Saved senators","收藏的参议员"],["compare","Compare senators","参议员对比"],["briefing","Hearing briefing","听证会简报"],
  ]) add("/"+view,en,zh);
  for (const code of Object.keys(civicStates)) add("/people/"+code,regionName(code)+" delegation",regionName(code,"zh")+"的国会代表","people",{state:code});
  for (const [branch,en,zh] of [["congress","Congress","国会"],["executive","President & administration","总统与行政部门"],["court","Federal courts","联邦法院"]]) add("/institutions/"+branch,en,zh,"institutions",{branch});
  for (const [prefix,items] of [["profile",dataset.members],["house",dataset.house.members],["justice",dataset.government.justices],["learn",dataset.learning.lessons],["topic",dataset.topics.topics],["question",dataset.questions.questions],["event",dataset.events.events],["committee",dataset.committees]]) {
    for (const item of items) { const title = item.title || item.question || item.name || item.id; add(`/${prefix}/${item.id}`,textOf(title,"en"),textOf(title,"zh")); }
  }
  for (const hearing of dataset.hearings) add("/briefing/"+hearing.id,textOf(hearing.shortTitle,"en"),textOf(hearing.shortTitle,"zh"),"briefing",{hearing:hearing.id});
  const assets = {};
  for (const [name,url,type] of [["html","/admin","text/html; charset=utf-8"],["js","/admin/dashboard.js","text/javascript; charset=utf-8"],["css","/admin/dashboard.css","text/css; charset=utf-8"]]) assets[url] = {type,body:await readFile("worker/admin."+name,"utf8")};
  const source = (await readFile("worker/index.js","utf8")).replace("/* build:pages */ {}",JSON.stringify(pages)).replace("/* build:assets */ {}",JSON.stringify(assets));
  await mkdir("dist/server",{recursive:true}); await mkdir("dist/.openai",{recursive:true});
  await writeFile("dist/server/index.js",source);
  await cp(".openai/hosting.json","dist/.openai/hosting.json");
  await cp("drizzle","dist/.openai/drizzle",{recursive:true});
}
