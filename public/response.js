import {todayCN} from './reading.js';
const day=()=>document.querySelector('#daily:not([hidden])')?.dataset.day||'';
const source=new URLSearchParams(location.search).get('src');
const via=['share','xhs'].includes(source)?source:'';
function week(){
  const now=Date.parse(todayCN());
  let data={};
  try{data=JSON.parse(localStorage.getItem('atlas:week')||'{}')}catch{}
  return Object.fromEntries(Object.entries(data||{}).filter(([d])=>now>=Date.parse(d)&&now-Date.parse(d)<7*86400000));
}
export function count(action){
  if(!day()||navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true)return;
  const data=week(),today=todayCN();
  const row=data[today]??={};
  row[action]=(Number(row[action])||0)+1;
  try{localStorage.setItem('atlas:week',JSON.stringify(data))}catch{}
}
document.addEventListener('atlas-edition',()=>count('read'));
document.addEventListener('click',e=>{
  if(e.target.closest('#daily details:not([open]) summary'))count('expand');
  if(e.target.closest('#daily article a[target=_blank]'))count('original');
});
export function snapshot(){
  const rows=Object.values(week());
  const sum=k=>rows.reduce((s,r)=>s+(Number(r[k])||0),0);
  return rows.length?'近 7 天读了 '+rows.length+' 天，展开 '+sum('expand')+' 次、查看原文 '+sum('original')+' 次、收藏 '+sum('saved')+' 次、标有用 '+sum('likes')+' 次、分享操作 '+sum('share')+' 次':'';
}
// Only a deliberate vote or submitted suggestion makes a request.
export async function send(fields){
  const form=new URLSearchParams({'form-name':'atlas-reader',website:'',section:document.querySelector('.sectionLinks [aria-selected=true]')?.getAttribute('aria-controls')||'home',edition:day(),via,...fields});
  try{
    const res=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:form.toString(),signal:AbortSignal.timeout(12000)});
    return res.ok;
  }catch{return false}
}
