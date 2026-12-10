// All three documents share the same origin. A custom event covers srcdoc
// updates in this tab; storage events keep other tabs in sync.
(() => {
  const themes = new Map(Object.entries({
    'all-black':'Preto OLED','midnight-slate':'Ardósia','deep-forest':'Floresta',
    'warm-sepia':'Sépia','soft-mist':'Névoa','all-white':'Branco'
  }));
  const key = 'readtrack.theme';
  const accents = {blue:['#60A5FA','#2563EB'],green:['#4ADE80','#15803D'],violet:['#C4B5FD','#6D28D9'],amber:['#FBBF24','#92400E'],rose:['#FDA4AF','#BE123C']};
  function accent(theme) {
    let choice;
    try {choice=localStorage.getItem('readtrack.accent.'+theme);}catch{}
    const root=document.documentElement;
    if (accents[choice]) {
      const dark=getComputedStyle(root).colorScheme==='dark';
      root.style.setProperty('--highlight',accents[choice][dark?0:1]);
      root.style.setProperty('--on-action',dark?'#101114':'#ffffff');
    } else {root.style.removeProperty('--highlight');root.style.removeProperty('--on-action');}
    document.querySelectorAll('[data-accent]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.accent===(choice||'default'))));
  }
  function apply(value) {
    const theme = themes.has(value) ? value : 'midnight-slate';
    document.documentElement.dataset.theme = theme;
    accent(theme);
    const filter = document.getElementById('page-tones');
    if (filter) {
      const tokens = getComputedStyle(document.documentElement);
      const channels = token => tokens.getPropertyValue(token).trim().slice(1).match(/../g).map(pair=>parseInt(pair,16)/255);
      const ink = channels('--ink'), paper = channels('--ground');
      [...filter.querySelector('feComponentTransfer').children].forEach((channel,i)=>{
        channel.setAttribute('tableValues',ink[i]+' '+paper[i]);
      });
    }
    document.querySelectorAll('.theme-select').forEach(select => {
      if (!select.options.length) for (const [k,label] of themes) select.add(new Option(label,k));
      select.value = theme;
    });
  }
  function refresh() {
    let value;
    try { value = localStorage.getItem(key); } catch {}
    apply(value);
  }
  window.refreshReadTrackTheme = refresh;
  refresh();
  document.addEventListener('DOMContentLoaded',refresh);
  document.addEventListener('click',event=>{
    const b=event.target.closest('[data-accent]');if(!b)return;
    const theme=document.documentElement.dataset.theme;
    try{localStorage.setItem('readtrack.accent.'+theme,b.dataset.accent);}catch{}
    refresh();
    const peer=window.parent!==window?window.parent:document.querySelector('#rt-frame')?.contentWindow;
    peer?.dispatchEvent(new CustomEvent('readtrack-theme',{detail:theme}));
  });
  document.addEventListener('change',event => {
    if (!event.target.matches('.theme-select')) return;
    const value = event.target.value;
    try { localStorage.setItem(key,value); } catch {}
    apply(value);
    const peer = window.parent !== window ? window.parent : document.querySelector('#rt-frame')?.contentWindow;
    peer?.dispatchEvent(new CustomEvent('readtrack-theme',{detail:value}));
  });
  addEventListener('readtrack-theme',event => apply(event.detail));
  addEventListener('storage',event => { if (event.key === key || event.key?.startsWith('readtrack.accent.') || !event.key) refresh(); });
})();
