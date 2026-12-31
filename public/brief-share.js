const font='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
const accents=['#C4FC54','#51EAD8','#FFAB7B'];
const ink='#07292E',ivory='#F6FBF5';

// A story's jurisdiction takes precedence over the publisher's location.
// Ambiguous or global items stay available in the optional international section.
export function regionOf(item){
  const title=item.title||'', source=item.source||'';
  const cn=/中国|内地|我国|香港|澳门|台湾|港交所|港证监|沪深|沪市|深市|北交所|证监会|交易商协会|发改委|发展改革委|生态环境部|工信部|工业和信息化部|人民银行|^财政部|^商务部|^国务院|市场监管总局|国家能源局|^农发行|^A\s*股|北京|上海|广东|深圳|广州|HKEX|HKMA/i;
  const west=/欧洲|欧盟|欧美|欧委会|欧元区|欧央行|英国|英格兰|威尔士|苏格兰|北爱尔兰|爱尔兰|法国|德国|荷兰|丹麦|西班牙|意大利|希腊|比利时|瑞典|芬兰|挪威|冰岛|葡萄牙|卢森堡|波兰|捷克|奥地利|匈牙利|瑞士|罗马尼亚|鹿特丹|美国|北美|加州|加利福尼亚|纽约州|加拿大|输欧|对欧出口|输美|美联储|美证监|欧银|EFRAG|EUROBAT|\b(?:EU|UK|USA?|ESRS|CSRD|CBAM|CSDDD|EUDR|EBA|ESMA|ECB|SEC|FCA|FRC|EPA|CARB)\b/i;
  const other=/澳大利亚|澳洲|新西兰|印度|巴西|日本|韩国|墨西哥|南非|巴基斯坦|印度尼西亚|新加坡|越南|泰国|东南亚|非洲/;
  for(const field of [title,source]){
    if(other.test(field)&&!west.test(field)&&!cn.test(field))return '国际及其他';
    if(cn.test(field))return '国内';
    if(west.test(field))return '欧美';
  }
  let host='';
  try{host=new URL(item.url).hostname.toLowerCase()}catch{}
  if(/\.(cn|hk|mo|tw)$/.test(host)||/^(cn|hk|tw|mo)-/.test(item.key))return '国内';
  if(/\.(gov|us|ca|eu|uk|de|fr|nl|ch|es|be|at|ie|it|se|dk|pl|no|fi|pt)$/.test(host)||
     /^(us|uk|gb|ca|eu|fr|de|nl|es|it|ch|dk|eib|eurobat|amf)-/.test(item.key))return '欧美';
  return '国际及其他';
}

