import {preferences,restoreSelect} from './preferences.js';
import {controls,track} from './voices.js';
import {loadDaily} from './daily.js';
import {data as institutions} from './data.js';
import {statusGroup,topics,topicsNav,issueFor,stamp,newest,section,isEvent,matches,nextDates,todayCN,storyLink,ruleLink,directorySource} from './reading.js';
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=u=>{try{const v=new URL(u);return ['https:','http:'].includes(v.protocol)?v.href:'#'}catch{return '#'}};
const types=['研究与数据','方法与工具','市场实践'];
const regions=['中国内地','中国香港','欧盟','英国','美国','欧洲','其他地区','跨区域','未标注'];
const themes=['气候与能源','可持续发展','可持续金融','AI＋可持续','披露与鉴证','供应链与产品','自然与生物多样性'];
const themeTone={'全部':'all','气候与能源':'climate','可持续发展':'sustainability','可持续金融':'finance','AI＋可持续':'ai','披露与鉴证':'disclosure','供应链与产品':'supply','自然与生物多样性':'nature'};
const tabs=['brief','research','finance','policies','daily'];
const emptyFeed=()=>({q:'',type:'全部',theme:'全部',region:'全部',period:'all',source:'全部',shown:6});
const feeds={research:emptyFeed(),finance:emptyFeed()};
let policy={q:'',theme:'全部',region:'全部',status:'全部'},financeSourceType='全部';
let data=null,sources=[],sourceMap=new Map(),active='research',lastDialogTrigger=null;
const allRecords=()=>[...(data?.items||[]),...(data?.previews||[])];
const uniq=a=>[...new Set(a.filter(Boolean))];
const labelRegion=r=>(r.regions?.length?r.regions:['未标注']);
const panelOf=r=>section(r,sourceMap.get(r.source_id));
const recordsFor=panel=>allRecords().filter(r=>panelOf(r)===panel);
function selectTab(name,{focus=false,push=false}={}){
  active=tabs.includes(name)?name:'brief';
  for(const id of tabs){const selected=id===active;$(`#${id}`).hidden=!selected;const t=$(`#${id}Tab`);t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1;if(selected&&focus)t.focus()}
  $('#siteHeader .menuToggle span').textContent=$('#'+active+'Tab').textContent;
  if(active==='daily')loadDaily();
  if(data)track('visit','',active);
  $('.frontierHero').hidden=active==='daily';
  $('#findAll').hidden=active==='daily';
  $('#researchCount').hidden=active==='daily';
  if(push)window.scrollTo(0,0);
  if(push&&active==='brief')renderBrief();
  if(push&&location.hash!==`#${active}`)history.pushState(null,'',`#${active}`);
}
const briefState={limit:8,route:'',origin:null};
const sourceOf=r=>sourceMap.get(r.source_id);
const nameOf=r=>sourceOf(r)?.short||r.institute||r.issuer;
const linked=(p,r)=>(r.related_policy_ids||[]).includes(p.id);
const official=(url,label='官方原文')=>`<a class="official" target="_blank" rel="noopener" href="${esc(safeUrl(url))}">${label}</a>`;
const readTag=r=>isEvent(r)?'政策动态':sourceOf(r)?.group==='智库研究'?'智库研究':r.content_type;
const row=r=>`<article class="newsRow"><div class="newsMeta"><b class="kind-${panelOf(r)}">${esc(readTag(r))}</b> ${esc(nameOf(r))}<time>${esc(stamp(r))}</time></div>
${storyLink(r)}<p>${esc(r.summary)}</p></article>`;
const policyRow=p=>`<article class="ruleRow"><div class="newsMeta">${esc(p.regions.join(' · '))} · ${esc(p.instrument_type)}</div>${ruleLink(p)}<p>${esc(p.legal_status)}</p></article>`;
const dateRow=m=>`<div class="dateRow"><time>${esc(m.date)}</time>${ruleLink(m.policy)}<p>${esc(m.label)}</p></div>`;
function renderBrief(route='brief',value=''){
  const topic=topics.find(t=>t.id===value&&route==='topic');
  const q=route==='search'?value:'',source=route==='source'?sourceMap.get(value):null;
  const test=r=>topic?issueFor(topic,r):source?r.source_id===source.id:matches(r,q,sourceOf(r));
  const terms=q.toLowerCase().trim().split(/\s+/);
  const orgs=q?institutions.filter(d=>terms.every(w=>[d.name,d.full,d.short,d.country,d.city,d.summary,...d.topics].join(' ').toLowerCase().includes(w))):[];
  const orgLinks=orgs.length?'<div class="matchedOrgs"><b>智库目录 · '+orgs.length+'</b>'+orgs.map(d=>'<a href="/directory.html#org/'+d.id+'">'+esc(d.name)+' · '+esc(d.short)+'</a>').join('')+'</div>':'';
  const articles=data.items.filter(test).sort(newest);
  const rules=data.policies.filter(p=>test(p)||(!source&&!topic&&articles.some(r=>linked(p,r))));
  const upcoming=nextDates(rules,todayCN());
  const home=!topic&&!q&&!source;
  const key=route+'/'+value;
  if(briefState.route!==key)briefState.limit=8;
  briefState.route=key;
  $('#findText').value=q;
  $('#issueNav').innerHTML='<a href="#brief" class="theme-all">全部动态</a>'+topicsNav().replaceAll('/frontier.html#','#');
  for(const a of $('#issueNav').children)if(a.hash===(topic?'#topic/'+topic.id:home?'#brief':''))a.setAttribute('aria-current','true');
  const title=topic?.question||(q?'搜索「'+q+'」':source?.name||'最新动态');
  const intro=topic?.hint||source?.focus||'';
  const n=articles.length,more=n>briefState.limit;
  const sourceLinks=source?source.entries.map(e=>official(e.url,esc(e.label))).join(' '):'';
  const aside=home?
    `<h2>接下来的政策节点</h2>${upcoming.slice(0,4).map(dateRow).join('')||'<p>暂无已收录的后续节点</p>'}<a class="allRules" href="#policies">查看全部 ${rules.length} 项政策</a>`:
    `<h2>相关政策 · ${rules.length}</h2>${rules.map(policyRow).join('')}`;
  $('#briefBody').innerHTML=`<div class="briefGrid"><section><div class="deskHead"><h2>${esc(title)}</h2>${home?'':'<a href="#brief">返回速览</a>'}</div>
    ${orgLinks}${intro?`<p class="intro">${esc(intro)} ${sourceLinks}</p>`:''}
    ${!home&&rules.length?`<button class="jumpRules" type="button">查看相关政策 · ${rules.length} 项 ↓</button>`:''}
    <div class="newsRows">${articles.slice(0,briefState.limit).map(row).join('')||`<p>${rules.length?'没有匹配的公开动态，可查看相关政策。':orgs.length?'可点击上方机构名称查看档案和研究专栏。':'未找到匹配的公开内容。试试机构简称或其他关键词。'}</p>`}</div>
    ${more?`<button class="hubReset" id="moreNews">继续阅读 · 还有 ${n-briefState.limit} 条</button>`:''}</section>
    ${home||rules.length?`<aside tabindex="-1">${aside}</aside>`:''}</div>`;
  const jump=$('.jumpRules');
  if(jump)jump.onclick=()=>{const box=$('#briefBody aside');box.focus();box.scrollIntoView({block:'start'})};
  const load=$('#moreNews');
  if(load)load.onclick=()=>{const index=briefState.limit;briefState.limit+=8;renderBrief(route,value);document.querySelectorAll('#briefBody .newsRow>a')[index]?.focus({preventScroll:true})};
}
function readingLinks(r){
  const direct=data.policies.filter(p=>linked(p,r));
  const peers=data.items.filter(a=>a.id!==r.id&&!isEvent(a)&&a.source_id===r.source_id).slice(0,2);
  const paths=topics.filter(t=>issueFor(t,r)).slice(0,2);
  return `<div class="bridgeLinks">${direct.map(p=>ruleLink(p,'关联政策 · '+p.name)).join('')}
  ${paths.map(t=>`<a href="#topic/${t.id}">同题阅读 · ${t.name}</a>`).join('')}
  ${peers.length?`<a href="#source/${encodeURIComponent(r.source_id)}">更多来自 ${esc(nameOf(r))} 的内容</a>`:''}</div>`;
}
function showReader(route,value){
  const policyMode=route==='rule';
  const r=(policyMode?data.policies:data.items).find(x=>x.id===value);
  if(!r)return false;
  const modal=$('#reader');
  const org=institutions.find(d=>directorySource(d,sources)?.id===r.source_id);
  const events=policyMode?data.items.filter(a=>linked(r,a)&&isEvent(a)).sort(newest):[];
  const related=policyMode?data.items.filter(a=>linked(r,a)&&!isEvent(a)):[];
  const terms=[/航运/,/电池/,/生物多样性/,/气候适应|气候韧性/,/资产所有者/,/分类法|分类标准/,/气候融资|减排融资/,/碳边境|CBAM/i,/气候披露|气候相关风险/,/森林|毁林/].filter(term=>term.test(r.title||r.name));
  const extras=data.items.filter(a=>a.id!==r.id&&!isEvent(a)&&!related.includes(a)&&terms.some(t=>t.test(a.title))).slice(0,2);
  const links=(label,rows)=>rows.length?`<h3>${label}</h3>${rows.map(a=>`<div class="readerLink">${esc(stamp(a))} · ${esc(nameOf(a))} ${storyLink(a)}</div>`).join('')}`:'';
  const body=policyMode?`<p class="statusLine">${esc(r.legal_status)} · 核验截至 ${esc(r.status_as_of)}</p>
    <h3>涉及对象</h3><p>${esc(r.scope)}</p>${r.obligation_channels?.length?`<h3>影响方式</h3><p>${esc(r.obligation_channels.join('；'))}</p>`:''}<h3>主要要求</h3><div class="newsMeta">${[['发布',r.published_at],['生效',r.effective_from],['开始适用',r.applies_from]].filter(x=>x[1]).map(([label,value])=>label+' '+esc(value)).join(' · ')}</div><p>${esc(r.last_change)}</p>
    ${r.implementation_note?`<p>${esc(r.implementation_note)}</p>`:''}
    ${(r.milestones||[]).map(m=>`<p class="readerLink">${esc(m.date)} · ${esc(m.label)}</p>`).join('')}
    ${official(r.official_url)} ${(r.references||[]).map(a=>official(a.url,esc(a.label))).join(' ')}
    ${links('相关动态',events)}${links('关联研究',related)}`:
    `<p class="originalName">${esc(r.original_title)}</p><p>${esc(r.summary)}</p>
    ${r.why_it_matters?`<h3>为何值得关注</h3><p>${esc(r.why_it_matters)}</p>`:''}${official(r.url)}
    ${org?`<a class="official" href="/directory.html#org/${org.id}">查看 ${esc(org.short)} 档案</a>`:''}`;
  $('#readerBody').innerHTML=`<div class="newsMeta">${esc(r.issuer||r.institute)} · ${policyMode?esc(r.instrument_type):displayDate(r)}</div><h2 id="readerTitle">${esc(r.name||r.title)}</h2>${body}${readingLinks(r)}${links('同题延伸阅读',extras)}`;
  $('#readerBody').insertAdjacentHTML('beforeend',controls(r.id,r.name||r.title,r.official_url||r.url,true));
  track('expand',r.id,policyMode?'policies':panelOf(r));
  if(!modal.open){briefState.origin=document.activeElement;modal.showModal()}
  modal.scrollTop=0;$('#reader .close').focus({preventScroll:true});return true;
}
function fromHash(){
  const h=location.hash.slice(1),[route,...args]=h.split('/');
  let value='';try{value=decodeURIComponent(args.join('/'))}catch{}
  if(!data){selectTab(tabs.includes(h)?h:'brief');return}
  if(['read','rule'].includes(route)){
    if(!$('#briefBody').children.length){renderBrief();track('visit','','brief')}
    if(showReader(route,value))return;
  }
  if($('#reader').open)$('#reader').close();
  const aliases={latest:'research',sources:'research',watchlist:'research',financeSources:'finance',policySources:'policies'};
  selectTab(aliases[h]||h);
  if(active==='brief')renderBrief(route,value);
  if(['watchlist','financeSources','policySources','sources'].includes(h))document.getElementById(h==='sources'?'watchlist':h)?.scrollIntoView({block:'start'});
  else if(!briefState.restoring&&['topic','source','search','brief'].includes(route))window.scrollTo(0,0);
  briefState.restoring=false;
}
function wireReading(){
  const reader=$('#reader');
  const close=()=>{
    reader.close();
    if(briefState.depth){briefState.restoring=true;history.go(-briefState.depth);briefState.depth=0}
    else{history.replaceState(null,'','#brief');fromHash()}
    briefState.origin?.focus?.({preventScroll:true});
  };
  reader.addEventListener('cancel',e=>{e.preventDefault();close()});
  $('#reader .close').onclick=close;
  reader.onclick=e=>{if(e.target===reader&&e.clientX!==undefined){const b=reader.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()}};
  $('#findAll').onsubmit=e=>{e.preventDefault();const q=$('#findText').value.trim();location.hash=q?'search/'+encodeURIComponent(q):'brief'};
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(e.defaultPrevented||!a||a.matches('[role="tab"],[data-source-jump]')||a.origin!==location.origin||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target==='_blank')return;
    if(['/frontier','/frontier.html'].includes(a.pathname)&&a.hash){
      e.preventDefault();
      if(/^#(read|rule)\//.test(a.hash)){
        if(a.hash===location.hash)return;
        briefState.depth=(reader.open?briefState.depth||0:0)+1;
        history.pushState({depth:briefState.depth},'',a.hash);fromHash();
      }else{
        if(reader.open)reader.close();
        briefState.depth=0;history.pushState(null,'',a.hash);fromHash();
      }
    }
  });
}
function options(id,values,allLabel='全部'){$(id).innerHTML=`<option value="全部">${esc(allLabel)}</option>`+uniq(values).map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('')}
function typeClass(r){const tone=themeTone[r.themes?.[0]]||'sustainability';return r.content_type==='政策与监管'?'policy':tone==='ai'?'tech':tone}
function tags(r){return [r.content_type,...(r.themes||[])].map(t=>`<span>${esc(t)}</span>`).join('')}
function displayDate(r){const updated=r.change_type==='实质更新';return `${updated?'更新':'发布'} ${esc(updated?(r.event_date_display||r.event_date||r.published_at):(r.date_display||r.published_at))}${r.change_type==='补录'?' · 补录':''}`}
function contentCard(r){
  const related=readingLinks(r);
  return `<article id="entry-${esc(r.id)}" class="hubContentCard hub-${typeClass(r)}" tabindex="-1"><div class="hubCardMeta"><a href="#source/${encodeURIComponent(r.source_id)}">${esc(r.institute)}</a><span>${displayDate(r)}</span></div><div class="hubTags">${tags(r)}</div><h3>${storyLink(r)}</h3><p class="hubCardSummary">${esc(r.summary)}</p><details class="hubEntryDetails"><summary>展开简介</summary><p class="hubOriginal">原文标题：${esc(r.original_title)}</p><p>${esc(r.summary)}</p>${r.why_it_matters?`<p class="hubWhy"><b>为何值得关注</b>${esc(r.why_it_matters)}</p>`:''}${related?`<div class="hubRelated">${related}</div>`:''}</details><a class="hubOriginalLink" href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener">官方原文</a>${controls(r.id,r.title,r.url)}</article>`;
}
function previewCard(r){return `<button type="button" class="frontierPreview hubPreview" data-more><span>${esc(r.institute)} · ${displayDate(r)}</span><strong>${esc(r.title)}</strong><span class="previewHint">更多内容</span></button>`}
function empty(title,description,action=''){return `<div class="frontierEmpty hubEmpty"><b>${esc(title)}</b><p>${esc(description)}</p>${action}</div>`}
function filteredRecords(panel){
  const state=feeds[panel],today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),day=new Date(today+'T00:00:00Z');
  return recordsFor(panel).filter(r=>{
    const delta=(day-new Date((r.event_date||r.published_at)+'T00:00:00Z'))/86400000;
    return (state.type==='全部'||r.content_type===state.type)&&(state.theme==='全部'||(r.themes||[]).includes(state.theme))&&(state.region==='全部'||labelRegion(r).includes(state.region))&&(state.source==='全部'||r.source_id===state.source)&&(state.period==='all'||(delta>=0&&delta<Number(state.period)))&&matches(r,state.q,sourceOf(r));
  });
}
const memories={};
function setupFilters(panel){
  const isPolicy=panel==='policies',prefix=isPolicy?'policy':panel;
  const state=()=>isPolicy?policy:feeds[panel];
  const memory=memories[panel]=preferences(panel,()=>{
    const {q,shown,...filters}=state();
    if(panel==='finance')filters.directoryType=financeSourceType;
    return filters;
  });
  $('[data-reset="'+panel+'"]').after(memory.button);
  const previous=memory.read();
  for(const key of isPolicy?['region','theme','status']:['region','period','source','type']){
    const el=$('#'+prefix+key[0].toUpperCase()+key.slice(1));
    const prior=previous[key];
    state()[key]=restoreSelect(el,key==='status'&&data.policies.some(p=>p.legal_status===prior)?statusGroup(prior):prior);
  }
  if(!isPolicy&&recordsFor(panel).some(r=>r.themes?.includes(previous.theme)))state().theme=previous.theme;
  if(!isPolicy&&(state().type!=='全部'||state().source!=='全部'))$('#'+panel+'Type').closest('details').open=true;
  if(panel==='finance'&&sources.some(s=>s.group==='金融与行业研究'&&s.type===previous.directoryType))financeSourceType=previous.directoryType;
}
function renderFeed(panel){
  memories[panel]?.update();
  const state=feeds[panel],available=new Set(recordsFor(panel).flatMap(r=>r.themes||[])),visibleThemes=uniq(['全部',...themes.filter(t=>available.has(t)),...available]);
  $('#'+panel+'Themes').innerHTML=visibleThemes.map(t=>`<button type="button" class="theme-${themeTone[t]||'all'} ${state.theme===t?'active':''}" data-feed-theme="${esc(t)}" data-panel="${panel}" aria-pressed="${state.theme===t}">${t==='全部'?'全部主题':esc(t)}</button>`).join('');
  const records=filteredRecords(panel),full=new Set(data.items.map(r=>r.id)),open=records.filter(r=>full.has(r.id)),previews=records.filter(r=>!full.has(r.id));
  $('#'+panel+'Result').textContent=`共 ${records.length} 篇 · ${open.length} 篇完整简介可读${state.period!=='all'?` · 近${state.period}天`:''} · 最新在前`;
  $('#'+panel+'List').innerHTML=open.slice(0,state.shown).map(contentCard).join('')+(open.length>state.shown?`<div class="hubLoadMore"><button class="hubReset" type="button" data-load-more="${panel}">再显示 ${Math.min(6,open.length-state.shown)} 篇免费内容</button></div>`:previews.slice(0,state.shown-open.length+3).map(previewCard).join('')+(previews.length>state.shown-open.length+3?`<div class="hubLoadMore"><button class="hubReset" type="button" data-load-more="${panel}">查看更多历史标题</button></div>`:''))||empty('暂无符合条件的内容','可以切换主题或减少筛选条件。','<button type="button" class="hubTextButton" data-reset="'+panel+'">重置筛选</button>');
}
function policyCard(p){
  const events=data.items.filter(r=>isEvent(r)&&linked(p,r)).sort(newest);
  const next=nextDates([p],todayCN())[0];
  const first=events[0];

  return `<article id="policy-${esc(p.id)}" class="hubPolicyCard" tabindex="-1">
    <div class="newsMeta">${esc(p.regions.join(' / '))} · ${esc(p.instrument_type||'政策资料')} · 核验 ${esc(p.status_as_of)}</div>
    <h3>${ruleLink(p)}</h3><span class="hubPolicyStatus">${esc(p.legal_status)}</span>
    <p><b>涉及对象</b>　${esc(p.scope)}</p>
    ${first?`<div class="policyLead"><b>最近动态 · ${esc(stamp(first))}</b>${storyLink(first)}</div>`:''}
    ${next?`<div class="policyLead"><b>下一节点 · ${esc(next.date)}</b>${esc(next.label)}</div>`:''}
    <div class="cardFoot">${ruleLink(p,events.length?'要求与动态（'+events.length+'）':'查看具体要求')}${official(p.official_url)}</div>${controls(p.id,p.name,p.official_url)}</article>`;
}
function renderPolicies(){
  memories.policies?.update();
  const scoped=p=>(policy.region==='全部'||labelRegion(p).includes(policy.region))&&(policy.theme==='全部'||(p.themes||[]).includes(policy.theme))&&(policy.status==='全部'||statusGroup(p.legal_status)===policy.status);
  const test=r=>matches(r,policy.q,sourceOf(r));
  const events=data.items.filter(isEvent).sort(newest);
  const items=data.policies.filter(p=>scoped(p)&&(test(p)||events.some(r=>linked(p,r)&&test(r))));
  const recent=events.filter(r=>(policy.region==='全部'||labelRegion(r).includes(policy.region))&&(policy.theme==='全部'||r.themes.includes(policy.theme))&&(policy.status==='全部'||items.some(p=>linked(p,r)))&&(test(r)||items.some(p=>linked(p,r)&&test(p))));
  $('#updatesTitle').textContent='政策动态 · '+recent.length+' 条'+(recent.length?'　最新：'+recent[0].title:'');
  $('.hubRecentPolicies').hidden=!recent.length;
  $('.hubRecentPolicies').open=!!policy.q&&!!recent.length;
  $('#policyUpdates').innerHTML=recent.map(row).join('');
  $('#policyResult').textContent=`政策基础清单 · ${items.length} / ${data.policies.length} 项 · 全部免费可读`;
  $('#policyList').innerHTML=items.map(policyCard).join('')||empty('没有匹配的基础政策',recent.length?'可查看上方政策动态。':'请更换关键词或减少筛选条件。','<button class="hubReset" data-reset="policies">重置筛选</button>');
}
function sourceCard(s){return `<article class="financeSourceCard hubSourceCard"><div class="financeSourceMeta"><span>${esc(s.type)}</span><span>${esc(s.region)}</span></div><b>${esc(s.short)}</b>${s.name!==s.short?`<h4>${esc(s.name)}</h4>`:''}${s.kind?`<small class="financeSourceKind">${esc(s.kind)}</small>`:''}<p>${esc(s.focus)}</p><div class="financeEntries">${data.items.some(a=>a.source_id===s.id)?`<a href="#source/${encodeURIComponent(s.id)}">本站阅读</a>`:''}${s.entries.map(e=>`<a href="${esc(safeUrl(e.url))}" target="_blank" rel="noopener" aria-label="${esc(s.short)}：${esc(e.label)}">${esc(e.label)} <span aria-hidden="true">↗</span></a>`).join('')}</div></article>`}
function renderSources(){
  memories.finance?.update();
  $('#watchlistItems').innerHTML=sources.filter(s=>s.group==='智库研究').map(sourceCard).join('');
  $('#policySourcesItems').innerHTML=sources.filter(s=>s.group==='政策原文').map(sourceCard).join('');
  const finance=sources.filter(s=>s.group==='金融与行业研究'),sourceTypes=uniq(finance.map(s=>s.type)),tones=['all','ai','sustainability','finance','climate'];
  $('#financeTypeFilters').innerHTML=['全部',...sourceTypes].map((t,i)=>`<button type="button" class="theme-${tones[i%tones.length]} ${financeSourceType===t?'active':''}" data-finance-type="${esc(t)}" aria-pressed="${financeSourceType===t}">${esc(t)}</button>`).join('');
  const filtered=finance.filter(s=>financeSourceType==='全部'||s.type===financeSourceType),priority=filtered.filter(s=>s.tier!=='reference'),reference=filtered.filter(s=>s.tier==='reference');
  $('#financePriorityCount').textContent=`${priority.length} 家`;$('#financeReferenceCount').textContent=`${reference.length} 家`;
  $('#financePriority').innerHTML=priority.map(sourceCard).join('')||empty('专题参考见下方','准则与方法来源收录于下方参考列表。');
  $('#financeReferenceItems').innerHTML=reference.map(sourceCard).join('');$('#financeReference').hidden=!reference.length;
}
function reset(panel){
  if(panel==='finance'){financeSourceType='全部';renderSources()}
  if(feeds[panel]){feeds[panel]=emptyFeed();for(const [suffix,value]of [['Search',''],['Region','全部'],['Period','all'],['Type','全部'],['Source','全部']])$('#'+panel+suffix).value=value;renderFeed(panel)}
  else{policy={q:'',theme:'全部',region:'全部',status:'全部'};$('#policySearch').value='';for(const id of ['policyTheme','policyRegion','policyStatus'])$('#'+id).value='全部';renderPolicies()}
}
function showMore(trigger){lastDialogTrigger=trigger;$('#moreDialog').showModal()}
function jumpSources(panel){selectTab(panel,{push:true});const id=panel==='research'?'watchlist':panel==='finance'?'financeSources':'policySources';const el=document.getElementById(id);el.scrollIntoView({block:'start',behavior:'smooth'});el.focus({preventScroll:true})}
function wire(){
  wireReading();
  document.addEventListener('click',e=>{
    const t=e.target.closest('[role="tab"]');if(t){if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();selectTab(t.getAttribute('aria-controls'),{push:true});return}
    const more=e.target.closest('[data-load-more]');if(more){feeds[more.dataset.loadMore].shown+=6;renderFeed(more.dataset.loadMore);return}
    const theme=e.target.closest('[data-feed-theme]');if(theme){const panel=theme.dataset.panel;feeds[panel].theme=theme.dataset.feedTheme;feeds[panel].shown=6;renderFeed(panel);$('#'+panel+'Themes').querySelector(`[data-feed-theme="${feeds[panel].theme}"]`)?.focus();return}
    const sourceType=e.target.closest('[data-finance-type]');if(sourceType){financeSourceType=sourceType.dataset.financeType;renderSources();$('#financeTypeFilters').querySelector(`[data-finance-type="${financeSourceType}"]`)?.focus();return}
    const resetButton=e.target.closest('[data-reset]');if(resetButton){reset(resetButton.dataset.reset);return}
    const jump=e.target.closest('[data-source-jump]');if(jump){e.preventDefault();jumpSources(jump.dataset.sourceJump);return}
    if(e.target.closest('[data-policy-sources]')){jumpSources('policies');return}
    if(e.target.closest('[data-more]'))showMore(e.target.closest('[data-more]'));
    if(e.target.closest('#moreDialog .close'))$('#moreDialog').close();
  });
  $('.sectionLinks').addEventListener('keydown',e=>{const t=e.target.closest('[role="tab"]');if(!t||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const i=tabs.indexOf(active),n=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;selectTab(tabs[n],{focus:true,push:true})});
  for(const el of document.querySelectorAll('[data-feed][data-filter]'))el.addEventListener(el.type==='search'?'input':'change',e=>{const {feed,filter}=e.target.dataset;feeds[feed][filter]=e.target.value.trim();feeds[feed].shown=6;renderFeed(feed)});
  for(const [id,key]of [['policySearch','q'],['policyRegion','region'],['policyTheme','theme'],['policyStatus','status']])$('#'+id).addEventListener(id==='policySearch'?'input':'change',e=>{policy[key]=e.target.value.trim();renderPolicies()});
  $('#moreDialog').addEventListener('close',()=>lastDialogTrigger?.isConnected&&lastDialogTrigger.focus());
}
async function start(){
  fromHash();
  try{
    const [a,b]=await Promise.all([fetch('frontier-content.json',{cache:'no-store'}),fetch('frontier-sources.json',{cache:'no-store'})]);if(!a.ok||!b.ok)throw Error('Content unavailable');
    data=await a.json();sources=(await b.json()).sources;sourceMap=new Map(sources.map(s=>[s.id,s]));
    $('#researchCount').textContent=`已发布 ${data.totals.records} 条信息 · ${data.policies.length} 项政策 · ${sources.length} 家来源`;

    for(const panel of ['research','finance']){
      const group=panel==='research'?'智库研究':'金融与行业研究',panelSources=sources.filter(s=>s.group===group),records=recordsFor(panel);
      $('#'+panel+'FeedCount').textContent=`已收录 ${records.length} 篇 · ${Math.min(records.length,data.public_limit)} 篇完整简介免费可读`;
      $('#'+panel+'SourceCount').textContent=`${panelSources.length} 家`;
      options('#'+panel+'Region',records.flatMap(labelRegion),'全部地区');options('#'+panel+'Type',types,'全部类型');
      $('#'+panel+'Source').innerHTML='<option value="全部">全部来源</option>'+sources.filter(s=>records.some(r=>r.source_id===s.id)).map(s=>`<option value="${esc(s.id)}">${esc(s.short)}</option>`).join('');
      setupFilters(panel);renderFeed(panel);
    }
    const allPolicies=[...data.policies,...data.items.filter(isEvent)];
    options('#policyRegion',allPolicies.flatMap(labelRegion),'全部地区');options('#policyTheme',allPolicies.flatMap(r=>r.themes),'全部主题');options('#policyStatus',data.policies.map(p=>statusGroup(p.legal_status)),'全部状态');
    setupFilters('policies');renderPolicies();renderSources();wire();fromHash();
  }catch(error){$('#researchCount').textContent='暂时无法载入内容，请稍后刷新。';for(const id of ['researchList','financeList','policyList','policyUpdates'])$('#'+id).innerHTML=empty('内容载入失败','请稍后刷新页面。');}
}
window.addEventListener('hashchange',()=>{briefState.depth=history.state?.depth||0;fromHash()});start();
