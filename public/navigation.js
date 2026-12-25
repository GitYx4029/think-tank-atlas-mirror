const header=document.querySelector('#siteHeader');
const front=!!document.querySelector('#daily');
const directory=document.body.classList.contains('atlasHome');
const sections=[['brief','前沿速览'],['research','智库研究'],['finance','可持续金融'],['policies','政策追踪'],['daily','每日推送']];
const paper='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M5 21h14a2 2 0 0 0 2-2V4H7v15a2 2 0 0 1-4 0V9h4M11 8h6M11 12h6M11 16h3"/></svg>';
const links=sections.map(([id,label])=>{
  const attrs=front?'role="tab" aria-selected="false" tabindex="-1" aria-controls="'+id+'" id="'+id+'Tab"':'';
  return '<a href="'+(front?'':'/frontier.html')+'#'+id+'" '+attrs+'>'+(id==='daily'?paper:'')+label+'</a>';
}).join('');
header.innerHTML=`<a class="atlasBrand" href="/" aria-label="经纬 Atlas 首页">
<svg width="37" height="37" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.55" aria-hidden="true">
<g transform="rotate(-22 20 20)"><circle cx="20" cy="20" r="17"/><ellipse cx="20" cy="20" rx="8.2" ry="17"/><path d="M3 20h34M6 10.5Q20 18 34 10.5M6 29.5Q20 22 34 29.5"/></g><circle cx="33" cy="9" r="3.7" fill="#d49531" stroke="#fff" stroke-width="1.4"/></svg>经纬 <span>ATLAS</span></a>
<button class="menuToggle" type="button" aria-controls="primaryLinks" aria-expanded="false"><span>${directory?'智库目录':'浏览栏目'}</span><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg></button>
<nav id="primaryLinks" aria-label="网站导航"><div class="sectionLinks" ${front?'role="tablist" aria-label="前沿栏目"':''}>${links}</div>
<a class="directoryLink" href="/directory.html" ${directory?'aria-current="page"':''}>智库目录</a></nav>
<div id="lightSlot"></div>`;
const toggle=header.querySelector('.menuToggle');
const nav=header.querySelector('nav');
function openMenu(open){
  toggle.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('showLinks',open);
}
toggle.onclick=()=>openMenu(toggle.getAttribute('aria-expanded')!=='true');
document.addEventListener('click',e=>{
  if(!header.contains(e.target)||e.target.closest('a,#ideaLight')){
    if(nav.classList.contains('showLinks')&&toggle.offsetWidth&&e.target.closest('[role=tab]'))toggle.focus();
    openMenu(false);
  }
});
header.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('showLinks')){openMenu(false);toggle.focus()}});
header.addEventListener('focusout',e=>{if(!header.contains(e.relatedTarget)&&e.relatedTarget)openMenu(false)});
