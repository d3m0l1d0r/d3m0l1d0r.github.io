export function normalizeHex(value){
 const digits=value.trim().replace(/^#/,'');
 if(!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(digits))return null;
 return '#'+(digits.length===3?[...digits].map(d=>d+d).join(''):digits).toUpperCase();
}
export function hexControl(onApply,initial=''){
 const form=document.createElement('form');form.className='hex-control';
 const input=document.createElement('input');input.type='text';input.placeholder='#RRGGBB';input.value=initial;input.setAttribute('aria-label','Cor personalizada em HEX');input.autocomplete='off';input.spellcheck=false;
 const submit=document.createElement('button');submit.textContent='Aplicar';submit.type='submit';
 input.oninput=()=>input.setCustomValidity('');
 form.onsubmit=e=>{e.preventDefault();const hex=normalizeHex(input.value);if(!hex){input.setCustomValidity('Use 3 ou 6 dígitos hexadecimais, por exemplo #A8C.');input.reportValidity();return}input.value=hex;onApply(hex)};
 form.append(input,submit);return form;
}
