import './navigation.js';
import {esc} from './reading.js';
const $=s=>document.querySelector(s);
function get(k,fallback){
  try{return JSON.parse(localStorage.getItem('atlas:'+k))??fallback}catch{return fallback}
}
function put(k,v){
  try{localStorage.setItem('atlas:'+k,JSON.stringify(v));return true}catch{return false}
}
const collections={saved:get('saved',{}),likes:get('likes',{})};
export const track=()=>{};
export const rate=(day,action)=>put('rate-'+day,action);
export const voteFor=day=>get('rate-'+day,'');
const mail=$('footer a[href^="mailto:"]').getAttribute('href');
const labels={saved:['收藏','已收藏'],likes:['有用','已标有用']};
function markButton(key,id){
  const on=Object.hasOwn(collections[key],id);
  return `<button type="button" data-do="${key}" data-list="${key}" aria-pressed="${on}">${labels[key][+on]}</button>`;
}
export function controls(id,title,href,showLabel=false){
  return `<div class="signals" data-ref="${esc(id)}" data-name="${esc(title)}" data-link="${esc(href)}">
    ${markButton('likes',id)}${markButton('saved',id)}
    <a href="${esc(mail)}?subject=${encodeURIComponent('经纬建议 · '+title)}" title="通过邮件提建议" aria-label="通过邮件提建议">${showLabel?'提建议':'···'}</a><span role="status"></span></div>`;
}
$('#lightSlot').innerHTML='<button type="button" id="ideaLight" aria-label="我的收藏与建议" aria-haspopup="dialog"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5z"/></svg><span>我的收藏</span></button>';
document.body.insertAdjacentHTML('beforeend','<dialog id="ideas" aria-labelledby="ideaTitle"><button class="ideaClose" aria-label="关闭">×</button><h2 id="ideaTitle">我的阅读</h2><div id="ideaInner"></div></dialog>');
const dialog=$('#ideas');
$('.ideaClose').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}};
function openList(key='saved'){
  const entries=Object.entries(collections[key]).reverse();
  const root=$('#ideaInner');
  root.innerHTML=`<div class="ideaTabs">${['saved','likes'].map(k=>`<button data-tab="${k}" aria-pressed="${key===k}">${k==='likes'?'标为有用':'我的收藏'} · ${Object.keys(collections[k]).length}</button>`).join('')}</div>
    <p>仅保存在当前浏览器，点击标题可阅读原文。</p>
    ${entries.map(([id,item])=>`<div class="favorite">${/^https?:\/\//i.test(item?.url)?`<a href="${esc(item.url)}" target="_blank" rel="noopener">${esc(item.title)}</a>`:'本机标记'}<button data-remove="${esc(id)}">移除</button></div>`).join('')||'<p>在文章下方点击「'+labels[key][0]+'」，就能在这里找到它。</p>'}
    <p><a href="${esc(mail)}?subject=Atlas">通过邮件提建议 ↗</a></p><span role="status"></span>`;
  root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>openList(b.dataset.tab));
  root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
    if(change(key,b.dataset.remove,null))openList(key);
    else root.querySelector('[role=status]').textContent='本机无法保存';
  });
  if(!dialog.open)dialog.showModal();
}
$('#ideaLight').onclick=()=>openList();
document.addEventListener('click',e=>{
  if(e.target.closest('[data-suggest]')){location.href=mail+'?subject=Atlas';return}
  const button=e.target.closest('.signals [data-list]');
  if(!button)return;
  const group=button.closest('.signals');
  const {ref:id,name:title,link:url}=group.dataset;
  const ok=change(button.dataset.list,id,button.getAttribute('aria-pressed')==='true'?null:{id,title,url});
  group.querySelector('[role=status]').textContent=ok?'':'本机无法保存';
});
function change(key,id,item){
  const next={...collections[key]};
  if(item)next[id]=item;else delete next[id];
  if(!put(key,next))return false;
  collections[key]=next;
  document.querySelectorAll('.signals').forEach(group=>{
    if(group.dataset.ref===id)group.querySelector('[data-list='+key+']').outerHTML=markButton(key,id);
  });
  return true;
}