// Use a whole factual sentence. Keep qualifications intact, and label analysis
// separately when a summary has no compact standalone sentence.
export function keyPoint(item){
  const sentences=(item.summary||'').match(/[^。！？]+[。！？]?/gu)||[];
  const facts=sentences.map(s=>s.trim()).filter(s=>s.length>=10&&s.length<=74&&
    !/^(前两项|上述|其中|其余|后者|前者|分别|此外|相比之下|与此同时|另有|据此|相较|由此|但|而|这意味着)/.test(s)&&
    !/(?:日公开|日公布|日刊登|日刊登公报|更新指引|日发布|日公告|日签署|日成文|次日生效)。?$/.test(s)&&
    s.replace(/。$/,'')!==item.title);
  const fact=facts.find(s=>/不禁止|自愿实施|不适用|不涉及实际付款/.test(s))||
    facts.find(s=>/须|允许|不得|适用于|不涉及|不低于|取代|豁免|排除|仍需|占比|环比|同比|环降|原要求|补助|测试|生效|施行|截止/.test(s))||facts[0];
  if(fact)return {label:'要点',text:fact};
  if(item.impact)return {label:'影响',text:item.impact};
  return {label:'进展',text:item.status||item.summary||item.source||''};
}
function tag(r){
  return r.kind==='watch'?'提醒日 '+r.due:r.status;
}
export function shareData(issue,href,includeOther=false){
  const link=new URL(href);
  link.search='?day='+issue.day+'&src=share';
  link.hash='daily';
  const buckets=new Map(['国内','欧美','国际及其他'].map(key=>[key,[]]));
  for(const item of issue.items)buckets.get(regionOf(item)).push(item);
  const optional=!!(buckets.get('国际及其他').length&&buckets.get('国际及其他').length<issue.items.length);
  const groups=[];
  const rank=r=>r.kind==='watch'?5:({S:0,A:1,B:2,C:3}[r.grade]??4);
  for(const [name,rows] of buckets){
    if(!rows.length||(optional&&name==='国际及其他'&&!includeOther))continue;
    rows.sort((a,b)=>rank(a)-rank(b)||(a.kind==='watch'?a.due.localeCompare(b.due):
       (b.reach||0)-(a.reach||0)||b.published.localeCompare(a.published)));
    groups.push({name,rows});
  }
  const picks=groups.flatMap(g=>g.rows);
  const note=['经纬 Atlas · ESG 每日简报｜'+issue.day,...groups.map(({name,rows})=>
    '【'+name+'】\n'+rows.map(r=>{
      const point=keyPoint(r);
      return r.category+' · '+r.published+' 发布\n'+r.title+'\n'+point.label+'｜'+point.text+'\n'+r.source+' · '+tag(r);
    }).join('\n\n')),'仅供研究参考，政策以原文为准。',link.href].join('\n\n');
  return {groups,picks,note,link:link.href,optional};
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
function atlasMark(g){
  g.save();
  g.translate(965,76);
  const scale=.53;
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
export function poster(day,groups){
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
  const pad=52,w=976;
  const setFont=(size,weight)=>{g.font=weight+' '+size+'px Arial,'+font;g.textBaseline='middle'};
  const measure=s=>g.measureText(s).width;
  function rect(x,y,width,height,color,radius=0){
    g.fillStyle=color;
    if(!radius||!g.roundRect){g.fillRect(x,y,width,height);return}
    g.beginPath();g.roundRect(x,y,width,height,radius);g.fill();
  }
  function text(str,x,y,size,color,weight=600){
    setFont(size,weight);g.fillStyle=color;g.fillText(str,x,y);
  }
  function block(s,size,weight,lineHeight,width=w){
    setFont(size,weight);
    let lines=wrapText(s,width,measure);
    if(lines.length>1&&measure(lines.at(-1))<width*.23){
      for(let k=.94;k>=.65;k-=.06){
        const next=wrapText(s,width*k,measure);
        if(next.length!==lines.length)break;
        lines=next;
      }
    }
    return {height:lineHeight*lines.length,draw(x,y,color){
      lines.forEach((l,j)=>text(l.trim(),x,y+(j+.5)*lineHeight,size,color,weight));
    }};
  }
  const sections=groups.map(({name,rows})=>{
    const [color,pale]=({'国内':['#006958','#ddf7ed'],'欧美':['#204DB6','#e6efff'],'国际及其他':['#7539a5','#f1e7ff']})[name];
    const entries=rows.map(r=>{
      const point=keyPoint(r);
      const title=block(r.title,46,700,59);
      const note=block(point.text,38,400,51,w-104);
      const label=r.category+(r.kind==='watch'?'  ·  提醒日 '+r.due:'');
      const meta=block(label,33,600,46,w-350);
      return {r,title,note,meta,label:point.label,height:meta.height+title.height+note.height+71};
    });
    return {name,color,pale,entries};
  });
  const height=258+sections.reduce((h,s)=>h+100+s.entries.reduce((n,e)=>n+e.height,0),0)+122;
  // Fit older mobile canvas limits before allocating. Never crop a row.
  const scale=Math.min(1,15600/height,Math.sqrt(14500000/(1080*height)));
  canvas.width=Math.floor(1080*scale);canvas.height=Math.ceil(height*scale);
  g.scale(scale,scale);
  rect(0,0,1080,height,'white');
  rect(0,0,1080,258,ink);
  atlasMark(g);
  text('经纬 Atlas',pad,63,41,accents[0],700);
  text(day.replaceAll('-','.'),345,64,38,'#C9E7E3',500);
  text('ESG 每日简报',pad-3,164,83,ivory,700);
  const count=sections.reduce((n,s)=>n+s.entries.length,0);
  const total=count+' 条';
  setFont(39,700);
  text(total,1080-pad-measure(total),202,39,accents[0],700);
  let y=258;
  for(const {name,color,pale,entries} of sections){
    rect(0,y,1080,100,pale);
    rect(0,y,14,100,color);
    text(name,pad,y+50,47,color,700);
    const n=entries.length+' 条';
    setFont(34,600);
    text(n,1080-pad-measure(n),y+51,34,color);
    y+=100;
    for(const {r,meta,title,note,label,height} of entries){
      meta.draw(pad,y+24,color);
      const date='发布 '+r.published.replaceAll('-','.');
      setFont(33,500);
      text(date,1080-pad-measure(date),y+47,33,'#4a6270',500);
      title.draw(pad,y+meta.height+32,ink);
      const top=y+meta.height+title.height+43;
      rect(pad,top+2,88,47,pale,8);
      text(label,pad+10,top+26,33,color);
      note.draw(pad+104,top,'#324c58');
      y+=height;
      rect(pad,y-2,w,2,'#dbe6e9');
    }
  }
  rect(0,y,1080,122,ink);
  text('经纬 Atlas',pad,y+60,39,accents[0],700);
  text('仅供研究参考，政策以原文为准',535,y+61,33,ivory,500);
  const png=canvas.toDataURL('image/png');
  if(!png.startsWith('data:image/png'))throw Error('PNG unavailable');
  return png;
}
export function openShare(issue,onAction){
  const el=document.createElement('dialog');el.id='shareBox';el.setAttribute('aria-labelledby','posterTitle');
  el.innerHTML=`<div class="posterHead"><h2 id="posterTitle">分享本期长图</h2><button aria-label="关闭分享">×</button></div>
    <div class="shareScope"><span aria-live="polite"></span><label><input type="checkbox">含国际及其他</label></div>
    <div class="posterScroll" tabindex="0" role="region" aria-label="长图预览"><img alt="本期简报长图"></div>
    <div class="shareTools"><a class="saveArt">保存长图</a><button id="nativeShare">分享长图</button><button data-copy="note">复制配文</button><button data-copy="link">复制本期链接</button></div>
    <p role="status"></p><textarea hidden readonly aria-label="手动复制"></textarea>`;
  document.body.append(el);
  const $=s=>el.querySelector(s),status=$('[role=status]'),img=$('img'),save=$('a'),scope=$('input'),native=$('#nativeShare');
  let data,file,objectUrl;
  function release(){
    if(objectUrl)URL.revokeObjectURL(objectUrl);
    objectUrl=null;
  }
  function show(){
    data=shareData(issue,location.href,scope.checked);
    $('.shareScope label').hidden=!data.optional;
    const summary=data.groups.map(g=>g.name+' '+g.rows.length+' 条').join('  ·  ');
    $('.shareScope span').textContent=summary;
    $('textarea').hidden=true;
    img.alt=issue.day+' ESG 每日简报，'+summary+'。'+data.picks.map(r=>r.title).join('。');
    save.download='Atlas-'+issue.day+'.png';
    release();file=null;
    img.removeAttribute('src');save.removeAttribute('href');
    try{
      save.href=img.src=poster(issue.day,data.groups);
      $('.posterScroll').scrollTop=0;
      status.textContent='上下滑动预览，长按图片也可保存。';
      const binary=atob(img.src.split(',')[1]),bytes=new Uint8Array(binary.length);
      for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
      const png=new File([bytes],save.download,{type:'image/png'});
      objectUrl=URL.createObjectURL(png);
      save.href=objectUrl;
      if(navigator.canShare&&navigator.share&&navigator.canShare({files:[png]}))file=png;
    }catch{
      if(!img.hasAttribute('src')){
        status.textContent='当前浏览器无法生成长图，可复制配文或本期链接。';
      }
    }
    native.hidden=!navigator.share;
    native.textContent=file?'分享长图':'分享链接';
    save.style.gridColumn=native.hidden?'1/-1':'auto';
  }
  $('.posterHead button').onclick=()=>el.close();
  el.onclose=()=>{release();el.remove()};
  scope.onchange=show;
  save.onclick=()=>{if(save.hasAttribute('href'))onAction()};
  for(const b of el.querySelectorAll('[data-copy]'))b.onclick=async()=>{
    const isLink=b.dataset.copy==='link',str=isLink?data.link:data.note;
    try{await navigator.clipboard.writeText(str);status.textContent='已复制'+(isLink?'本期链接':'配文');onAction()}
    catch{const t=$('textarea');t.hidden=false;t.value=str;t.focus();t.select();status.textContent='请长按下方文字复制。'}
  };
  native.onclick=async()=>{
    const title='经纬 Atlas · '+issue.day;
    try{await navigator.share(file?{title,files:[file]}:{title,url:data.link});onAction()}
    catch(e){if(e.name!=='AbortError')status.textContent='可改用保存长图或复制本期链接。'}
  };
  show();el.showModal();
}
