export const backfill=(r,day)=>r.kind==='backfill'||(!r.kind&&Date.parse(day)-Date.parse(r.published)>172800000);

// Simplify presentation only. Every edition item has one row, regardless
// of saved filters in the full view. Preserve editorial rank within groups.
export function digest({day,items}){
  const rows=items.map(item=>{
    const kind=item.kind==='watch'?'watch':backfill(item,day)?'backfill':'news';
    const priority=item.focus?0:kind==='news'?1:kind==='backfill'?2:3;
    return {item,kind,priority};
  });
  return rows.sort((a,b)=>a.priority-b.priority||
    (a.kind==='watch'&&b.kind==='watch'?a.item.due.localeCompare(b.item.due):0));
}
