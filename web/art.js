'use strict';
const strokes={
 attach:"M20 11 11 20a5.5 5.5 0 0 1-8-8L13 2a4 4 0 1 1 6 6L9 18a2.1 2.1 0 0 1-3-3l9-9",
 next:"M4 12h16m-7-7 7 7-7 7",back:"M20 12H4m7 7-7-7 7-7",up:"M12 20V4m-7 7 7-7 7 7",
 open:"M7 17 18 6M6 6h12v12",close:"M6 6l12 12M18 6 6 18",check:"m4 12 5 5L20 6",
 file:"M5 3h10l5 5v13H5zM14 3v6h6M8 13h8m-8 4h5",
 book:"M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15",
 edit:"M3 21l4-1L21 6l-4-4L3 16zM14 5l4 4",
 lock:"M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2zm1 0V7a5 5 0 0 1 10 0v3m-5 5v2",
 clock:"M3 10a9 9 0 1 1 1.5 7M3 4v6h6m3-3v6l4 2",
 save:"M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5", plus:"M5 12h14M12 5v14",
 undo:"M8 4 3 9l5 5M3 9h12a5 5 0 1 1 0 10H9",
 copy:"M9 9h12v12H9zM5 15H3V3h12v2",info:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0m-9-1v5m0-9v.3",
 list:"M10 6h11m-11 6h11m-11 6h11M3 5l1.5 1.5L7 4M3 11l1.5 1.5L7 10M3 17l1.5 1.5L7 16",
 arrow:"m9 5 7 7-7 7", spark:"M10 3q1 9 9 10-8 1-9 9-1-8-9-9 8-1 9-10M19 2v6m-3-3h6",
 layer:"m12 2 10 5-10 5L2 7zm10 10-10 5-10-5m20 5-10 5-10-5"
};
const icon=(name,s=18)=>`<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${strokes[name]||strokes.info}"/></svg>`;
const mark=`<svg aria-hidden="true" width="38" height="38" viewBox="0 0 40 40"><path d="M3 10Q3 3 10 3H29Q37 3 37 11V28Q37 35 30 35H17L7 39V34Q3 33 3 28Z" fill="#096555"/><path d="M10 14h11m-11 6h7m-7 6h7" stroke="#fff" stroke-width="3.3" stroke-linecap="round"/><path d="m21 23 3 3 7-9" stroke="#d4f477" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;
// A small campus cut from coloured paper.
function campus(){
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const tree=(x,y,k,c)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M-1-79Q-8-84-16-53T-16-14Q-9-4 0-5Q24-8 18-35T-1-79Z" fill="${c}"/><path d="M0 0v-62M0-28l10-14M0-40l-10-11" stroke="#144f48" fill="none" stroke-width="2"/></g>`;
 return `<svg class="campus" aria-hidden="true" viewBox="0 0 520 220">
 <circle cx="351" cy="104" r="86" fill="#ffdb76"/>
 <path d="M165 84q6-10 22-8 16-24 37-5 12-3 25 13M352 99q13-14 28-9 26-26 41 1 12-4 23 8" fill="#fffdf0"/>
 <path fill="#d0e7db" d="M20 203 116 159 177 162 205 134 291 173 421 129 512 203Z"/>
 <path fill="#b0d8c2" d="m110 206 67-28 80-6 90-19 65 10 32-10 60 46z"/>
 <g fill="#94beac"><path d="M119 196v-45h49v45m174 0v-63h50v63m17 3v-54h37v54"/><path d="m406 145 20-17 24 17"/></g>
 <path d="M144 204v-67h241v67" fill="#fff9dc"/>
 <path d="M137 139l14-17h211l28 17" fill="#307263"/>
 <path d="M144 140h241v5H144z" fill="#edba73"/>
 ${repeat(14,i=>`<path fill="#348678" d="M${152+i*16.6} 165v-10a4 4 0 0 1 8 0v10zm0 25v-10a4 4 0 0 1 8 0v10z"/>`)}
 <path fill="#176858" d="M219 204v-85l53-15 62 17v83"/>
 <path fill="#edb263" d="M236 130V84h59v46"/>
 <path fill="#fff7d9" d="M241 125V83h46v42"/>
 <path fill="#154b47" d="m228 87 36-34 39 34z"/>
 <path stroke="#145648" stroke-width="2" d="M264 55V28"/><path fill="#ee7854" d="M265 28l25 6-25 7z"/>
 <circle cx="264" cy="103" r="12" fill="white" stroke="#257160" stroke-width="2.5"/>
 <path d="M264 96v7l-5 2" stroke="#15544b" stroke-width="2.6" fill="none"/>
 <path d="M210 139h109v66H210z" fill="#fff7dc"/>
 <path d="m200 143 64-26 64 26Z" fill="#0f564d"/><path fill="#edc889" d="m223 139 41-16 41 16Z"/>
 ${repeat(5,i=>`<path d="M${218+20*i} 201v-36a6 6 0 0 1 12 0v36" fill="#216657"/>`)}
 <path fill="#e8b56b" d="M209 145h111v5H209zm-8 56h126v6H201z"/>
 ${tree(134,209,.95,'#609e71')}${tree(396,202,1.28,'#418e6b')}${tree(433,205,.91,'#87b859')}${tree(103,211,.63,'#a3c655')}
 <path d="M4 219q32-26 79-21 22-24 58-5 15-16 42-4l44 27 107-7q32-44 80-19 31-18 63 4l40 25" fill="#7caf67"/>
 <path d="M70 220q34-25 70-13 49-21 88 13m82 0q39-24 67-21 69-12 111 21" fill="#257b61"/>
 <path d="m224 220 22-19h38l15 19" fill="#fff2c9"/>
 <path d="M3 147C57 99 14 60 60 55c47-5 36 58-1 42S66 20 125 36" stroke="#34856e" stroke-width="2" stroke-dasharray="5 6" fill="none"/>
 <g transform="translate(103 12) rotate(-12 42 23)"><path d="M1 12 84 0 32 36z" fill="#31a083"/><path d="M32 36 84 0 22 24 22 44Z" fill="#0c594d"/><path d="m22 24 8 12-8 8Z" fill="#b9e4c5"/></g>
 <path d="M433 56q7-5 13 2 5-12 15-11m-60 6q5-4 10 1 3-8 11-9" stroke="#1b6d5f" stroke-width="2.6" fill="none"/></svg>`;
}
function sketch(type) {
 const drawing={
 cc:'<path d="M25 23H11q1 23 21 23m26-23h15Q72 46 51 46" stroke="#bd781a" stroke-width="5" fill="none"/><path d="M38 49h8v16h-8z" fill="#d38522"/><path d="M21 16h42q-1 41-21 41T21 16" fill="#f3b32f"/><path d="M24 19h16v34Q27 49 24 19" fill="#ffda6d"/><path fill="#98532c" d="M26 64h32v8H26z"/><path fill="#fffbda" d="m42 24 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z"/>',
 csu:'<path fill="#485c9b" d="M17 32h53v23Q47 74 17 56z"/><path fill="#35457d" d="M44 33h26v22Q56 64 44 63z"/><path fill="#758bd4" d="m3 29 40-17 40 17-40 18z"/><path stroke="#e29a33" stroke-width="3" fill="none" d="m42 28 30 8v18"/><path d="m72 46 5 16H67z" fill="#ffbb39"/><circle cx="42" cy="28" r="4" fill="#eff2ff"/>',
 shmtu:'<path fill="#328473" d="M10 21q15-6 32 3 20-9 33-3v48q-18-5-33 0-16-6-32 0z"/><path d="M14 17q15-5 28 3 16-9 29-3v44q-14-3-29 4-19-8-28-4z" fill="#fffdf0"/><path d="M42 20v44M20 28l15 2m-15 7 15 3m-15 6 15 3m14-19 14-4m-14 14 14-4m-14 14 14-4" fill="none" stroke="#72b39b" stroke-width="2.4"/><path fill="#e27849" d="M54 14v21l5-5 5 3V13z"/>',
 neuq:'<path fill="#dc7855" d="M8 31 43 9 78 31v37H8z"/><path fill="#fffdf1" d="M17 15h52v41H17z"/><path d="M26 25h29m-29 8h20" stroke="#e79962" stroke-width="3"/><path fill="#f2ab72" d="m8 31 35 20 35-20v37H8z"/><path fill="#f6c796" d="m8 68 35-23 35 23"/><circle cx="60" cy="49" r="11" fill="#d65a3d"/><path d="m54 49 5 5 7-10" stroke="white" stroke-width="3" fill="none"/>'
 };
 return `<svg width="59" height="59" aria-hidden="true" viewBox="0 0 84 84">${drawing[type]||drawing.cc}</svg>`;
}
