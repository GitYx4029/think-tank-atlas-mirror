import {preferences,restoreSelect} from './preferences.js';
import {directorySource,storyLink,ruleLink,isEvent,matches,stamp,topicsNav} from './reading.js';
import {data,topics as baseTopics,functionRoles as baseRoles,institutionTypes} from './data.js';

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key='think-tank-edits-v2';
let st={q:'',readable:false,region:'全部',topics:new Set,roles:new Set,country:'',type:'',compare:[]},shown=[];
const original=new Map(data.map(d=>[d.id,{topics:[...d.topics],stance:d.stance,stanceNote:d.stanceNote}]));
let edits={};try{edits=JSON.parse(localStorage.getItem(key)||'{}')}catch{}

function applyEdit(id,edit){
  let d=data[id];if(!d||!edit)return;
  d.topics=edit.topics?.length?edit.topics:[...original.get(id).topics];
  d.stance=edit.stance?.trim()||original.get(id).stance;
  d.stanceNote=edit.stanceNote?.trim()||original.get(id).stanceNote;
}
Object.entries(edits).forEach(([id,edit])=>applyEdit(+id,edit));

const allTopics=()=>[...new Set([...baseTopics,...data.flatMap(d=>d.topics)])];
const allRoles=()=>[...new Set([...baseRoles,...data.flatMap(d=>d.roles)])];
const tags=items=>items.map(t=>`<i class="tag">${esc(t)}</i>`).join('');
const englishName=d=>`${esc(d.full)}${d.full===d.short?'':` <span class="abbr">(${esc(d.short)})</span>`}`;
const searchable=d=>[d.name,d.full,d.short,d.type,d.country,d.city,d.region,d.summary,d.stance,d.stanceNote,d.funding,...d.topics,...d.roles].join(' ').toLowerCase();

let feed=null,sources=[];
const sourceFor=d=>directorySource(d,sources);
function articlesFor(d){
  const src=sourceFor(d);
  return src?feed.items.filter(r=>r.source_id===src.id):[];
}
const hasArticles=d=>articlesFor(d).length>0;
function bridge(d,expanded=false){
  const source=sourceFor(d);
  const articles=articlesFor(d);
  if(st.q)articles.sort((a,b)=>Number(matches(b,st.q,source))-Number(matches(a,st.q,source)));
  const links=articles.slice(0,expanded?3:1).map(r=>`<div><time>${esc(stamp(r))}</time> ${storyLink(r)}</div>`).join('');
  const primary=source?.entries?.[0];
  const link=primary?.url||d.website;
  return `<div class="orgBridge">${links}${articles.length?`<a href="/frontier.html#source/${encodeURIComponent(source.id)}">本站收录 · ${articles.length} 篇可读</a>`:''}
    <a href="${esc(link)}" target="_blank" rel="noopener">${primary?'研究专栏':'机构官网'}</a></div>`;
}
function desk(){
  if(!feed)return;
  const q=st.q.trim(),byId=id=>sources.find(x=>x.id===id);
  $('#readingDesk').hidden=!q;
  if(!q)return;
  const records=feed.items.filter(r=>matches(r,q,byId(r.source_id)));
  const policies=q?feed.policies.filter(r=>matches(r,q,byId(r.source_id))):[];
  const first=[records.find(isEvent),records.find(r=>byId(r.source_id)?.group==='智库研究'),records.find(r=>byId(r.source_id)?.group==='金融与行业研究')].filter(Boolean);
  const rows=q?[...policies.slice(0,1),...records,...policies.slice(1)].slice(0,3):first;
  $('#deskTitle').textContent=q?'相关内容 · '+(records.length+policies.length)+' 条':'可持续前沿';
  $('#deskMore').hidden=!rows.length;
  $('#deskMore').href=q?'/frontier.html#search/'+encodeURIComponent(q):'/frontier.html';
  $('#deskMore').textContent=q?'查看全部匹配':'打开前沿速览';
  $('#deskNews').innerHTML=rows.map(r=>{
    const source=byId(r.source_id);
    const label=r.name?'政策清单':isEvent(r)?'政策动态':source?.group==='智库研究'?'智库研究':esc(r.content_type);
    return `<article><div><b>${label}</b> ${esc(source?.short||r.institute||r.issuer)} <time>${esc(r.name?'核验 '+r.status_as_of:stamp(r))}</time></div>${r.name?ruleLink(r):storyLink(r)}</article>`
  }).join('')||'<p>暂无匹配的公开文章或政策，可在下方查找机构。</p>';
}
async function loadDesk(){
  $('#deskTopics').innerHTML='<span>按议题读</span>'+topicsNav();
  try{
    const [a,b]=await Promise.all(['/frontier-content.json','/frontier-sources.json'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error();return r.json()})));
    feed=a;sources=b.sources;render();
  }catch{$('#deskNews').textContent='动态暂时无法载入，仍可使用机构目录。'}
}
function filter(){
  let words=st.q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return data.filter(d=>(words.every(w=>searchable(d).includes(w))||articlesFor(d).some(r=>matches(r,st.q,sourceFor(d))))&&
    (st.region==='全部'||d.region===st.region)&&(!st.country||d.country===st.country)&&
    (!st.type||d.type===st.type)&&(!st.topics.size||d.topics.some(t=>st.topics.has(t)))&&
    (!st.roles.size||d.roles.some(r=>st.roles.has(r))));
}

