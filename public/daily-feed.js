// Public 04 content only. Netlify rewrites this same-origin path to the
// public mirror's main branch. No GitHub credentials or reader data needed.
const archive='/data/daily/', live='/atlas-daily/', key='atlas:latest-public-daily:v1';
function date(s){
  return typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&
    new Date(s).toISOString().startsWith(s);
}
function safeLink(s){
  try{
    const u=new URL(s);
    return typeof s==='string'&&u.protocol==='https:'&&!u.username&&!u.password;
  }catch{return false}
}
function validIndex(index){
  return Array.isArray(index)&&index.length>0&&index.every((r,i)=>date(r?.day)&&
    Number.isInteger(r.count)&&r.count>=0&&r.count<=20&&(!i||index[i-1].day>r.day));
}
function matches(issue,row){
  if(!row||row.day!==issue?.day||!Array.isArray(issue.items)||row.count!==issue.items.length)return false;
  const keys=new Set();
  for(const r of issue.items){
    if(!r||typeof r.key!=='string'||!/^[a-z0-9-]{1,90}$/.test(r.key)||keys.has(r.key)||
       !date(r.published)||r.published>issue.day||!safeLink(r.url)||(r.extra!==undefined&&!safeLink(r.extra))||
       !['title','category','status','source','summary','impact','original'].every(f=>typeof r[f]==='string'&&r[f].trim())||
       (r.kind==='watch'&&!date(r.due)))return false;
    keys.add(r.key);
  }
  return true;
}
async function get(path){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),4200);
  try{
    const res=await fetch(path,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal});
    if(!res.ok)throw Error('日报读取失败');
    return await res.json();
  }finally{clearTimeout(timer)}
}
function restored(){
  try{
    const s=JSON.parse(localStorage.getItem(key));
    if(validIndex(s?.index)&&matches(s.issue,s.index[0]))return s;
  }catch{}
}
function result(index,issue,offline){
  return {days:index.map(r=>r.day),editions:[issue],offline};
}
// Ignore a temporarily stale edge response if it loses a known day or item.
function covers(index,known){
  const counts=new Map(index.map(r=>[r.day,r.count]));
  return known.every(r=>(counts.get(r.day)??-1)>=r.count);
}
export function createDailyReader(){
  let bundled,known=[];
  const recent=new Map();
  return async function readDaily(target=''){
    if(target&&!date(target))throw Error('无效日期');
    const saved=restored();
    if(saved&&covers(saved.index,known)){
      known=saved.index;
      if(!recent.has(saved.issue.day)||recent.get(saved.issue.day).items.length<saved.issue.items.length)
        recent.set(saved.issue.day,saved.issue);
    }
    // A moving cache key limits stale index/body pairs. A new count changes
    // the URL immediately on same-day additions, even within this window.
    const stamp=Math.floor(Date.now()/300000);
    const [remote,local]=await Promise.all([
      get(live+'index.json?v='+stamp).catch(()=>null),
      bundled||get(archive+'index.json').catch(()=>null)
    ]);
    if(validIndex(local)){
      bundled=local;
      if(covers(local,known))known=local;
    }
    if(validIndex(remote)&&covers(remote,known)){
      const row=target?remote.find(r=>r.day===target):remote[0];
      if(row){
        const issue=await get(live+row.day+'.json?v='+stamp+'-'+row.count).catch(()=>null);
        if(matches(issue,row)){
          known=remote;
          recent.set(issue.day,issue);
          // Persist only the latest public issue, never a reader's visit history.
          if(issue.day===remote[0].day){
            try{localStorage.setItem(key,JSON.stringify({index:remote,issue}))}catch{}
          }
          return result(remote,issue,false);
        }
      }
    }
    // Never relabel an unrelated day as the requested issue. Prefer a good
    // recent copy over an older snapshot, including updates to the same day.
    const day=target||known[0]?.day;
    const row=known.find(r=>r.day===day),cached=recent.get(day);
    if(matches(cached,row))return result(known,cached,true);
    const entry=bundled?.find(r=>r.day===day)||(!target&&bundled?.[0]);
    if(entry){
      const issue=await get(archive+entry.day+'.json');
      if(matches(issue,entry))return result(known,issue,true);
    }
    throw Error('暂无可核对的本期存档');
  };
}
