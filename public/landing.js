const form=document.querySelector('.mainSearch');
const input=form.querySelector('input');
const action=form.querySelector('button');
function update(){
  action.textContent=input.value.trim()?'搜索':'看今日简报';
}
input.addEventListener('input',update);
window.addEventListener('pageshow',update);
form.addEventListener('submit',event=>{
  event.preventDefault();
  const q=input.value.trim();
  location.assign('/frontier.html#'+(q?'search/'+encodeURIComponent(q):'daily'));
});
