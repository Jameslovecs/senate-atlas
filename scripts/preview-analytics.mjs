// Local-only dashboard preview. It always uses an in-memory database, synthetic
// identity and sample data. This file is never bundled into the hosted Worker.
import http from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { createAnalyticsWorker } from "../worker/index.js";
const db = new DatabaseSync(":memory:");
for (const file of (await readdir("drizzle")).filter(f=>f.endsWith(".sql")).sort()) db.exec(await readFile("drizzle/"+file,"utf8"));
const DB = { prepare(sql){return {sql,values:[],bind(...values){return {...this,values};}};}, async batch(statements){db.exec("BEGIN");try{const out=statements.map(s=>({results:db.prepare(s.sql).all(...s.values)}));db.exec("COMMIT");return out;}catch(e){db.exec("ROLLBACK");throw e;}} };
for(let i=0;i<8;i++){const date=new Date(Date.now()-i*86400000).toISOString();db.prepare("INSERT INTO analytics_daily VALUES (?, ?, ?, ?, ?, ?, ?)").run(date.slice(0,10),i%2?"/people/CA":"/home",i%3?"zh":"en","github-pages",[23,11,35,17,42,8,19,5][i],date,date);}
const pages={"/home":{en:"Home",zh:"首页",href:"https://jameslovecs.github.io/senate-atlas/#home"},"/people/CA":{en:"California delegation",zh:"加利福尼亚的国会代表",href:"https://jameslovecs.github.io/senate-atlas/#people?state=CA"}},assets={};
for(const [ext,path,type] of [["html","/admin","text/html"],["js","/admin/dashboard.js","text/javascript"],["css","/admin/dashboard.css","text/css"]]){let body=await readFile("worker/admin."+ext,"utf8");if(ext==="html")body=body.replace("<main>","<main><p class=error>Local preview · Sample data / 本地预览，以下为示例数据</p>");assets[path]={type,body};}
const worker=createAnalyticsWorker({pages,assets});
http.createServer(async(req,res)=>{
  try{
    const headers=new Headers();for(const [name,value] of Object.entries(req.headers))if(value&&!name.startsWith("oai-authenticated-user-"))headers.set(name,String(value));
    headers.set("oai-authenticated-user-id","local-preview");headers.set("oai-authenticated-user-email","preview@example.test");
    const response=await worker.fetch(new Request("http://localhost:8766"+req.url,{headers}),{DB,ANALYTICS_OWNER_EMAIL:"preview@example.test"});
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
  }catch{res.writeHead(500).end("Preview error");}
}).listen(8766,"127.0.0.1",()=>console.log("Local analytics preview (sample data): http://localhost:8766/admin?lang=zh"));
