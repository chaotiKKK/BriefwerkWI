const paths={
mail:'M3 5h18v14H3z M3 6l9 7 9-7 M3 19l6-8m12 8-6-8',
scan:'M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3M3 16v3q0 2 2 2h3m8 0h3q2 0 2-2v-3 M7 8h10M3 12h18M7 16h10',
home:'M3 10l9-7 9 7v11h-7v-7h-4v7H3z',
doc:'M5 3h9l5 5v13H5z M13 3v6h6M9 13h6m-6 4h5',
files:'M2 6q0-2 2-2h6l2 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z M2 10h20',
person:'M4 21q0-7 8-7t8 7M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
pen:'M4 20l5-1L21 7l-4-4L5 15z M14 6l4 4M13 21h8',
arrow:'M9 6l6 6-6 6',back:'M19 12H5m7-7-7 7 7 7',plus:'M4 12h16M12 4v16',check:'M4 12l5 5L20 6',
send:'M3 4l18 8-18 8 3-8z M6 12h15',down:'M12 3v13m-5-5 5 5 5-5M4 18v3h16v-3',
up:'M12 17V3m-5 5 5-5 5 5M4 15v6h16v-6',
clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
bank:'M2 8l10-5 10 5zM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20',
book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
paint:'M12 3a9 9 0 0 0 0 18h1a2 2 0 0 0 1-4q-2-3 2-3h2c6 0 3-11-6-11z M7 10h.2m3-3h.2m5 1h.2M6 14h.2',
lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
camera:'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
undo:'M4 4v6h6M4 10a8 8 0 1 1 1 7',
close:'M5 5l14 14m0-14L5 19',
phone:'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.8.4 3.6 1.2 4.3a2 2 0 0 1-.4 2.2L9 11.1a16 16 0 0 0 6 6l.9-1a2 2 0 0 1 2.2-.4c.7.8 2.5 1.1 4.3 1.2a2 2 0 0 1 1.7 2z'};
function icon(key,w=22){return `<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`}
function skyline(){
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 return `<svg class="skyline" aria-hidden="true" viewBox="0 0 348 120" preserveAspectRatio="xMidYMax meet">
 <circle fill="var(--sun)" cx="273" cy="43" r="30"/>
 <g fill="none" stroke="var(--sky)" stroke-width="1.4" stroke-linecap="round"><path d="M56 23q6 0 9 5 3-6 10-5 M91 13q4 0 6 4 3-5 7-4M224 27q4 0 6 4 3-5 8-4"/></g>
 <path fill="var(--sky)" opacity=".26" d="M0 75Q67 31 130 60T246 56T348 62V105H0Z"/>
 <path fill="var(--sky)" opacity=".4" d="M0 65Q55 92 100 76T177 69T275 76T348 61V105H0Z"/>
 <g fill="var(--deep)" stroke="var(--sky)" stroke-width="1.35" stroke-linejoin="round">
 ${[20,34,48,62,76].map((x,i)=>`<path d="M${x} 98v-${i===2?54:39}l6-${i===2?40:26} 6 ${i===2?40:26}V98zM${x} ${i===2?46:61}h12m-8 6v11m4-11v11"/>`).join('')}
 <path d="M12 99v-17l17-9 20 9 14-9 23 12v15M86 100V74h216v26 M166 69q2-29 28-29t28 29 M191 40v-6h6v6M194 34v-6"/>
 <path d="M141 100V68l53-21 53 21v32M134 69l60-25 60 25zM139 72h110"/>
 <path stroke-width="3.7" d="${repeat(6,i=>'M'+(148+i*18.4)+' 75v22')}"/>
 <path d="M157 66l37-15 37 15z M84 79h56m109 0h56 ${repeat(4,i=>'M'+(93+12*i)+' 98v-11a3 3 0 0 1 6 0v11')} ${repeat(4,i=>'M'+(254+12*i)+' 98v-11a3 3 0 0 1 6 0v11')}"/>
 <path d="M7 100h334M133 103h122M126 107h136M40 107h56m181-2h32M173 113h52"/>
 ${[10,91,289,309,332].map((x,i)=>`<path d="M${x} 100V87m0 4q-15-1-5-17 5-12 10 0 10 16-5 17z"/>`).join('')}
 </g></svg>`
}