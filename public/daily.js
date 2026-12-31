import {createDailyReader} from './daily-feed.js';
const readDaily=createDailyReader();
let archiveView=false;
import {digest} from './digest.js';
import {preferences} from './preferences.js';
import {esc,todayCN} from './reading.js';
import {openShare} from './brief-share.js';
import {controls,rate,voteFor,track} from './voices.js';
const panel=document.querySelector('#daily');
let days=[],editions=[],current=0,category='',mode='short',pending=false;
const memory=preferences('daily',()=>({category}));
function chooseEdition(index){
  current=index;
  const preferred=memory.read().category;
  category=editions[index].items.some(r=>r.category===preferred)?preferred:'';
  draw();
}
const dayLabel=day=>new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'long',day:'numeric',weekday:'short'}).format(new Date(day));
const url=(u,t)=>`<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`;
function dailyCard(r,day){
  const id=day+':'+r.key;
  return `<article class="dailyRow"><div class="dailyMeta">${r.kind==='watch'?`<strong class="dueDate">${esc(r.due)}${r.due<todayCN()?' · 已过期':''}</strong>`:(r.focus?'<strong class="focusLabel">重点</strong>':'')}<b>${esc(r.category)}</b><span>${esc(r.source)}</span><time>原文 ${esc(r.published)}</time></div>
    <details class="dailyDetail" ${mode==='full'?'open':''}><summary><span>${esc(r.title)}</span></summary>
    <p class="dailyOriginal">${esc(r.original)}</p><p><b>${esc(r.status)}</b>　${esc(r.summary)}</p>
    ${r.focus&&r.rationale?`<p><b>入选理由</b>　${esc(r.rationale)}</p>`:''}
    <p class="impact"><b>影响分析</b>　${esc(r.impact)}</p></details>
    <div class="dayActions">${controls(id,r.title,r.url)}${r.extra?url(r.extra,'补充资料'):''}${url(r.url,'原文')}</div></article>`;
}
function shortCard({item:r,kind},day){
  const watch=kind==='watch';
  const label=watch?'提醒':r.focus?'重点':'';
  const stamp=watch?r.due+(r.due<todayCN()?' · 已过期':''):(r.published.slice(0,4)===day.slice(0,4)?r.published.slice(5):r.published);
  return `<article class="shortItem ${r.focus?'isFocus':kind}">
    <details class="dailyDetail">
      <summary>
        <span class="rowLine">${label?`<b>${label}</b>`:''}${esc(r.category)}<span>·</span>${esc(r.status)}<time>${esc(stamp)}</time></span>
        <span class="rowTitle">${esc(r.title)}</span>
        ${r.focus?`<span class="soWhat"><b>工作提示</b>${esc(r.impact)}</span>`:''}
      </summary>
      <div class="shortMore">
        <div class="dailyMeta"><b>${esc(r.category)}</b><span>${esc(r.source)}</span><time>原文 ${esc(r.published)}</time></div>
        <p><b>${esc(r.status)}</b>　${esc(r.summary)}</p>
        ${r.focus&&r.rationale?`<p><b>入选理由</b>　${esc(r.rationale)}</p>`:''}
        ${r.focus?'':`<p class="impact"><b>影响分析</b>　${esc(r.impact)}</p>`}
        <p class="dailyOriginal">${esc(r.original)}</p>
        <div class="dayActions">${controls(day+':'+r.key,r.title,r.url)}${r.extra?url(r.extra,'补充资料'):''}${url(r.url,'原文')}</div>
      </div>
    </details>
  </article>`;
}
function draw(){
  const issue=editions[current],{day}=issue,sorted=digest(issue),items=sorted.map(x=>x.item),cats=[...new Set(items.map(r=>r.category))];
  const short=mode==='short';
  const focusCount=items.filter(r=>r.focus).length;
  const visible=items.filter(r=>!category||r.category===category);
  const news=visible.filter(r=>r.kind!=='watch');
  const reminders=visible.filter(r=>r.kind==='watch').sort((a,b)=>a.due.localeCompare(b.due));
  const list=rows=>rows.map(r=>dailyCard(r,day)).join('');
  const totalReminders=items.filter(r=>r.kind==='watch').length;
  const vote=voteFor(day);
  const heading=archiveView?'简报存档':day===todayCN()?'今日简报':day!==days[0]?'往期简报':'最近一期';
  const info=[(items.length-totalReminders)+' 条资讯'+(focusCount?'（重点 '+focusCount+' 条）':''),totalReminders?totalReminders+' 项提醒':''].filter(Boolean).join(' · ');
  panel.classList.toggle('shortMode',short);
  panel.dataset.day=day;
  const group=(rows,name,cls)=>rows.length?`<section class="briefGroup ${cls}">${name?`<h2>${name}</h2>`:''}<div class="shortList">${rows.map(row=>shortCard(row,day)).join('')}</div></section>`:'';
  panel.innerHTML=`<div class="dayHead"><div class="dayTitle"><h1>${heading}</h1>
    ${items.length?'<button type="button" id="shareIssue" aria-haspopup="dialog"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2"/></svg>分享本期</button>':''}</div>
    <div class="dayTools"><button type="button" id="edition" aria-label="选择日报日期 ${day}" aria-haspopup="dialog"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6m10-6v6M3 11h18M8 15h3m2 0h3"/></svg>${day}</button>
    <div class="editionMode" role="group" aria-label="简报版本"><button data-version="short" aria-pressed="${short}">简版</button><button data-version="compact" aria-pressed="${!short}">完整版</button></div></div>
    <div class="editionMeta"><p>${dayLabel(day).slice(-2)} · ${info}</p></div></div>
    ${!items.length?'<p>本期没有值得单独推送的新进展，可切换日期回看往期。</p>':short?
      group(sorted.filter(x=>x.item.focus),'','leadGroup')+
      group(sorted.filter(x=>!x.item.focus&&x.kind!=='watch'),focusCount?'更多动态':'本期动态','newsGroup')+
      group(sorted.filter(x=>!x.item.focus&&x.kind==='watch'),'日期提醒','reminderGroup'):
      `<nav class="dailyFilters" aria-label="筛选日报">${['',...cats].map(c=>`<button data-category="${esc(c)}" aria-pressed="${c===category}">${esc(c||'全部')} ${c?items.filter(r=>r.category===c).length:items.length}</button>`).join('')}<button id="readMode">${mode==='full'?'收起全部':'展开全部'}</button></nav>
      ${news.length?`<div class="dayList">${list(news)}</div>`:''}
      ${reminders.length?`<section class="watchList"><h3>持续关注</h3><div class="dayList">${list(reminders)}</div></section>`:''}`}`;
  if(archiveView){
    panel.insertAdjacentHTML('afterbegin','<p role="status" class="dailyError">实时数据暂不可用，显示 '+day+' 存档，可能缺少后续更新。<button type="button">重试</button></p>');
    panel.querySelector('.dailyError button').onclick=()=>loadDaily();
  }
  if(items.length){
    panel.querySelector('#shareIssue').onclick=()=>openShare(issue,()=>track('share',day,'daily'));
    panel.insertAdjacentHTML('beforeend',`<aside class="readerAsk">
      <div class="pulse" role="group" aria-label="本期评价"><strong class="pulsePrompt">这期对你有帮助吗？</strong>
      <div class="rateRow">${[['good','很有帮助'],['some','有一点'],['none','这期没有']].map(([k,label])=>`<button data-vote="${k}" aria-pressed="${vote===k}">${label}</button>`).join('')}</div>
      <small role="status">${vote?'本机已评价':'点选即提交本期评价'}</small></div>
      <div class="nextAsk"><span>想按行业或议题收到提醒？</span><button data-suggest aria-haspopup="dialog">告诉我们</button></div>
    </aside>`);
  }
  panel.querySelector('.dailyFilters')?.append(memory.button);
  panel.querySelector('#edition').onclick=()=>openCalendar(day);
  panel.querySelectorAll('[data-version]').forEach(b=>b.onclick=()=>{
    if(b.getAttribute('aria-pressed')==='true')return;
    mode=b.dataset.version;draw();
    panel.querySelector('[data-version][aria-pressed=true]').focus({preventScroll:true});
  });
  const expand=panel.querySelector('#readMode');
  if(expand)expand.onclick=()=>{mode=mode==='full'?'compact':'full';draw();panel.querySelector('#readMode').focus({preventScroll:true})};
  panel.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{category=b.dataset.category;memory.update();draw();panel.querySelector('[aria-pressed=true][data-category]').focus({preventScroll:true})});
  panel.querySelectorAll('[data-vote]').forEach(b=>b.onclick=async()=>{
    const group=b.closest('.pulse');group.querySelectorAll('[data-vote]').forEach(el=>el.disabled=true);
    const ok=await rate(day,b.dataset.vote);
    group.querySelectorAll('[data-vote]').forEach(el=>{el.disabled=false;if(ok)el.setAttribute('aria-pressed',String(el===b))});
    group.querySelector('[role=status]').textContent=ok?'已提交，谢谢！':'未提交，请重试';
  });
}
const startDay='2026-11-27';
function openCalendar(selected){
  const available=days.filter(d=>d>=startDay);
  const months=[...new Set(available.map(d=>d.slice(0,7)))].sort();
  let index=Math.max(0,months.indexOf(selected.slice(0,7)));
  const dialog=document.createElement('dialog');
  dialog.className='atlasCalendar';
  dialog.setAttribute('aria-label','选择简报日期');
  dialog.innerHTML=`<div class="monthNav"><button aria-label="上个月">‹</button><strong aria-live="polite"></strong><button aria-label="下个月">›</button></div>
    <div class="monthGrid"></div><div class="calendarFoot"><button>最近一期</button><button>关闭</button></div>`;
  const [prev,next,latest,close]=dialog.querySelectorAll('button');
  function render(){
    const month=months[index]||startDay.slice(0,7);
    const [year,m]=month.split('-').map(Number);
    const offset=(new Date(Date.UTC(year,m-1,1)).getUTCDay()+6)%7;
    const count=new Date(Date.UTC(year,m,0)).getUTCDate();
    prev.disabled=index===0;next.disabled=index>=months.length-1;
    dialog.querySelector('strong').textContent=year+'年'+m+'月';
    let cells=[...'一二三四五六日'].map(d=>'<span>'+d+'</span>').join('')+'<i></i>'.repeat(offset);
    for(let n=1;n<=count;n++){
      const day=month+'-'+String(n).padStart(2,'0');
      cells+=`<button data-day="${day}" aria-label="${day}" ${day===selected?'aria-current="date"':''} ${available.includes(day)?'':'disabled'}>${n}</button>`;
    }
    dialog.querySelector('.monthGrid').innerHTML=cells;
  }
  const select=async day=>{
    if(pending||!day)return;
    dialog.close();
    if(day===selected)return;
    await loadDaily(day);
    panel.querySelector('#edition')?.focus({preventScroll:true});
  };
  prev.onclick=()=>{index--;render()};
  next.onclick=()=>{index++;render()};
  latest.onclick=()=>select(available[0]);
  close.onclick=()=>dialog.close();
  dialog.onclick=e=>{
    if(e.target.dataset.day)select(e.target.dataset.day);
    if(e.target===dialog){
      const b=dialog.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
    }
  };
  dialog.onclose=()=>dialog.remove();
  render();document.body.append(dialog);dialog.showModal();
  dialog.querySelector('[aria-current="date"]')?.focus();
}
export async function loadDaily(selection){
  if(pending)return;
  pending=true;
  const address=new URL(location.href);
  const target=selection||address.searchParams.get('day')||'';
  const prior=panel.querySelector('#edition');
  if(prior){prior.disabled=true;prior.setAttribute('aria-busy','true')}
  else panel.textContent='正在读取简报…';
  try{
    const data=await readDaily(target);
    if(!data.editions.length)throw Error();
    const issue=data.editions.find(e=>e.day===target)||data.editions[0];
    if(selection&&issue.day!==selection)throw Error();
    const changed=archiveView!==data.offline;
    archiveView=data.offline;
    days=data.days||data.editions.map(e=>e.day);
    if(changed||selection||JSON.stringify(issue)!==JSON.stringify(editions[0])||!panel.querySelector('.dayHead')||panel.querySelector('.dailyError')){
      editions=[issue];chooseEdition(0);
      document.dispatchEvent(new CustomEvent('atlas-edition'));
    }
    if(selection){
      if(!data.offline&&issue.day===days[0])address.searchParams.delete('day');
      else address.searchParams.set('day',issue.day);
      history.replaceState(history.state,'',address);
    }

  }catch{
    panel.querySelector('.dailyError')?.remove();
    if(!prior)panel.innerHTML='';
    panel.insertAdjacentHTML('afterbegin','<p class="dailyError">简报暂时无法加载。<button type="button">重新加载</button></p>');
    panel.querySelector('.dailyError button').onclick=()=>loadDaily(selection);
    if(target&&!prior){
      const latest=document.createElement('button');
      latest.textContent='查看最近一期';
      latest.onclick=()=>{
        address.searchParams.delete('day');
        history.replaceState(history.state,'',address);
        loadDaily();
      };
      panel.querySelector('.dailyError').append(latest);
    }
  }finally{
    if(prior){prior.disabled=false;prior.removeAttribute('aria-busy')}
    pending=false;
  }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!panel.hidden)loadDaily()});
