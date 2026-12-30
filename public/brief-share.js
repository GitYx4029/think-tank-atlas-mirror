import {digest} from './digest.js';
import {todayCN} from './reading.js';

const font='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
const accents=['#C4FC54','#51EAD8','#FFAB7B'];
const ink='#07292E',ivory='#F6FBF5';
function tag(r){
  return r.kind==='watch'?r.due+(r.due<todayCN()?' · 已过期':' · 提醒'):(r.kind==='backfill'?'补录 · ':'')+r.category+' · '+r.status;
}
export function shareData(issue,href){
  const link=new URL(href);
  link.search='?day='+issue.day+'&src=share';
  link.hash='daily';
  const rows=digest(issue).map(x=>x.item);
  const leads=rows.filter(r=>r.focus);
  const picks=(leads.length?leads:rows).slice(0,3);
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
// Flat graticule with a charted route. Keep the title area clear at all sizes.
function atlasMark(g,detail){
  g.save();
  g.translate(detail?965:940,detail?76:194);
  const scale=detail ? .53 : 1;
  g.scale(scale,scale);
  g.rotate(-.30);
  g.beginPath();g.arc(0,0,171,0,2*Math.PI);
  g.fillStyle='#075552';g.fill();
  g.lineWidth=3;g.strokeStyle='#49d5bd';g.stroke();
  g.save();g.clip();
  g.lineWidth=2;g.strokeStyle='#38a997';
  for(let x=-150;x<=150;x+=50){
    g.beginPath();g.moveTo(x,-180);g.lineTo(x,180);g.stroke();
    g.beginPath();g.moveTo(-180,x);g.lineTo(180,x);g.stroke();
  }
  g.restore();
  g.beginPath();g.moveTo(-222,22);g.lineTo(-79,22);g.lineTo(22,-79);g.lineTo(200,-79);
  g.strokeStyle=accents[0];g.lineWidth=6;g.stroke();
  for(const [x,y,color] of [[-166,22,accents[0]],[-79,22,accents[2]],[22,-79,accents[0]],[120,-79,accents[1]]]){
    g.beginPath();g.arc(x,y,12,0,2*Math.PI);g.fillStyle=color;g.fill();
    g.strokeStyle=ink;g.lineWidth=4;g.stroke();
  }
  g.restore();
}
function poster(day,picks,n,total){
  const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1440;
  const g=canvas.getContext('2d'),r=picks[n-1],accent=accents[n?n-1:0];
  const pad=64,w=952;
  function rect(x,y,width,height,color,radius=0){
    g.fillStyle=color;
    if(!radius){g.fillRect(x,y,width,height);return}
    g.beginPath();
    if(g.roundRect)g.roundRect(x,y,width,height,radius);else g.rect(x,y,width,height);
    g.fill();
  }
  const setFont=(size,bold)=>{g.font=bold+' '+size+'px Arial,'+font;g.textBaseline='middle'};
  const text=(str,x,y,size,color,bold=600)=>{
    setFont(size,bold);g.fillStyle=color;g.fillText(str,x,y);
  };
  const backdrop=g.createLinearGradient(0,0,650,1440);
  backdrop.addColorStop(0,'#063F41');backdrop.addColorStop(.42,'#04212B');backdrop.addColorStop(1,'#082F36');
  rect(0,0,1080,1440,backdrop);
  atlasMark(g,!!r);
  // The header and footer stay in the same position on every slide.
  g.save();g.translate(90,76);g.rotate(-.4);g.strokeStyle=accent;g.lineWidth=3;
  for(const rad of [26,12]){g.beginPath();g.ellipse(0,0,rad,26,0,0,2*Math.PI);g.stroke()}
  g.beginPath();g.moveTo(-26,0);g.lineTo(26,0);g.stroke();g.restore();
  text('经纬 Atlas',132,76,40,'#ffffff',700);
  text(day.replaceAll('-','.'),384,78,35,'#c5e7dc',500);
  const measure=t=>g.measureText(t).width;
  function layout(str,size,weight,width,lead=1.36){
    setFont(size,weight);
    let lines=wrapText(str,width,measure);
    if(lines.length>1&&measure(lines.at(-1))<width*.27){
      for(let k=.94;k>=.68;k-=.06){
        const next=wrapText(str,width*k,measure);
        if(next.length!==lines.length)break;
        lines=next;
      }
    }
    const h=Math.ceil(size*lead);
    return {height:h*lines.length,draw(x,y,color){
      lines.forEach((s,j)=>text(s.trim(),x,y+h*(j+.5),size,color,weight));
    }};
  }
  if(!r){
    text('ESG',60,227,114,accent,800);text('每日简报',327,224,92,'white',700);
    text((picks[0].focus?'本期重点 ':'本期速览 ')+picks.length+' 条',pad,348,38,'#fff');
    text('／  全刊 '+total+' 条',322,349,34,'#b0d7ce',400);
    const rows=scale=>picks.map((item,i)=>{
      const compact=picks.length===3,main=layout(item.title,Math.round((compact?53:62)*scale),700,816,1.3);
      const meta=layout(tag(item),Math.round(33*scale),600,816);
      const note=compact?null:layout(item.impact,Math.round(38*scale),400,816,1.45);
      return {meta,main,note,height:meta.height+16+main.height+(note?note.height+22:0)};
    });
    let scale=1,blocks=rows(scale);
    const height=()=>blocks.reduce((s,b)=>s+b.height,0);
    while(height()+52*blocks.length>898&&scale>.38){scale-=.02;blocks=rows(scale)}
    const gap=(898-height())/blocks.length;
    let y=418;
    blocks.forEach(({meta,main,note,height},i)=>{
      rect(pad,y,w,2,'#396067');y+=gap/2;
      text('0'+(i+1),pad-3,y+meta.height*.5+9,69,accents[i],700);
      meta.draw(200,y,accents[i]);main.draw(200,y+meta.height+16,ivory);
      if(note)note.draw(200,y+meta.height+main.height+38,'#bfdfdb');
      y+=height+gap/2;
    });
  }else{
    function detail(scale){
      const block=(s,size,bold,width=w,leading)=>layout(s,Math.round(size*scale),bold,width,leading);
      const meta=block(tag(r),35,600,665),title=block(r.title,65,700,w,1.28);
      const body=block(r.summary,42,400,w,1.57),impact=block(r.impact,44,700,w-80,1.39);
      const source=block('来源 · '+r.source+'   /   '+r.published,31,500);
      const split=164+meta.height+25+title.height+56;
      const card=impact.height+126;
      return {meta,title,body,impact,source,split,card,end:split+54+body.height+46+card+42+source.height};
    }
    let scale=1,b=detail(scale);
    while(b.end>1294&&scale>.34){scale-=.02;b=detail(scale)}
    const {meta,title,body,impact,source,split,card}=b;
    meta.draw(pad,164,accent);
    title.draw(pad,189+meta.height,'white');
    rect(0,split,1080,1500-split,ivory,42);
    body.draw(pad,split+54,ink);
    const y=split+54+body.height+Math.min(90,46+(1294-b.end)*.3);
    rect(pad,y,w,card,accent,28);
    text('工作提示',pad+40,y+53,34,ink,700);
    impact.draw(pad+40,y+86,ink);
    source.draw(pad,Math.min(1294-source.height,y+card+62),'#34565b');
  }
  const muted=r?'#416465':'#b1cfc9';
  rect(pad,1316,w,2,r?'#bfdbd0':'#396067');
  text('仅供研究参考，政策以原文为准',pad,1374,30,muted,500);
  const count=picks.length+1;
  for(let j=0;j<count;j++)rect(678+j*54,1369,44,9,j===n?(r?'#00675e':accent):(r?'#bfd6d1':'#396067'),4);
  text((n+1)+' / '+count,927,1374,35,r?ink:'white',700);
  return canvas.toDataURL('image/png');
}
export function openShare(issue,onAction){
  const {link,picks,note}=shareData(issue,location.href);
  const el=document.createElement('dialog');el.id='shareBox';el.setAttribute('aria-labelledby','posterTitle');
  el.innerHTML=`<div class="posterHead"><h2 id="posterTitle">分享简报</h2><button aria-label="关闭分享">×</button></div>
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
    $('.posterNav span').textContent=(i?(picks[0].focus?'重点 ':'速览 ')+i:'封面')+'  ·  '+(i+1)+' / '+(picks.length+1);
    $('textarea').hidden=true;
    img.alt=i?picks[i-1].title:'ESG 每日简报 · '+issue.day;
    save.download='Atlas-'+issue.day+'-0'+(i+1)+'.png';
    try{save.href=img.src=poster(issue.day,picks,i,issue.items.length);status.textContent='长按图片也可保存。配文含来源，链接固定到本期。'}
    catch{save.removeAttribute('href');img.removeAttribute('src');status.textContent='当前浏览器无法生成图片，可复制配文或链接。'}
  }
  $('.posterHead button').onclick=()=>el.close();
  el.onclose=()=>el.remove();
  prev.onclick=()=>show(index-1);next.onclick=()=>show(index+1);
  let touch;
  img.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
  img.addEventListener('touchend',e=>{
    if(!touch)return;
    const end=e.changedTouches[0],dx=end.clientX-touch.clientX,dy=end.clientY-touch.clientY;
    touch=null;
    const to=index-Math.sign(dx);
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.6&&to>=0&&to<=picks.length)show(to);
  },{passive:true});
  el.addEventListener('keydown',e=>{
    if(e.target.tagName==='TEXTAREA')return;
    if(e.key==='ArrowLeft'&&index)show(index-1);
    if(e.key==='ArrowRight'&&index<picks.length)show(index+1);
  });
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
