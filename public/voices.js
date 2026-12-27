import './navigation.js';
import {bulb,intentField} from './reader-choice.js';
import {send,count,snapshot} from './response.js';
import {esc} from './reading.js';
const $=s=>document.querySelector(s);
function get(k,fallback){
  try{return JSON.parse(localStorage.getItem('atlas:'+k))??fallback}catch{return fallback}
}
function put(k,v){
  try{localStorage.setItem('atlas:'+k,JSON.stringify(v));return true}catch{return false}
}
const collections={saved:get('saved',{}),likes:get('likes',{})};
export const track=action=>{if(action==='share')count(action)};
export async function rate(day,action){
  if(voteFor(day)===action)return true;
  const ok=await send({edition:day,rating:action,previous:voteFor(day)});
  if(ok)put('vote-v2-'+day,action);
  return ok;
}
export const voteFor=day=>get('vote-v2-'+day,'');
const mail=$('footer a[href^="mailto:"]').getAttribute('href');
const labels={saved:['收藏','已收藏'],likes:['有用','已标有用']};
function markButton(key,id){
  const on=Object.hasOwn(collections[key],id);
  return `<button type="button" data-do="${key}" data-list="${key}" aria-pressed="${on}">${labels[key][+on]}</button>`;
}
export function controls(id,title,href,showLabel=false){
  return `<div class="signals" data-ref="${esc(id)}" data-name="${esc(title)}" data-link="${esc(href)}">
    ${markButton('likes',id)}${markButton('saved',id)}
    <button type="button" data-suggest aria-label="反馈这条内容">${showLabel?'提建议':'反馈'}</button><span role="status"></span></div>`;
}
$('#lightSlot').innerHTML=bulb;
document.body.insertAdjacentHTML('beforeend','<dialog id="ideas" aria-labelledby="ideaTitle"><button class="ideaClose" aria-label="关闭">×</button><h2 id="ideaTitle">我的阅读</h2><div id="ideaInner"></div></dialog>');
const dialog=$('#ideas');
$('.ideaClose').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}};
function openList(key='ideas',ref=null){
  const entries=Object.entries(collections[key]||{}).reverse();
  const root=$('#ideaInner');
  $('#ideaTitle').textContent=ref?'反馈这条内容':'我的阅读与建议';
  const tabs=ref?'':`<div class="ideaTabs">${['ideas','saved','likes'].map(k=>`<button data-tab="${k}" aria-pressed="${key===k}">${k==='ideas'?'提建议':(k==='likes'?'有用':'收藏')+' · '+Object.keys(collections[k]).length}</button>`).join('')}</div>`;
  const opts=ref?['希望多看','与工作无关','内容重复','信息有误','链接失效','其他想法']:['政策变化提醒','行业专项情报','自定义关注议题','邮件简报','海外研究中文精读','导出周报','其他想法'];
  const stats=snapshot();
  root.innerHTML=tabs+(key==='ideas'?`<form id="ideasForm">
    <input type="text" name="website" tabindex="-1" hidden autocomplete="off">
    <p>${ref?esc(ref.dataset.name):'哪项服务最能帮你省时间？'}</p>
    <div class="ideaChoices">${opts.map(v=>`<label><input type="radio" name="topic" required value="${v}"><span>${v}</span></label>`).join('')}</div>
    <textarea name="note" maxlength="300" placeholder="补充几句（选填）" aria-label="补充想法"></textarea>
    ${ref?'':intentField}
    <label class="tryIt"><input type="checkbox" name="invite"> 愿意通过邮件收到试用邀请（选填）</label>
    <input type="email" name="email" aria-label="试用邀请邮箱" placeholder="邮箱仅用于试用邀请" maxlength="150" autocomplete="email" hidden disabled>
    ${stats?`<label class="tryIt"><input type="checkbox" name="include"> 附上本机简报使用概况（选填）<br><small>${esc(stats)}</small></label>`:''}
    <p class="formHint">提交内容和入口类型由 Netlify 表单接收，仅供经纬团队改进服务。不会自动订阅或扣费。</p>
    <div class="ideaSubmit"><button>提交建议</button><a href="${esc(mail)}?subject=Atlas">改用邮件</a><span role="status"></span></div>
    </form>`:`
    <p>仅保存在当前浏览器，点击标题可阅读原文。</p>
    ${entries.map(([id,item])=>`<div class="favorite">${/^https?:\/\//i.test(item?.url)?`<a href="${esc(item.url)}" target="_blank" rel="noopener">${esc(item.title)}</a>`:'本机标记'}<button data-remove="${esc(id)}">移除</button></div>`).join('')||'<p>在文章下方点击「'+labels[key][0]+'」，就能在这里找到它。</p>'}
    <p><a href="${esc(mail)}?subject=Atlas">通过邮件提建议 ↗</a></p><span role="status"></span>`);
  root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>openList(b.dataset.tab));
  root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
    if(change(key,b.dataset.remove,null))openList(key);
    else root.querySelector('[role=status]').textContent='本机无法保存';
  });
  const form=root.querySelector('form');
  if(form){
    const {email,invite,note,include,topic,website,interest}=form.elements;
    invite.onchange=()=>{email.disabled=email.hidden=!invite.checked;email.required=invite.checked;if(invite.checked)email.focus()};
    form.onchange=()=>{note.required=topic.value==='其他想法';note.placeholder=note.required?'请写下你的想法':'补充几句（选填）'};
    form.onsubmit=async e=>{
      e.preventDefault();
      const btn=form.querySelector('button'),status=form.querySelector('[role=status]');
      if(!topic.value||note.required&&!note.value.trim()){status.textContent='请选择一项并补充想法';return}
      btn.disabled=true;status.textContent='提交中…';
      const ok=await send({topic:topic.value,item:ref?.dataset.ref||'',note:note.value.trim(),interest:interest?.value||'',email:invite.checked?email.value.trim():'',usage:include?.checked?stats:'',website:website.value});
      if(ok){form.innerHTML='<p role="status">已提交，谢谢你的建议！</p><div class="ideaSubmit"><button type="button">继续阅读</button></div>';form.querySelector('button').onclick=()=>dialog.close()}
      else{btn.disabled=false;status.textContent='未提交，请重试或改用邮件。'}
    };
  }
  dialog.scrollTop=0;
  if(!dialog.open)dialog.showModal();
}
$('#ideaLight').onclick=()=>openList();
document.addEventListener('click',e=>{
  if(e.target.closest('[data-suggest]')){openList('ideas',e.target.closest('.signals'));return}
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
  if(item&&/^\d{4}-\d\d-\d\d:/.test(id))count(key);
  document.querySelectorAll('.signals').forEach(group=>{
    if(group.dataset.ref===id)group.querySelector('[data-list='+key+']').outerHTML=markButton(key,id);
  });
  return true;
}
