export const E='CANDLES';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* в разметку попадает только картинка, а не произвольная строка из базы */
export const okImg=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
export const load=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}};
export const store=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
export const list=s=>s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.ts?.seconds??9e9)-(b.ts?.seconds??9e9));
export function plural(n,one,few,many){const a=n%10,b=n%100;return a===1&&b!==11?one:a>1&&a<5&&(b<12||b>14)?few:many}