function renderChecks(target,items,selected,field){
  let allowed=new Set(items);selected.forEach(v=>{if(!allowed.has(v))selected.delete(v)});
  $(target).innerHTML=items.map(v=>`<label><input type="checkbox" value="${esc(v)}" ${selected.has(v)?'checked':''}>${esc(v)}<span>${data.filter(d=>d[field].includes(v)).length}</span></label>`).join('');
}

function render(){
  directoryPrefs.update();
  desk();
  const results=filter(),readable=results.filter(hasArticles);
  shown=st.readable?readable:[...readable,...results.filter(d=>!hasArticles(d))];
  $('#readable').hidden=!feed;
  $('#readable').textContent='有本站文章 · '+readable.length;
  $('#readable').setAttribute('aria-pressed',String(st.readable));
  $('#resultCount').textContent=shown.length+' 家';
  $('#title').textContent=st.region==='全部'?'全部机构':st.region+'机构';
  $('#regions').innerHTML=['全部','美国','英国','欧洲大陆'].map(x=>`<button class="${st.region===x?'active':''}" data-region="${x}">${x}<small> ${data.filter(d=>x==='全部'||d.region===x).length}</small></button>`).join('');
  renderChecks('#topics',allTopics(),st.topics,'topics');
  renderChecks('#roles',allRoles(),st.roles,'roles');
  $('#chips').innerHTML=[st.q&&['q','“'+st.q+'”'],st.region!=='全部'&&['region',st.region],...Array.from(st.topics,t=>['topic',t]),...Array.from(st.roles,r=>['role',r])].filter(Boolean).map(x=>`<button class="chip" data-clear="${x[0]}" data-val="${esc(x[1])}">${esc(x[1])} ×</button>`).join('');
  $('#list').innerHTML=shown.length?shown.map(d=>`<article class="card"><small>${d.country} · ${d.type}</small><button data-profile="${d.id}"><h3>${esc(d.name)}</h3><h4>${englishName(d)}</h4></button><p class="stance">${esc(d.stance)}</p><div class="tags">${tags(d.topics.slice(0,3))}</div>${hasArticles(d)?'':'<p class="orgFocus">'+esc(d.summary)+'</p>'}${bridge(d)}<div class="actions"><label><input data-compare="${d.id}" type="checkbox" ${st.compare.includes(d.id)?'checked':''}>加入比较</label><span><button data-profile="${d.id}">档案 ↗</button></span></div></article>`).join(''):'<div class="empty">没有匹配结果，请减少筛选条件。</div>';
  $('#count').textContent=st.compare.length;
}

function profile(id){
  let d=data[id];
  $('#profileBody').innerHTML=`<button class="close">×</button><div class="profileTop"><small>${d.region} / ${d.country} / ${d.city}</small><h2>${esc(d.name)}</h2><h3>${englishName(d)}</h3></div><div class="profileBody"><div class="profileActions"><button data-edit="${d.id}">编辑资料</button></div><p>${d.summary}</p>${bridge(d,true)}<h4>机构类型</h4><p>${d.type}</p><h4>重点研究领域</h4><div class="tags">${tags(d.topics)}</div><h4>功能角色 <small>编辑性归类</small></h4><div class="tags">${tags(d.roles)}</div><h4>立场与研究风格 <small>编辑性归类</small></h4><p><b>${esc(d.stance)}</b><br>${esc(d.stanceNote)}</p><div class="sources"><a href="${d.stanceSource}" target="_blank" rel="noopener">查看机构定位依据 ↗</a></div>${d.funding?`<h4>主要出资来源／资金结构</h4><p>${esc(d.funding)}</p><div class="sources"><a href="${d.fundingSource}" target="_blank" rel="noopener">查看官方资金披露 ↗</a></div>`:''}<h4>官网核验来源</h4><div class="sources"><a href="${d.source}" target="_blank" rel="noopener">机构介绍与研究领域 ↗</a><a href="${d.website}" target="_blank" rel="noopener">官方网站 ↗</a></div></div>`;
  $('#profile').showModal();$('#profile').scrollTop=0;
}

