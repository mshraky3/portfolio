// The HTML of the private daily page (see run.js). No personal text in here:
// the page fetches everything from /run/state after sign-in.
const FONTS = `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap">`;

const CSS = `
:root{--bg:#120d14;--panel:#1c151f;--line:#3a2f3f;--text:#f4eef3;--soft:#bcaebb;--accent:#e0319b;--accent-ink:#1a0512;--good:#6fd3a1;--warn:#f2b65c;--r:10px}
*{box-sizing:border-box}
html{color-scheme:dark}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.55 "IBM Plex Sans Arabic","Segoe UI",Tahoma,sans-serif}
main{max-width:760px;margin:0 auto;padding:24px 16px 64px}
h1,h2,h3,p{margin:0}
h1{font-size:32px;line-height:1.15;font-weight:700}
h2{font-size:20px;line-height:1.3;font-weight:700}
section{margin-top:48px}
section>h2{margin-bottom:12px}
.soft{color:var(--soft)}
.small{font-size:14px}
.num{font-variant-numeric:tabular-nums}
.top{display:flex;flex-wrap:wrap;gap:8px 24px;align-items:end;justify-content:space-between}
.today{font-weight:700;font-size:20px}
.today.zero{color:var(--warn)}.today.met{color:var(--good)}
.days{display:grid;grid-template-columns:repeat(auto-fill,minmax(14px,1fr));gap:4px;margin-top:24px}
.days i{height:14px;border-radius:3px;background:#2a212d}
.days .hit{background:var(--accent)}
.days .miss{background:none;box-shadow:inset 0 0 0 1px #8d6a35}
.days .now{outline:2px solid var(--text);outline-offset:1px}
.key{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:8px}
.key span::before{content:"";display:inline-block;width:10px;height:10px;border-radius:3px;margin-inline-end:6px;background:var(--accent)}
.key .m::before{background:none;box-shadow:inset 0 0 0 1px #8d6a35}
.next{margin-top:32px;background:var(--panel);border:1px solid var(--line);border-radius:var(--r);padding:20px}
.next h2{font-size:24px;margin:4px 0 8px}
.msg{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--bg);border-radius:var(--r);padding:14px 16px;margin-top:16px;max-height:340px;overflow:auto;line-height:1.7}
.row{display:flex;flex-wrap:wrap;gap:12px;margin-top:16px}
button,.btn{font:inherit;font-weight:600;min-height:44px;padding:8px 18px;border-radius:var(--r);border:1px solid var(--line);background:none;color:var(--text);cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;transition:background .15s,border-color .15s}
button:hover,.btn:hover{background:#2a212d;border-color:#5a4a60}
button:active{background:#332837}
.main{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.main:hover{background:#f04fae;border-color:#f04fae}
button:disabled{opacity:.55;cursor:progress}
.link{border:0;min-height:44px;padding:0 6px;color:var(--soft);font-weight:400;text-decoration:underline;text-underline-offset:3px}
:focus-visible{outline:2px solid #ffd1ec;outline-offset:2px}
form{display:grid;gap:12px}
.two{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
label{display:grid;gap:4px;font-size:14px;color:var(--soft)}
input,select,textarea{font:inherit;color:var(--text);background:var(--panel);border:1px solid #6b5a70;border-radius:var(--r);padding:10px 12px;min-height:44px;width:100%}
textarea{min-height:88px;resize:vertical}
.nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:16px}
.nums b{display:block;font-size:28px;line-height:1.2}
.rows>div{padding:14px 0;border-top:1px solid var(--line)}
.rows .head{display:flex;gap:4px 16px;justify-content:space-between;flex-wrap:wrap}
ul{margin:0;padding:0;list-style:none}
li{display:flex;gap:12px;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding:6px 0;overflow-wrap:anywhere}
li>span{min-width:0}
.err{color:#ffb4a8;min-height:24px}
.warn{color:var(--warn)}
.won{border-color:var(--good)}
summary{cursor:pointer;min-height:44px;display:flex;align-items:center;color:var(--soft);text-decoration:underline;text-underline-offset:3px}
.gate{max-width:420px;padding-top:18vh}
.gate>*+*{margin-top:16px}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

const shell = (nonce, title, body, script = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#130f16"><link rel="manifest" href="/run/app.webmanifest"><link rel="icon" href="/run/icon-192.png"><link rel="apple-touch-icon" href="/run/icon-192.png"><meta name="robots" content="noindex,nofollow"><title>${title}</title>${FONTS}<style nonce="${nonce}">${CSS}</style></head><body>${body}${script ? `<script nonce="${nonce}">${script}</script>` : ""}</body></html>`;

