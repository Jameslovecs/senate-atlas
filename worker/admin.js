let lang = new URLSearchParams(location.search).get("lang") === "zh" ? "zh" : "en", summary = null;
const $ = (id) => document.getElementById(id), esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const w = (en, zh) => lang === "zh" ? zh : en, number = (n) => Number(n || 0).toLocaleString(lang === "zh" ? "zh-CN" : "en-US");
const labels = {
  "private-label":["Owner only","仅站长可见"],eyebrow:["YOUR WEBSITE","网站统计"],title:["Traffic dashboard","网站浏览量"],subtitle:["See how often the guide is read and which pages people open.","查看浏览总次数、每天的变化，以及读者打开最多的页面。"],"open-site":["Open website","打开网站"],"period-label":["Time range","统计时段"],refresh:["Refresh","刷新"],export:["Download daily CSV","下载每日数据"],"total-label":["All-time page views","累计浏览次数"],"today-label":["Today","今天的浏览次数"],"range-label":["Selected period","所选时段浏览次数"],"daily-title":["Daily page views","每天被浏览多少次"],"daily-table-title":["See daily numbers","查看每日明细"],"date-label":["Date","日期"],"daily-views-label":["Page views","浏览次数"],"pages-title":["Most-read pages","哪些页面最受关注"],"page-label":["Page","页面"],"views-label":["Page views","浏览次数"],"languages-title":["Reading language","阅读语言"],"sources-title":["Website","访问入口"],"method-title":["What the numbers mean","这些数字怎么算"],signout:["Sign out","退出登录"]
};
function translate() {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.title = w("Traffic dashboard · Civic Atlas","网站统计 · 美国政治指南");
  for (const [id,pair] of Object.entries(labels)) $(id).textContent = w(...pair);
  $("language").textContent = lang === "zh" ? "EN" : "中文";
  [...$("period").options].forEach((o) => o.textContent = w(`Last ${o.value} days`,`最近${o.value}天`));
  $("loading").textContent = w("Loading statistics…","正在读取统计…");
  $("count-note").textContent = w("Page views are not unique visitors. One reader can open several pages or reload the same page.","这里统计的是浏览次数，不是独立访客人数。同一个人打开多个页面或刷新页面，会记为多次浏览。");
  $("method-body").textContent = w("A visible page opening or reload counts once. Moving to another article, person, state, or results page counts another view. Re-rendering a page after saving a profile does not. Charts use UTC dates; the current day is still in progress.","打开页面或刷新一次，记一次。转到另一篇文章、另一个人物、另一个州，或翻到下一页，也会计数。收藏人物等操作造成的页面重绘不重复计数。日期按UTC划分，今天的数据还会继续增加。");
  $("privacy-body").textContent = w("Only aggregate page, day, language and website counts are retained. The counter stores no names, IP addresses, visitor IDs, search text, typed questions or referrers. A random request receipt prevents duplicate delivery and expires after 48 hours. The hosting provider still processes ordinary network requests.","后台只保存按页面、日期、语言和访问入口汇总的次数，不保存姓名、IP地址、访客编号、搜索词、提问内容或来源网址。每次计数使用的随机回执仅用于防止重复提交，48小时后清理。托管服务商仍会处理正常的网络请求。");
  $("history-body").textContent = w("Counting began when this feature was enabled; earlier visits cannot be reconstructed. These are estimates: privacy settings, blockers and network failures can reduce counts, while undetected bots and repeat visits can increase them. Your own visits count unless you opt out on Sources & method. No separate unique-visitor estimate is collected.","统计从功能启用后开始，之前的浏览量无法补算。数字是估计值：隐私设置、拦截工具和网络故障可能造成少计；未识别的机器人和重复访问可能使数字增加。你自己的访问也会计入，可在网站“来源与方法”页关闭当前浏览器的计数。这里不另外统计独立访客。");
  $("pages-note").textContent = w("Top 30 pages in this period. Search terms and questions are never included.","显示所选时段浏览最多的30个页面，不包含搜索词或用户输入的问题。");
  $("source-note").textContent = w("This identifies the website serving the guide, not the visitor's referral source.","这里区分网站的访问入口，不记录访客从哪个外部网页跳转而来。");
  $("empty").textContent = w("No views recorded in this period yet. The first successful page view will appear here.","这个时段还没有收到浏览记录。首次成功计数后，数据会出现在这里。");
}
function render() {
  if (!summary) return;
  $("total").textContent = number(summary.total); $("today").textContent = number(summary.today); $("range").textContent = number(summary.period);
  $("started").textContent = summary.startedAt ? w("First recorded view: ","首次记录：") + summary.startedAt.replace("T"," ").slice(0,19) + " UTC" : w("Waiting for the first view","等待第一条记录");
  $("range-dates").textContent = summary.since + " – " + summary.daily.at(-1).day;
  $("updated").textContent = w("Updated ","更新于 ") + summary.generatedAt.replace("T"," ").slice(0,19) + " UTC";
  $("empty").hidden = summary.period !== 0;
  $("daily-table").innerHTML = [...summary.daily].reverse().map((d) => `<tr><td>${d.day}</td><td class="number">${number(d.views)}</td></tr>`).join("");
  $("pages").innerHTML = summary.pages.map((p) => `<tr><td><a href="${esc(p.href + (p.href.includes("?") ? "&" : "?") + "lang=" + lang)}" target="_blank" rel="noopener noreferrer">${esc(p[lang] || p.page)}</a><small>${esc(p.page)}</small></td><td class="number">${number(p.views)}</td></tr>`).join("") || `<tr><td colspan="2">${w("No recorded views yet.","暂时没有浏览记录。")}</td></tr>`;
  $("languages").innerHTML = summary.languages.map((r) => `<div class="split-row"><span>${r.language === "zh" ? "中文" : "English"}</span><span>${number(r.views)}</span></div>`).join("") || "—";
  $("sites").innerHTML = summary.sites.map((r) => `<div class="split-row"><span>${r.site === "github-pages" ? "GitHub Pages" : "Sites"}</span><span>${number(r.views)}</span></div>`).join("") || "—";
  const max = Math.max(1,...summary.daily.map(d=>d.views)), width = 900, height = 190, step = width / summary.days;
  $("chart").innerHTML = `<svg viewBox="-45 -8 960 235" role="img" aria-label="${w("Daily page views; exact values are in the table below.","每日浏览次数，具体数字见下方明细表。")}"><line x1="0" y1="${height}" x2="${width}" y2="${height}"/><text x="-8" y="5" text-anchor="end">${number(max)}</text><text x="-8" y="${height}" text-anchor="end">0</text>${summary.daily.map((d,i)=>{const h=d.views/max*height;return `<rect x="${i*step+step*.12}" y="${height-h}" width="${step*.76}" height="${h}"><title>${d.day}: ${number(d.views)}</title></rect>`;}).join("")}<text x="0" y="215">${summary.since}</text><text x="${width}" y="215" text-anchor="end">${summary.daily.at(-1).day}</text></svg>`;
  $("dashboard").hidden = false; $("export").disabled = false;
}
let requestNumber = 0;
async function load() {
  const request = ++requestNumber; $("error").hidden = true; $("loading").hidden = false; $("refresh").disabled = true;
  try {
    const r = await fetch("/api/analytics/summary?days=" + $("period").value, {credentials:"same-origin",cache:"no-store"});
    if (!r.ok) throw Error(r.status === 401 || r.status === 403 ? w("Your sign-in expired or this account is not the site owner. Reload to sign in again.","登录已过期，或当前账号不是站长。请刷新页面重新登录。") : w("Statistics are temporarily unavailable. Please try refreshing.","暂时无法读取统计，请稍后刷新。"));
    const result = await r.json(); if (request !== requestNumber) return; summary = result; render();
  } catch (error) { if(request !== requestNumber) return; $("error").textContent = error.message; $("error").hidden = false; }
  finally { if(request === requestNumber) { $("loading").hidden = true; $("refresh").disabled = false; } }
}
$("language").addEventListener("click",()=>{lang=lang==="zh"?"en":"zh";history.replaceState(null,"","/admin?lang="+lang);translate();render();});
$("refresh").addEventListener("click",load); $("period").addEventListener("change",load);
$("export").addEventListener("click",()=>{if(!summary)return;const csv="date_utc,page_views\r\n"+summary.daily.map(d=>`${d.day},${Number(d.views)}`).join("\r\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=`civic-atlas-pageviews-${summary.since}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
translate(); load();