function editProfile(id){
  let d=data[id],custom=!!edits[id];
  $('#profileBody').innerHTML=`<button class="close">×</button><div class="profileTop"><small>本设备的自定义资料</small><h2>编辑 ${esc(d.name)}</h2><h3>${englishName(d)}</h3><p>保存后会立即用于搜索、筛选、比较和 CSV 导出。</p></div><form id="editForm" data-id="${id}" class="editor"><label>研究领域（用逗号、顿号或换行分隔）<textarea id="editTopics" required>${esc(d.topics.join('、'))}</textarea></label><label>立场／研究风格<input id="editStance" value="${esc(d.stance)}"></label><label>归类说明<textarea id="editStanceNote">${esc(d.stanceNote)}</textarea></label><p class="editNote">“立场”是便于比较的编辑性标签，不代表机构自我认定或党派隶属。</p><div class="formActions"><button type="button" data-profile="${id}">取消</button>${custom?`<button type="button" data-reset-edit="${id}">恢复默认</button>`:''}<button class="save" type="submit">保存修改</button></div></form>`;
  $('#profile').showModal();$('#profile').scrollTop=0;
}

function saveEdit(id){
  let topics=[...new Set($('#editTopics').value.split(/[，,、；;\n]/).map(x=>x.trim()).filter(Boolean))];
  if(!topics.length)return alert('请至少保留一个研究领域');
  let edit={topics,stance:$('#editStance').value.trim(),stanceNote:$('#editStanceNote').value.trim()};
  edits[id]=edit;localStorage.setItem(key,JSON.stringify(edits));applyEdit(id,edit);
  st.topics=new Set([...st.topics].filter(t=>allTopics().includes(t)));render();profile(id);
}

function resetEdit(id){
  delete edits[id];localStorage.setItem(key,JSON.stringify(edits));
  let d=data[id],o=original.get(id);d.topics=[...o.topics];d.stance=o.stance;d.stanceNote=o.stanceNote;render();profile(id);
}

