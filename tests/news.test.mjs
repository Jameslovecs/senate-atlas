import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { selectNews, renderNews, renderSidebar, newsCategories } from '../src/news.js';
const data = {news:JSON.parse(await readFile('data/news.json')),newsWire:JSON.parse(await readFile('data/news-wire.json'))};
test('news briefs carry bilingual reporting, a dated official source and an existing learning route',async()=>{
 const guide=JSON.parse(await readFile('data/learning-guide.json'));
 const ids=new Set();
 for(const x of data.news.items){assert.ok(!ids.has(x.id));ids.add(x.id);assert.ok(newsCategories[x.category]);assert.match(x.date,/^\d{4}-\d{2}-\d{2}$/);assert.ok(x.date<=data.news.reviewedAt);assert.equal(new URL(x.sourceUrl).protocol,'https:');assert.match(new URL(x.sourceUrl).hostname,/\.(gov)$/);for(const field of ['title','summary','status','next'])for(const lang of ['en','zh'])assert.ok(x[field][lang].trim().length>0);assert.ok(guide.lessons.some(l=>'learn/'+l.id===x.contextPath));}
});
test('feed filters, ordering, saved lists and malformed local preferences are safe',()=>{
 const all=selectNews(data);assert.equal(all.length,data.news.items.length+data.newsWire.items.length);
 for(let i=1;i<all.length;i++)assert.ok(all[i-1].publishedAt.slice(0,10)>=all[i].publishedAt.slice(0,10));
 assert.ok(selectNews(data,{edition:'wire'}).every(x=>x.kind==='wire'));
 assert.ok(selectNews(data,{category:'courts',edition:'briefs'}).every(x=>x.category==='courts'));
 assert.equal(selectNews(data,{edition:'saved'},[all[0].id]).length,1);
 assert.equal(selectNews(data,{edition:'saved'},{}).length,0);
 assert.equal(selectNews(data,{category:'imaginary'}).length,all.length);
});
test('feed escapes external titles, handles empty categories and links both languages',()=>{
 const fixture=structuredClone(data);fixture.newsWire.items[0].title='<img src=x onerror=alert(1)>';fixture.newsWire.items[0].sourceUrl='javascript:alert(1)';
 for(const lang of ['en','zh']){const html=renderNews({data:fixture,lang,params:{edition:'wire'},saved:12});assert.ok(!html.includes('<img src=x'));assert.ok(!html.includes('href="javascript:'));assert.ok(html.includes('&lt;img'));assert.ok(renderSidebar(lang,'home',{}).includes('aria-current="page"'));}
 assert.match(renderNews({data:{...data,news:{...data.news,items:[]}},lang:'en',params:{category:'immigration'}}),/No items here yet/);
});

test('Chinese wire headings never fall back to English and English remains available on demand',()=>{
 const fixture=structuredClone(data);
 fixture.newsWire.items=[{...fixture.newsWire.items[0],title:'House overrides a veto',titleZh:'众议院推翻否决',translation:{status:'passed'}}];
 const html=renderNews({data:fixture,lang:'zh',params:{edition:'wire'}});
 const headings=[...html.matchAll(/<h2>([\s\S]*?)<\/h2>/g)].map(x=>x[1]);
 assert.ok(headings.some(x=>x.includes('众议院推翻否决')));
 assert.ok(headings.every(x=>!x.includes('House overrides')));
 assert.match(html,/<details class="news-original"><summary>查看英文原题/);
 assert.ok(renderNews({data:fixture,lang:'en',params:{edition:'wire'}}).includes('House overrides a veto'));
 fixture.newsWire.items[0].titleZh='';fixture.newsWire.items[0].translation.status='held';
 const held=renderNews({data:fixture,lang:'zh',params:{edition:'wire'}});
 assert.match(held,/这条新闻的中文翻译正在核对/);
 assert.ok(!/<h2>[^]*?House overrides[^]*?<\/h2>/.test(held.split('<details class="news-original">')[0]));
});
