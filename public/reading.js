// Keep paths tied to the public projection: reading routes never fetch the archive.
export const topics=[
  {id:'report',name:'上市披露',tone:'disclosure',question:'A 股、港股和欧盟的披露要求，哪些适用于我？',
   hint:'先看上市地和适用范围，再对照报告年度。将准则、交易所要求和征求意见稿分开读。',
   policy:/^cn-(mof|sse|szse)|^hk-hkex|^eu-csrd/,term:/上市公司|企业.*披露|报告准则|CSRD|ESRS/i},
  {id:'trade',name:'碳成本与出口',tone:'supply',question:'出口欧洲，客户可能会向我索取什么数据？',
   hint:'先核对产品范围和交易角色，再看实施节点。进口商的申报义务和供应商的配合要求要分开判断。',
   policy:/^eu-(cbam|batteries|eudr|waste)|^cn-carbon/,term:/碳市场|碳交易|CBAM|电池|零毁林|EUDR|出口|供应链|碳关税/i},
  {id:'finance',name:'融资与投资',tone:'finance',question:'银行授信和基金投资，分别关注哪些气候风险？',
   hint:'按银行、基金经理和金融产品区分监管对象，再看融资案例和机构采用的评估方法。',
   policy:/^hk-(hkma|sfc)|^cn-nfra|^eu-sfdr|^uk-fca/,term:/授信|金融|融资|投资|银行|绿色担保|基金|SFDR|资产所有者|转型溢价|分类法/i},
  {id:'nature',name:'自然与供应链',tone:'nature',question:'原料追溯与生物多样性披露，分别要看什么？',
   hint:'从原料产地、土地利用和自然依赖入手，区分产品准入要求与企业披露讨论。',
   policy:/^eu-eudr/,term:/自然与生物多样性|生物多样性|森林|毁林|土地|生态|水安全|水韧性|原料追溯/},
  {id:'energy',name:'能源与转型',tone:'climate',question:'能源转型的成本、技术路径和风险，谁在研究？',
   hint:'先看行业路径，再对照市场实践和转型规划。留意研究中的情景假设和时间跨度。',
   policy:/^cn-carbon|^hk-hkma-gs2|^eu-batteries/,term:/能源|转型|脱碳|减排|气候适应|韧性|净零|航运|电力|燃料|碳移除/}
];
export const dateOf=r=>r.event_date||r.published_at||'';
export const stamp=r=>r.event_date_display||r.event_date||r.date_display||r.published_at||'';
export const newest=(a,b)=>dateOf(b).localeCompare(dateOf(a));
export const isEvent=r=>r.content_type==='政策与监管';
export const section=(r,source)=>isEvent(r)?'policies':source?.group==='金融与行业研究'?'finance':'research';
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function statusGroup(status){
  if(/自愿/.test(status))return '自愿实施';
  if(/尚未|待适用|待实施|待施行|未生效/.test(status))return '待适用';
  if(/分阶段|分主体|分批/.test(status))return '分阶段适用';
  if(/征求|草案|拟议/.test(status)&&!/现行|已生效/.test(status))return '征求意见';
  return '现行实施';
}

// Topic links also include policies without a related news item.
const topicThemes={report:'披露与鉴证',trade:'供应链与产品',finance:'可持续金融',nature:'自然与生物多样性',energy:'气候与能源'};
export const issueFor=(t,r)=>r.name?(t.policy.test(r.id)||r.themes?.includes(topicThemes[t.id])||t.term.test(r.name)):(r.related_policy_ids||[]).some(id=>t.policy.test(id))||t.term.test([r.title,...(r.themes||[]).filter(x=>x!=='气候与能源')].join(' '));
export function matches(r,q,source){
  const aliases={'eu-cbam-2023':'碳关税 碳边境调节机制','eu-eudr-2023':'零毁林 砍伐森林','hk-hkex-esg-c2':'港股 HKEX 港交所','cn-sse-esg-2024':'沪市 A股 上交所','cn-szse-esg-2024':'深市 A股 深交所'};
  const normalize=s=>s.toLowerCase().normalize('NFKC').replace(/\s/g,'');
  const text=normalize([r.name,r.title,r.original_title,r.institute,r.issuer,r.content_type,r.summary,r.why_it_matters,r.scope,r.last_change,r.implementation_note,r.legal_status,r.instrument_type,source?.short,source?.name,aliases[r.id],...(r.related_policy_ids||[]).map(id=>aliases[id]),...(r.themes||[]),...(r.regions||[]),...(r.industry_tags||[]),...(r.obligation_channels||[])].join(' '));
  return q.trim().split(/\s+/).every(w=>text.includes(normalize(w)));
}
export function nextDates(policies,today){
  return policies.flatMap(p=>{
    const dates=[...(p.milestones||[])];
    if(p.applies_from&&!dates.some(m=>m.date===p.applies_from))dates.push({date:p.applies_from,label:'开始适用'});
    return dates.filter(m=>m.date>=today).map(m=>({...m,policy:p}));
  }).sort((a,b)=>a.date.localeCompare(b.date));
}
export const todayCN=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());
export const storyLink=(r,label=r.title)=>`<a href="/frontier.html#read/${encodeURIComponent(r.id)}">${esc(label)}</a>`;
export const ruleLink=(p,label=p.name)=>`<a href="/frontier.html#rule/${encodeURIComponent(p.id)}">${esc(label)}</a>`;
export const topicsNav=()=>topics.map(t=>`<a class="theme-${t.tone}" href="/frontier.html#topic/${t.id}">${t.name}</a>`).join('');
export function directorySource(d,sources){
  return sources.find(s=>s.group==='智库研究'&&s.short===d.short);
}
