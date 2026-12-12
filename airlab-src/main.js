function start(){
 $$('i[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
 $('nav').innerHTML=Object.entries(pages).map(([k,[name,en,ic]])=>`${({overview:'<label>工作台</label>',drone:'<label>规则核对</label>',tests:'<label>检录与数据</label>'})[k]||''}<button data-go="${k}">${icon(ic)}${k==='bom'?'BOM 清单':name}</button>`).join('');
 readStorage();$('project').value=state.fields.project;setProject();switchTab('overview');
 if(typeof setup==='function')setup();
}
