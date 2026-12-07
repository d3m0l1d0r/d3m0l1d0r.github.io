/** Find text locally and identify each occurrence by page and text offset. */
export function setupFind(current){
 const find=s=>document.querySelector(s),bar=find('#find-bar'),input=find('#find-query'),status=find('#find-count');
 let matches=[],selected=-1,version=0,timer,doc,cache=new Map(),navigation=0;
 function clearMark(){CSS.highlights?.delete('pdf-find')}
 function close(){version++;navigation++;clearTimeout(timer);bar.hidden=true;clearMark();find('#find-open').focus()}
 function reset(){close();doc=null;cache.clear();matches=[];selected=-1;input.value='';status.textContent=''}
 function reveal(){if(!current().doc)return;bar.hidden=false;input.focus();input.select()}
 async function go(step){
   if(!matches.length)return;
   selected=(selected+step+matches.length)%matches.length;
   const hit=matches[selected],ticket=++navigation;
   status.textContent=(selected+1)+' de '+matches.length+(hit.ocr?' · OCR':'');
   const c=current();let el=find('.paper[data-page="'+hit.n+'"]');
   if(!el||c.page!==hit.n)el=await c.show(hit.n);
   if(!el||ticket!==navigation||bar.hidden)return;
   clearMark();
   if(hit.ocr){status.textContent+=' · '+hit.snippet;return}
   const spans=[...el.querySelectorAll('.textLayer span[role=presentation]')].filter(s=>s.firstChild?.nodeType===3);
   const first=spans[hit.first],last=spans[hit.last];if(!first||!last)return;
   const range=document.createRange();range.setStart(first.firstChild,Math.min(hit.start,first.textContent.length));range.setEnd(last.firstChild,Math.min(hit.end,last.textContent.length));
   if(CSS.highlights)CSS.highlights.set('pdf-find',new Highlight(range));
   first.scrollIntoView({block:'center',inline:'nearest'});
 }
 async function search(ticket){
   const c=current(),q=input.value.trim().replace(/\s+/g,' ');if(!q||!c.doc)return;
   if(doc!==c.doc){doc=c.doc;cache=new Map()}
   const localCache=cache,results=[];
   const regex=new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'giu');
   for(let n=1;n<=c.doc.numPages;n++){
     if(ticket!==version)return;
     let data=localCache.get(n);
     if(!data){const pg=await c.doc.getPage(n);const content=await pg.getTextContent();const parts=content.items.map(i=>i.str).filter(Boolean);let text='',ends=[];for(const part of parts){if(text)text+=' ';text+=part;ends.push(text.length)}data={text,ends};localCache.set(n,data)}
     const ocr=!data.text.trim(),text=ocr?JSON.parse(records.getItem('ocr.'+c.id+'.'+n)||'""'):data.text;
     for(const m of text.matchAll(regex)){let first=data.ends.findIndex(v=>v>m.index),last=data.ends.findIndex(v=>v>=m.index+m[0].length);
       const base=i=>i>0?data.ends[i-1]+1:0;
       results.push({n,ocr,first,last,start:m.index-base(first),end:m.index+m[0].length-base(last),snippet:ocr?text.slice(m.index,m.index+40):''});
     }
   }
   if(ticket!==version)return;matches=results;selected=-1;
   if(matches.length)await go(1);else status.textContent='Nenhum resultado';
 }
 input.oninput=()=>{const ticket=++version;navigation++;clearTimeout(timer);clearMark();matches=[];selected=-1;status.textContent=input.value.trim()?'Buscando…':'';timer=setTimeout(()=>search(ticket).catch(()=>{if(version===ticket)status.textContent='Falha ao pesquisar'}),180)};
 find('#find-open').onclick=reveal;find('#find-close').onclick=close;find('#find-prev').onclick=()=>go(-1);find('#find-next').onclick=()=>go(1);
 document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'&&current().doc){e.preventDefault();reveal()}else if(!bar.hidden&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}else if(e.target===input&&e.key==='Enter'){e.preventDefault();go(e.shiftKey?-1:1)}},true);
 return reset;
}
