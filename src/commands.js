// Use the existing controls so keyboard commands follow the same navigation
// and document validation as pointer actions.
export function setupCommands(doc) {
  const reader = !!doc.querySelector('#reader');
  const dialog = doc.createElement('dialog');
  dialog.className = 'command-dialog';
  dialog.setAttribute('aria-label','Buscar ações');
  dialog.innerHTML = '<label for="command-query">Buscar ações</label><input id="command-query" type="search" autocomplete="off"><div class="command-list"></div>';
  doc.body.append(dialog);
  const input = dialog.querySelector('input');
  const list = dialog.querySelector('.command-list');
  function entries() {
    if (!reader) return [...doc.querySelectorAll('#nv [data-nav]')].map(a=>[a.title,a]);
    const actions = [['Abrir PDF','#open'],['Pesquisar no PDF','#find-open'],['Configurações do leitor','#reader-settings'],['Visão geral do ReadTrack','#dashboard'],['Destaques','#highlights-tab'],['Sumário','[data-reader-tool="Sumário"]'],['Marcadores','[data-reader-tool="Marcadores"]'],['Alternar modo foco','#reader-focus']];
    return actions.map(([label,selector])=>[label,doc.querySelector(selector)]);
  }
  function filter() {
    const normalize = s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    list.replaceChildren();
    for (const [label,control] of entries()) {
      if (!control || !normalize(label).includes(normalize(input.value.trim()))) continue;
      const b = doc.createElement('button');
      b.textContent = label;
      b.onclick = ()=>{ dialog.close(); control.click(); };
      list.append(b);
    }
    if (!list.childElementCount) list.textContent='Nenhuma ação encontrada.';
  }
  function open() {
    if (doc.querySelector('dialog[open]')) return;
    input.value='';filter();dialog.showModal();input.focus();
  }
  input.oninput=filter;
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();list.querySelector('button')?.click();}};
  dialog.onclick=e=>{if(e.target===dialog && !input.contains(e.target)){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}};
  doc.addEventListener('click',e=>{if(e.target.closest('[data-command]'))open();});
  doc.addEventListener('keydown',e=>{
    if ((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open();}
  });
}
