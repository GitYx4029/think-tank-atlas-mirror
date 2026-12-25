// A panel remembers only its own filters, on this browser, after explicit opt-in.
export function preferences(panel,values){
  const key='atlas:filters:'+panel;
  let saved=null;
  try{saved=JSON.parse(localStorage.getItem(key))}catch{}
  const button=document.createElement('button');
  button.type='button';
  button.className='rememberFilters';
  const label=()=>{
    button.textContent=saved?'✓ 已记住筛选':'记住筛选';
    button.setAttribute('aria-pressed',String(!!saved));
    button.title=saved?'仅保存在此浏览器。点击取消记忆':'在此浏览器自动保留本栏筛选';
  };
  function sync(){
    try{
      if(saved){
        saved=values();
        localStorage.setItem(key,JSON.stringify(saved));
      }else localStorage.removeItem(key);
      label();
    }catch{
      saved=null;label();button.textContent='当前浏览器无法保存';
    }
  }
  button.onclick=()=>{saved=saved?null:{};sync()};
  label();
  return {button,read:()=>saved||{},update:()=>{if(saved)sync()}};
}
export function restoreSelect(el,v){
  if([...el.options].some(o=>o.value===v))el.value=v;
  return el.value;
}