function compare(){
  let ds=st.compare.map(i=>data[i]);
  $('#compareBody').innerHTML=ds.length<2?'<div class="empty">请先从列表勾选至少 2 家机构。</div>':`<div class="compareTools"><span>比较中的机构可编辑或移除</span><button data-clear-compare>清空比较</button></div><div class="scroll"><table class="compareTable"><tr><th>维度</th>${ds.map(d=>`<th>${esc(d.name)}<br><small>${englishName(d)}</small><span class="colActions"><button data-edit="${d.id}">编辑</button><button data-remove-compare="${d.id}">移除</button></span></th>`).join('')}</tr>${[['所在地',d=>d.country+' · '+d.city],['机构类型',d=>d.type],['研究领域',d=>tags(d.topics)],['功能角色',d=>tags(d.roles)],['立场／风格',d=>`<b>${esc(d.stance)}</b><br>${esc(d.stanceNote)}<br><a href="${d.stanceSource}" target="_blank" rel="noopener">定位依据 ↗</a>`],['研究重点',d=>d.summary],['资金来源',d=>d.funding?`${esc(d.funding)}<br><a href="${d.fundingSource}" target="_blank" rel="noopener">官方披露 ↗</a>`:'未补充'],['机构来源',d=>`<a href="${d.source}" target="_blank" rel="noopener">官网依据 ↗</a>`]].map(row=>`<tr><th>${row[0]}</th>${ds.map(d=>`<td>${row[1](d)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  $('#compare').showModal();
}

$('#country').innerHTML+=[...new Set(data.map(d=>d.country))].map(x=>`<option>${x}</option>`).join('');
$('#type').innerHTML+=institutionTypes.map(x=>`<option>${x}</option>`).join('');

document.addEventListener('click',e=>{
  let x=e.target.closest('[data-region]');if(x){st.region=x.dataset.region;render();return}
  x=e.target.closest('[data-profile]');if(x){profile(+x.dataset.profile);return}
  x=e.target.closest('[data-edit]');if(x){$('#compare').open&&$('#compare').close();editProfile(+x.dataset.edit);return}
  x=e.target.closest('[data-remove-compare]');if(x){st.compare=st.compare.filter(i=>i!==+x.dataset.removeCompare);render();compare();return}
  x=e.target.closest('[data-clear-compare]');if(x){st.compare=[];render();compare();return}
  x=e.target.closest('[data-reset-edit]');if(x){resetEdit(+x.dataset.resetEdit);return}
  x=e.target.closest('[data-clear]');if(x){if(x.dataset.clear==='topic')st.topics.delete(x.dataset.val);else if(x.dataset.clear==='role')st.roles.delete(x.dataset.val);else if(x.dataset.clear==='region')st.region='全部';else{st[x.dataset.clear]='';if(x.dataset.clear==='q')$('#search').value=''}render();return}

  if(e.target.matches('.close'))e.target.closest('dialog').close();
});

document.addEventListener('submit',e=>{if(e.target.id==='editForm'){e.preventDefault();saveEdit(+e.target.dataset.id)}});
document.addEventListener('change',e=>{
  if(e.target.closest('#topics')){e.target.checked?st.topics.add(e.target.value):st.topics.delete(e.target.value);render();return}
  if(e.target.closest('#roles')){e.target.checked?st.roles.add(e.target.value):st.roles.delete(e.target.value);render();return}
  if(e.target.id==='country'){st.country=e.target.value;render();return}
  if(e.target.id==='type'){st.type=e.target.value;render();return}
  if(e.target.dataset.compare!==undefined){let id=+e.target.dataset.compare;if(e.target.checked&&st.compare.length>=4){e.target.checked=false;return alert('最多比较 4 家机构')}st.compare=e.target.checked?[...st.compare,id]:st.compare.filter(x=>x!==id);render()}
});

$('#search').oninput=e=>{st.q=e.target.value;render()};
$('#readable').onclick=()=>{st.readable=!st.readable;render()};
$('#reset').onclick=()=>{st={q:'',readable:false,region:'全部',topics:new Set,roles:new Set,country:'',type:'',compare:st.compare};$('#search').value='';$('#country').value=$('#type').value='';render()};
$('#openCompare').onclick=compare;
$('#about').onclick=()=>$('#method').showModal();

$('#filterToggle').onclick=()=>{let work=$('.work'),open=work.classList.toggle('filters-open');$('#filterToggle').setAttribute('aria-expanded',String(open));$('#filterToggle').classList.toggle('open',open)};
$('#csv').onclick=()=>{
  let h=['中文名','原文名','简称','国家','城市','机构类型','研究领域','功能角色','立场／研究风格','立场说明','立场依据','主要出资来源或资金结构','资金披露出处','官网','机构来源'];
  let rows=shown.map(d=>[d.name,d.full,d.short,d.country,d.city,d.type,d.topics.join('；'),d.roles.join('；'),d.stance,d.stanceNote,d.stanceSource,d.funding,d.fundingSource,d.website,d.source]);
  let q=v=>'"'+String(v).replaceAll('"','""')+'"',a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+[h,...rows].map(row=>row.map(q).join(',')).join('\r\n')]));a.download='think-tank-atlas.csv';a.click();
};
const directoryPrefs=preferences('directory',()=>({
  region:st.region,topics:[...st.topics],roles:[...st.roles],
  country:st.country,type:st.type,readable:st.readable
}));
$('#filters .head').after(directoryPrefs.button);
const stored=directoryPrefs.read();
if(data.some(d=>d.region===stored.region))st.region=stored.region;
st.topics=new Set(allTopics().filter(t=>Array.isArray(stored.topics)&&stored.topics.includes(t)));
st.roles=new Set(allRoles().filter(r=>Array.isArray(stored.roles)&&stored.roles.includes(r)));
st.country=restoreSelect($('#country'),stored.country);
st.type=restoreSelect($('#type'),stored.type);
st.readable=stored.readable===true;
render();

loadDesk().then(()=>{
  const id=location.hash.match(/^#org\/(\d+)$/)?.[1];
  if(id!==undefined&&data[+id])profile(+id);
});
