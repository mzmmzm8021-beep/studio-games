const w=ms=>new Promise(r=>setTimeout(r,ms));
const errs=[];
window.addEventListener('error',e=>errs.push(String(e.message||'err')));
const hud=()=>{const e=document.getElementById('hud');return e?e.innerText.replace(/\s+/g,' ').trim():null};
const all=[...document.querySelectorAll('button')];
const btns=all.map(b=>b.innerText.trim()).filter(Boolean);
const pick=all.find(b=>/ابدأ|ابدا|start|العب|يلا/i.test(b.innerText))||all.find(b=>/سهل|easy|مستوى/i.test(b.innerText))||all[0];
const b0=hud();
let clicked=null;
if(pick){ clicked=pick.innerText.trim(); pick.click(); }
await w(5200);
const b1=hud();
return JSON.stringify({t:document.title.slice(0,30),clicked,btns:btns.slice(0,5),hud0:b0,hud1:b1,changed:b0!==b1,canvas:document.querySelectorAll('canvas').length,errs:errs.slice(0,2)});
