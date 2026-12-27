import {digest} from './digest.js';
import {todayCN} from './reading.js';

const font='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
const green='#103f34',mint='#d1f1da',gold='#f8ce78';
function tag(r){
  return r.kind==='watch'?r.due+(r.due<todayCN()?' · 已过期':' · 提醒'):r.category+' · '+r.status;
}
export function shareData(issue,href){
  const link=new URL(href);
  link.search='?day='+issue.day+'&src=share';
  link.hash='daily';
  const rows=digest(issue).map(x=>x.item);
  const picks=rows.slice(0,3);
  const note=['ESG 简报｜'+issue.day,...picks.map((r,i)=>
    (i+1)+'｜'+r.title+'\n'+tag(r)+'\n'+r.impact+'\n来源 · '+r.source+'（'+r.published+'）'),
    '你工作中更需要政策到期提醒，还是按行业整理的行动清单？','经纬 Atlas · 仅供研究参考','#ESG #可持续发展'].join('\n\n');
  return {picks,note,link:link.href};
}
// Keep dates, numbers and short English terms together. Attach punctuation
// to its neighbour before measuring so a closing mark cannot start a line.
export function wrapText(text,width,measure){
  const parts=String(text).match(/[（《“「【(]*(?:[0-9]+(?:[./:-][0-9]+)*(?:年|月|日|吨|万|亿|%|％)?|[a-zA-Z]+(?:-[a-zA-Z]+)*|.)[。！：；，、？）】」”》…,.!?%)：]*/gu)||[];
  const lines=[];
  let line='';
  for(const part of parts){
    for(const word of measure(part)>width?[...part]:[part]){
      if(line&&measure(line+word)>width){lines.push(line);line=''}
      line+=word;
    }
  }
  if(line)lines.push(line);
  return lines;
}
function poster(day,picks,n){
  const c=document.createElement('canvas'); c.width=1080;c.height=1440;
  const ctx=c.getContext('2d');
  const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
  function flow(text,y,size,color,weight=500,width=934,x=73,paint=true){
    ctx.font=weight+' '+size+'px '+font;ctx.fillStyle=color;ctx.textBaseline='top';
    const lines=wrapText(text,width,t=>ctx.measureText(t).width);
    for(const l of lines){if(paint)ctx.fillText(l,x,y);y+=Math.ceil(size*1.44)}
    return y;
  }
  box(0,0,1080,1440,n?'#f4f8f5':green);
  const ink=n?green:'#fff',sub=n?'#426958':mint;
  ctx.save();ctx.translate(927,107);ctx.rotate(-.39);ctx.strokeStyle=n?'#c7e2d5':'#306453';ctx.lineWidth=3;
  for(const w of [225,160,70]){ctx.beginPath();ctx.ellipse(0,0,w,225,0,0,Math.PI*2);ctx.stroke()}
  for(const y of [-136,-70,0,70,136]){const x=Math.sqrt(225**2-y**2);ctx.beginPath();ctx.moveTo(-x,y);ctx.lineTo(x,y);ctx.stroke()}
  ctx.restore();
  flow('经纬   ATLAS     /     '+day.replaceAll('-','.'),74,34,sub,600);
  const r=picks[n-1];
  function render(scale,paint){
    let y=185;
    const line=(text,size,col,bold=500,gap=14)=>{
      y=flow(text,y,Math.floor(size*scale),col,bold,934,73,paint)+gap*scale;
    };
    if(!n){
      line('ESG 每日简报',88,ink,700,24);
      line('本期精选   /   '+picks.length+' 条动态',35,gold,600,60);
      for(const [i,item] of picks.entries()){
        if(paint)box(73,y,934,2,'#477263');
        y+=31*scale;
        line('0'+(i+1)+'    '+tag(item),34,gold,600,14);
        line(item.title,52,ink,700,44);
      }
    }else{
      line(tag(r),36,'#246c53',600,25);
      line(r.title,59,ink,700,39);
      if(paint)box(73,y,934,2,'#c0d9cd');
      y+=36*scale;
      line(r.summary,39,'#27483f',400,37);
      line('工作提示',35,'#136647',700,10);
      line(r.impact,42,ink,600,44);
      line('来源  /  '+r.source+'  ·  '+r.published,31,sub,500,0);
    }
    return y;
  }
  let scale=1;
  while(render(scale,false)>1280&&scale>.4)scale-=.025;
  render(scale,true);
  box(73,1312,934,2,n?'#c0d9cd':'#477263');
  flow('仅供研究参考，政策以原文为准',1345,29,sub);
  flow((n+1)+' / '+(picks.length+1),1340,33,ink,600,160,897);
  return c.toDataURL('image/png');
}
export function openShare(issue,onAction){
  const {link,picks,note}=shareData(issue,location.href);
  const el=document.createElement('dialog');el.id='shareBox';el.setAttribute('aria-labelledby','posterTitle');
  el.innerHTML=`<div class="posterHead"><h2 id="posterTitle">分享本期简报</h2><button aria-label="关闭分享">×</button></div>
    <img alt="本期简报封面"><div class="posterNav"><button>上一张</button><span aria-live="polite"></span><button>下一张</button></div>
    <div class="shareTools"><a class="saveArt">保存本张</a><button data-copy="note">复制配文</button><button data-copy="link">复制本期链接</button><button id="nativeShare">分享链接</button></div>
    <p role="status">长按图片也可保存。配文含来源，链接固定到本期。</p><textarea hidden readonly aria-label="手动复制"></textarea>`;
  document.body.append(el);
  const $=s=>el.querySelector(s),status=$('[role=status]'),img=$('img'),save=$('a');
  const [prev,next]=el.querySelectorAll('.posterNav button');
  let index=0;
  function show(i){
    index=i;
    prev.disabled=!i;next.disabled=i===picks.length;
    $('.posterNav span').textContent=(i+1)+' / '+(picks.length+1);
    $('textarea').hidden=true;
    img.alt=i?picks[i-1].title:'ESG 每日简报 · '+issue.day;
    save.download='Atlas-'+issue.day+'-0'+(i+1)+'.png';
    try{save.href=img.src=poster(issue.day,picks,i);status.textContent='长按图片也可保存。配文含来源，链接固定到本期。'}
    catch{save.removeAttribute('href');img.removeAttribute('src');status.textContent='当前浏览器无法生成图片，可复制配文或链接。'}
  }
  $('.posterHead button').onclick=()=>el.close();
  el.onclose=()=>el.remove();
  prev.onclick=()=>show(index-1);next.onclick=()=>show(index+1);
  save.onclick=()=>{if(save.hasAttribute('href'))onAction()};
  for(const b of el.querySelectorAll('[data-copy]'))b.onclick=async()=>{
    const str=b.dataset.copy==='link'?link:note;
    try{await navigator.clipboard.writeText(str);status.textContent='已复制'+(str===link?'本期链接':'配文');onAction()}
    catch{const t=$('textarea');t.hidden=false;t.value=str;t.focus();t.select();status.textContent='请长按下方文字复制。'}
  };
  if(!navigator.share){$('#nativeShare').remove();$('.shareTools [data-copy=link]').style.gridColumn='1/-1'}
  else $('#nativeShare').onclick=async()=>{
    try{await navigator.share({title:'经纬 Atlas · '+issue.day,text:picks[0].title,url:link});onAction()}
    catch(e){if(e.name!=='AbortError')status.textContent='请改用复制本期链接。'}
  };
  show(0);el.showModal();
}
