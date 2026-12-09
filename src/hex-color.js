export function normalizeHex(value){
 const digits=value.trim().replace(/^#/,'');
 if(!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(digits))return null;
 return '#'+(digits.length===3?[...digits].map(d=>d+d).join(''):digits).toUpperCase();
}
