export const backfill=(r,day)=>r.kind==='backfill'||(!r.kind&&Date.parse(day)-Date.parse(r.published)>172800000);

// Grade wins first. Evidence of a structural shift breaks ties only with a decision attached.
export function editorialScore(r){
  if(r.kind==='watch')return -1;
  if(!r.grade)return r.focus?31:0;
  const signal=['资金流向','关键趋势'].includes(r.signal);
  const eligible=r.grade==='S'||(r.reach>0&&(r.grade==='A'||(r.grade==='B'&&signal)));
  return (eligible?100:0)+({S:40,A:30,B:20,C:10}[r.grade])+r.reach*2+(signal?1:0);
}
export function rankIssue(issue){
  if(!issue.items.some(r=>r.grade))return issue;
  const lead=new Set(issue.items.filter(r=>editorialScore(r)>=100||(!r.grade&&r.focus&&r.kind!=='watch'))
    .sort((a,b)=>editorialScore(b)-editorialScore(a)).slice(0,3));
  return {...issue,items:issue.items.map(r=>({...r,focus:lead.has(r)}))};
}
export function digest(issue){
  const {day,items}=rankIssue(issue);
  return items.map(item=>{
    const kind=item.kind==='watch'?'watch':backfill(item,day)?'backfill':'news';
    const priority=item.focus?0:kind==='watch'?3:item.grade||kind==='news'?1:2;
    return {item,kind,priority};
  }).sort((a,b)=>a.priority-b.priority||
    (a.kind==='watch'&&b.kind==='watch'?a.item.due.localeCompare(b.item.due):editorialScore(b.item)-editorialScore(a.item)));
}
