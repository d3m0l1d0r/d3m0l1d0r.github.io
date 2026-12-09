// All three documents share the same origin. A custom event covers srcdoc
// updates in this tab; storage events keep other tabs in sync.
(() => {
  const themes = new Map(Object.entries({
    'all-black':'Preto OLED','midnight-slate':'Ardósia','deep-forest':'Floresta',
    'warm-sepia':'Sépia','soft-mist':'Névoa','all-white':'Branco'
  }));
  const key = 'readtrack.theme';
  function apply(value) {
    const theme = themes.has(value) ? value : 'midnight-slate';
    document.documentElement.dataset.theme = theme;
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
  document.addEventListener('change',event => {
    if (!event.target.matches('.theme-select')) return;
    const value = event.target.value;
    try { localStorage.setItem(key,value); } catch {}
    apply(value);
    const peer = window.parent !== window ? window.parent : document.querySelector('#rt-frame')?.contentWindow;
    peer?.dispatchEvent(new CustomEvent('readtrack-theme',{detail:value}));
  });
  addEventListener('readtrack-theme',event => apply(event.detail));
  addEventListener('storage',event => { if (event.key === key || !event.key) refresh(); });
})();
