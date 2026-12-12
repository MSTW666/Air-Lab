function start(){
 $$('i[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
 $('nav').innerHTML=Object.entries(pages).map(([k,[name,en,ic]])=>`${({overview:'<label>工作台</label>',drone:'<label>规则核对</label>',tests:'<label>检录与数据</label>'})[k]||''}<button data-go="${k}"><span class="navDesktopLabel">${icon(ic)}${k==='bom'?'BOM 清单':name}</span><span class="navMobileLabel">${icon(ic)}${({overview:'总览',calc:'参数',bom:'BOM'})[k]||name}</span></button>`).join('')+'<button id="navMore" aria-haspopup="dialog">'+icon('layers')+'更多</button>';
 $('navMore').onclick=()=>{
  modal('更多功能','<div class="moreNav">'+Object.entries(pages).map(([k,[name,,ic]])=>'<button data-go="'+k+'" class="'+(k===current?'active':'')+'">'+icon(ic)+(k==='bom'?'BOM 清单':name)+'</button>').join('')+'</div>');
  for(const button of $('modalContent').querySelectorAll('[data-go]'))button.onclick=()=>$('modal').close();
 };
 readStorage();$('project').value=state.fields.project;setProject();switchTab('overview');
 if(typeof setup==='function')setup();
}