export const loginPage = (nonce, msg = "") =>
  shell(nonce, "Sign in", `<main class="gate"><h1>Private page</h1><p class="soft">The sign-in link goes to the owner's inbox. There is no password.</p><button class="main" id="b">Email me a sign-in link</button><p id="m" role="status" class="${msg ? "warn" : "soft"}">${msg}</p></main>`,
    `const b=document.getElementById("b"),m=document.getElementById("m");b.onclick=async()=>{b.disabled=true;m.className="soft";m.textContent="Sending";try{const r=await fetch("/run/login",{method:"POST"});const j=await r.json();m.textContent=r.ok?"Sent. Open the link from your inbox on this device.":j.error;if(!r.ok)m.className="warn"}catch{m.textContent="No connection. Try again.";m.className="warn"}b.disabled=false}`);

export const enterPage = (nonce, token) =>
  shell(nonce, "Sign in", `<main class="gate"><h1>Open your page</h1><p class="soft">This keeps you signed in on this device.</p><form method="post" action="/run/enter"><input type="hidden" name="t" value="${token}"><button class="main">Open</button></form></main>`);

const BODY = `<main id="app" aria-busy="true"><p class="soft">Loading</p></main>`;

// Runs in the browser. Text from the database only ever goes in as textContent.
const APP = String.raw`
const app=document.getElementById("app");let S,skipping=false,note="";
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const[a,v]of Object.entries(p)){if(v==null||v===false)continue;if(a==="on")for(const[n,f]of Object.entries(v))e.addEventListener(n,f);else if(a==="cls")e.className=v;else e.setAttribute(a,v===true?"":v)}for(const c of k.flat())if(c!=null&&c!==false)e.append(c);return e};
const KIND={sent:"Sent",reply:"Reply",interview:"Interview",offer:"Offer",payment:"Payment",project:"Short job",contract:"Contract",skip:"Skipped",task:"Done"};
const fmt=n=>Number(n).toLocaleString("en-US");
const nice=d=>new Date(d+"T12:00:00Z").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"});
async function call(path,body,btn){if(btn)btn.disabled=true;try{const r=await fetch("/run"+path,body===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const j=await r.json().catch(()=>({error:"The server did not answer properly. Try again."}));if(!r.ok)throw new Error(j.error);S=j;note="";return true}catch(e){note=e.message==="Failed to fetch"?"No connection. Nothing was saved.":e.message;return false}finally{if(btn)btn.disabled=false}}
const act=(path,body)=>async ev=>{if(await call(path,body,ev.currentTarget))skipping=false;draw()};
const say=()=>el("p",{cls:"err",role:"alert"},note);
const tot=(lane,kind)=>S.lanes.filter(r=>r.lane===lane&&r.kind===kind).reduce((a,r)=>a+(kind==="payment"?r.sar:r.n),0);
function strip(){const g=el("div",{cls:"days",role:"img","aria-label":S.dayNo+" days gone, "+S.missed+" with nothing sent"});const a=Date.parse(S.plan.start);for(let i=0;i<S.length;i++){const d=new Date(a+i*864e5).toISOString().slice(0,10),n=S.byDay[d]||0;g.append(el("i",{cls:[n?"hit":d<S.today?"miss":"",d===S.today?"now":""].join(" ").trim(),title:nice(d)+": "+n+" sent"}))}return g}
function nextCard(){const it=S.next[0];if(!it)return el("div",{cls:"next"},el("h2",{},"The queue is empty"),el("p",{cls:"soft"},"Ask Claude to prepare more actions, then paste them under Add actions. Anything you send yourself still counts: log it below."),say());
const lane=S.plan.lanes.find(l=>l.id===it.lane);
const card=el("div",{cls:"next"},el("p",{cls:"soft small"},S.sentToday>=S.goal?"Today is done. This is next if you want one more.":lane?lane.name:""),el("h2",{dir:"auto"},it.title),it.why&&el("p",{cls:"soft",dir:"auto"},it.why),it.body&&el("div",{cls:"msg",dir:"auto",tabindex:"0"},it.body));
const row=el("div",{cls:"row"},el("button",{cls:"main",on:{click:act("/item/"+it.id+"/sent",{})}},"I sent it"));
if(it.body)row.append(el("button",{on:{click:async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(it.body);b.textContent="Copied"}catch{b.textContent="Select the text and copy it"}}}},"Copy message"));
if(it.url)row.append(el("a",{cls:"btn",href:it.url,target:"_blank",rel:"noopener noreferrer"},"Open link"));
if(!skipping&&S.skipsLeft>0)row.append(el("button",{cls:"link",on:{click:()=>{skipping=true;draw();document.getElementById("why").focus()}}},"Skip"));
card.append(row);
if(skipping)card.append(el("form",{on:{submit:async e=>{e.preventDefault();const v=e.target.reason.value;if(await call("/item/"+it.id+"/skip",{reason:v},e.submitter))skipping=false;draw()}}},el("label",{},"Why skip it? ("+S.skipsLeft+" left today)",el("input",{id:"why",name:"reason",required:true,minlength:"5",maxlength:"300"})),el("div",{cls:"row"},el("button",{},"Skip it"),el("button",{type:"button",cls:"link",on:{click:()=>{skipping=false;draw()}}},"Keep it"))));
card.append(say());return card}
function logForm(){return el("form",{on:{submit:async e=>{e.preventDefault();const f=e.target;const b=Object.fromEntries(new FormData(f));if(await call("/log",b,e.submitter))draw();else f.querySelector(".err").textContent=note}}},el("div",{cls:"two"},el("label",{},"What happened",el("select",{name:"kind"},["sent","reply","interview","offer","project","payment","contract"].map(k=>el("option",{value:k},{sent:"I sent something",reply:"Someone replied",interview:"An interview was set",offer:"I got an offer",payment:"Money arrived",project:"I won a short job (the count goes on)",contract:"I signed a job or a contract of 3+ months (this ends the count)"}[k])))),el("label",{},"Where it belongs",el("select",{name:"lane"},S.plan.lanes.map(l=>el("option",{value:l.id},l.name)))),el("label",{},"Person or company",el("input",{name:"who",required:true,maxlength:"160",dir:"auto"})),el("label",{},"Amount in SAR (money or contract)",el("input",{name:"amount",type:"number",min:"1",step:"any",inputmode:"decimal"}))),el("label",{},"Date (interview, or when to answer)",el("input",{name:"nextDate",type:"date"})),el("label",{},"Note (for a contract: role and start date)",el("input",{name:"note",maxlength:"1000",dir:"auto"})),el("p",{cls:"err",role:"alert"}),el("div",{},el("button",{},"Save")))}
const box=(h,...k)=>el("section",{},el("h2",{},h),...k);
function draw(){app.removeAttribute("aria-busy");if(!S){app.replaceChildren(el("h1",{},"Could not load"),el("p",{cls:"err"},note),el("button",{on:{click:start}},"Try again"));return}
if(S.empty){app.replaceChildren(el("h1",{},"No plan loaded yet"),el("p",{cls:"soft"},"The plan is added once, when the page is set up."));return}
const met=S.sentToday>=S.goal,late=S.mailLate;
const out=[el("div",{cls:"top"},el("div",{},el("p",{cls:"soft"},S.over?S.over+" days past "+nice(S.plan.end)+". It goes on until you sign.":S.left+" days left, until "+nice(S.plan.end)),el("h1",{cls:"num"},S.dayNo?"Day "+S.dayNo+" of "+S.length:"Starts "+nice(S.plan.start))),el("p",{cls:"today num "+(met?"met":S.sentToday?"":"zero")},S.sentToday+" of "+S.goal+" sent today")),strip(),el("p",{cls:"key small soft"},el("span",{},"something was sent"),el("span",{cls:"m"},"nothing was sent ("+S.missed+")"))];
if(late)out.push(el("p",{cls:"warn small"},(S.lastMail?"The last reminder e-mail "+(S.lastMail.ok?"was more than a day ago":"failed"):"No reminder e-mail has gone out yet")+". Tell Claude."));
if(S.contract)out.push(el("div",{cls:"next won"},el("h2",{dir:"auto"},"You landed one: "+S.contract.who),el("p",{dir:"auto"},S.contract.note),el("p",{cls:"soft"},"Signed "+nice(S.contract.day)+", "+fmt(S.contract.amount)+" SAR. The daily e-mails have stopped.")));else out.push(nextCard());
if(S.next.length>1)out.push(el("section",{},el("h2",{},"After that"),el("ul",{},S.next.slice(1).map(i=>el("li",{},el("span",{dir:"auto"},i.title)))),el("p",{cls:"small "+(S.queueDays<7?"warn":"soft")},S.ready+" ready, about "+S.queueDays+" days."+(S.queueDays<7?" Copy for any assistant (below) and ask for more.":""))));
if(!S.contract&&S.idle>=3&&!S.sentToday)out.splice(3,0,el("p",{cls:"warn"},S.idle+" days with nothing sent. Nothing needs catching up. Send only this one."));
if(S.due.length)out.push(box("Also due",el("ul",{},S.due.map(i=>el("li",{},el("div",{},el("span",{dir:"auto"},i.title),i.why&&el("p",{cls:"soft small",dir:"auto"},i.why)),el("span",{cls:"row"},i.url&&el("a",{cls:"btn",href:i.url,target:"_blank",rel:"noopener noreferrer"},"Open link"),el("button",{"aria-label":"Done, "+i.title,on:{click:act("/item/"+i.id+"/sent",{})}},"Done"),el("button",{cls:"link","aria-label":"In a week, "+i.title,on:{click:act("/item/"+i.id+"/later",{})}},"In a week")))))));
out.push(box("Log something else",logForm()));
out.push(box("The real numbers",el("div",{cls:"nums num"},[["Sent",S.totals.sent],["Last 7 days",S.week],["Replies",S.totals.reply],["Interviews",S.totals.interview],["Offers",S.totals.offer],["Short jobs",S.totals.project],["SAR received",S.totals.sar],["Months in a row with money",S.totals.moneyMonths]].map(([k,v])=>el("div",{},el("b",{},fmt(v)),el("span",{cls:"soft small"},k))))));
out.push(box("The two goals",el("div",{cls:"rows"},S.plan.goals.map(g=>el("div",{},el("h3",{},g.title),el("p",{cls:"soft"},g.text))))));
out.push(box("Continue anywhere",el("p",{cls:"soft"},"This copies the whole plan, the numbers and the next steps. Paste it into Claude on any account or device, and it knows where you are."),el("div",{},el("button",{on:{click:async e=>{const b=e.currentTarget;b.disabled=true;try{const r=await fetch("/run/brief");if(!r.ok)throw 0;const t=await r.text();try{await navigator.clipboard.writeText(t);b.textContent="Copied"}catch{const a=el("textarea",{readonly:true,"aria-label":"The text to copy"});a.value=t;b.parentNode.append(a);a.select();if(document.execCommand("copy")){a.remove();b.textContent="Copied"}else b.textContent="Select the text and copy it"}}catch{b.textContent="Could not load it. Try again"}b.disabled=false}}},"Copy for any assistant"))));
if(S.plan.horizons)out.push(box("The road",el("div",{cls:"rows"},S.plan.horizons.map(h=>el("div",{},el("h3",{},h.when),el("p",{cls:"soft"},h.text))))));
if(S.ahead.length)out.push(box("Dates ahead",el("ul",{},S.ahead.map(i=>el("li",{},el("span",{dir:"auto"},i.title),el("span",{cls:"soft small"},nice(i.not_before)))))));
out.push(box("Where the effort goes",el("div",{cls:"rows"},S.plan.lanes.map(l=>el("div",{},el("div",{cls:"head"},el("h3",{},l.name),el("span",{cls:"soft num"},tot(l.id,"sent")+" sent, "+tot(l.id,"reply")+" replies, "+fmt(tot(l.id,"payment"))+" SAR")),el("p",{cls:"soft"},l.rule))))));
out.push(box("Parked ideas",el("p",{cls:"soft"},"A new idea does not change the plan today. It waits here until "+(S.nextReview?nice(S.nextReview):"the next review")+"."),el("form",{on:{submit:async e=>{e.preventDefault();const f=e.target;if(await call("/idea",{text:f.text.value},e.submitter))draw();else f.querySelector(".err").textContent=note}}},el("label",{},"Idea",el("input",{name:"text",required:true,minlength:"3",maxlength:"300",dir:"auto"})),el("p",{cls:"err",role:"alert"}),el("div",{},el("button",{},"Park it"))),S.ideas.length?el("ul",{},S.ideas.map(i=>el("li",{},el("span",{dir:"auto"},i.who),el("span",{cls:"soft small"},nice(i.day))))):null));
out.push(box("History",S.log.length?el("ul",{},S.log.map(r=>el("li",{},el("span",{dir:"auto"},KIND[r.kind]+": "+r.who+(r.amount?" ("+fmt(r.amount)+" SAR)":"")+(r.note?" - "+r.note:"")),el("span",{cls:"soft small"},nice(r.day)," ",el("button",{cls:"link","aria-label":"Undo "+r.who,on:{click:act("/log/"+r.id+"/undo",{})}},"Undo"))))):el("p",{cls:"soft"},"Nothing yet. The first thing you send shows up here.")));
out.push(el("section",{},el("details",{},el("summary",{},"Add actions from Claude"),el("form",{on:{submit:async e=>{e.preventDefault();const f=e.target;if(await call("/import",{json:f.json.value},e.submitter))draw();else f.querySelector(".err").textContent=note}}},el("label",{},"Paste the text Claude prepared",el("textarea",{name:"json",required:true})),el("p",{cls:"err",role:"alert"}),el("div",{},el("button",{},"Add"))))));
app.replaceChildren(...out)}
async function start(){await call("/state");draw()}
start();
let seen=Date.now();document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-seen>6e5&&!skipping&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){seen=Date.now();start()}});
`;

export const runPage = (nonce) => shell(nonce, "Until it lands", BODY, APP);
