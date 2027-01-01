// Artwork copied from the approved PTE Student Studio design. Static strings only: never put user text in here.
export const icons = {
 send:'<path d="M12 20V4M5 11l7-7 7 7"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
 home:'<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-8H9v8H5a2 2 0 0 1-2-2z"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/>',
 pen:'<path d="m16 3 5 5L8 21H3v-5zM13 6l5 5"/>',
 book:'<path d="M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1zM12 5v15"/>',
 headphones:'<path d="M3 14v-3a9 9 0 0 1 18 0v3"/><rect x="3" y="12" width="4" height="9" rx="2"/><rect x="17" y="12" width="4" height="9" rx="2"/>',
 mock:'<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h4"/>',
 chart:'<path d="M3 3v18h18M7 16v-4M12 16V8M17 16V5"/>',
 play:'<path d="m9 5 11 7-11 7z"/>',
 pause:'<path d="M8 5v14M16 5v14"/>',
 video:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/>',
 folder:'<path d="M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 8V5a2 2 0 0 1 2-2h12M16 11h6v5h-6a2.5 2.5 0 0 1 0-5z"/>',
 sparkles:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5zM20 2v4M18 4h4"/>',
 settings:'<path d="m10 2-1 3-3 1-3-1-2 4 3 2v3l-2 2 2 4 3-1 3 1 1 3h4l1-3 3-1 3 1 2-4-3-2v-3l2-2-2-4-3 1-3-1-1-3z" transform="translate(-1 -1) scale(.96)"/><circle cx="12" cy="12" r="3"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4M12 17h.01"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 flame:'<path d="M12 2c1 7 7 7 7 13a7 7 0 1 1-14 0c0-4 3-6 4-8 0 3 1 3 2 4 2-3 2-6 1-9z"/>',
 bookmark:'<path d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v18l-7-5-7 5z"/>',
 back:'<path d="m14 5-7 7 7 7"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/>',
 expand:'<path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"/>',
 more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 document:'<path d="M14 2H5v20h14V7zM14 2v5h5M8 12h8M8 16h6"/>',
 trophy:'<path d="M8 3h8v8a4 4 0 0 1-8 0zM8 5H3v3a5 5 0 0 0 5 5M16 5h5v3a5 5 0 0 1-5 5M12 15v6M8 21h8"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 shield:'<path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6zM8 12l3 3 5-6"/>',
 stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>'
};
export type IconName = keyof typeof icons;

export const creatures=['Kitten','Puppy','Bunny','Panda','Fox','Frog','Tiger','Koala','Lion','Bear','Apple','Peach','Pear','Orange','Avocado','Strawberry','Star','Planet','Cloud','Toast']
/** Picture characters, in /studio/faces. Their saved number starts after the 120 drawn ones, so nobody's saved character changes. */
export const faces=['Leopard','Peacock','Monkey','Deer','Cat','Dog','Tiger','Panda','Koala','Lion','Sloth bear','Red panda']
export const DRAWN=120
/** The skill team, in /studio/team. `task` is the practice that trains the skill. */
export const team=[['squirrel','Words','rw-fill-in-the-blanks'],['parrot','Sounds','repeat-sentence'],['otter','Flow','read-aloud'],['hare','Ears and spelling','write-from-dictation'],['elephant','Notes','retell-lecture'],['owl','Fast reading','reading-mcq-single'],['fox','Writing steps','write-essay']] as const
const coaches: Record<string,(typeof team)[number][0]>={'describe-image':'otter','respond-to-situation':'otter','answer-short-question':'squirrel','fill-in-the-blanks':'squirrel','reading-mcq-multiple':'owl','reorder-paragraphs':'owl','summarize-written-text':'fox','listening-fill-in-the-blanks':'hare','highlight-incorrect-words':'hare','select-missing-word':'hare'}
export const coachOf=(task:string)=>team.find(t=>t[2]===task)?.[0]??coaches[task]??'elephant'
export const looks=['Classic','Royal','Bookworm','Music','Blossom','Party']
/** Inner SVG of character n (0-119), viewBox 0 0 100 100. */
export function portrait(n: number): string{
 const i=n%20,j=Math.floor(n/20),ink='#212044'
 const bg=['#85ecff','#ffaff1','#9cf6cb','#ffe579','#c6adff','#ffb398'][(i+j)%6]
 const coat=['#ffc858','#fff0bb','#fff7f6','#fff','#ff8343','#6ceb88','#ffa52f','#b7c5eb','#ffce50','#d2895d','#ff5f76','#ff9b8d','#d6ec55','#ffa328','#b0e657','#ff5368','#ffe243','#9f93ff','#fff','#ffe0a7'][i]
 const oval=(x:number,y:number,w:number,h:number,c:string)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`
 const path=(d:string,c='none')=>`<path d="${d}" fill="${c}"/>`
 const both=(a:string)=>a+'<g transform="translate(100 0) scale(-1 1)">'+a+'</g>'
 let shape=oval(50,55,34,31,coat), details=''
 if(i<10){
 const ears=[path('M17 54L16 20Q18 14 41 33Z',coat),oval(21,46,13,23,'#b66a47'),oval(34,28,10,23,coat),oval(24,32,13,13,ink),path('M19 49L11 14L43 32Z',coat),oval(31,34,15,14,coat),oval(25,33,12,12,coat),oval(21,43,16,17,coat),oval(23,32,11,11,coat),oval(25,33,13,13,coat)]
 shape=(i===8?path('M50 9L62 17L79 16L83 30L96 44L90 59L90 73L72 78L62 93L47 88L31 93L22 81L7 76L10 58L3 46L15 33L19 18L35 19Z','#f77c32'):'')+both(ears[i])+shape
 if(i===3)details=both(oval(34,53,10,12,'#777698'))
 if(i===4)details=path('M18 56Q35 52 50 69Q66 52 82 56Q76 85 50 85Q23 85 18 56','#fff')
 if(i===6)details=path('M44 26L50 41L56 26M17 49L27 53L17 57M83 49L73 53L83 57',ink)
 if(i===0)details=both(path('M21 63L12 60M22 67L12 69'))
 if(i===7)details=oval(50,58,5,7,ink)
 }
 if(i>=10&&i<=15){
 if(i===12||i===14)shape=path('M50 17C72 17 62 28 80 53Q95 86 50 88Q5 86 20 53C38 26 28 17 50 17Z',coat)
 if(i===14)details=oval(50,74,10,10,'#b86a39')
 else details=path('M50 29Q42 8 67 12Q66 30 50 29','#22c779')
 if(i===15)shape=path('M50 89Q-17 25 50 26Q117 25 50 89Z',coat)
 if(i===11)details+=path('M49 29Q64 39 58 44')
 }
 if(i===16)shape=path('M50 11L64 36L94 41L73 61L77 89L50 76L23 89L27 61L6 41L36 36Z',coat)
 if(i===17)details=path('M18 50C-18 58 22 96 89 60Q99 51 82 52Q85 64 51 71Q12 75 18 50','#ffd15c')
 if(i===18)shape=path('M25 79C-1 80 2 44 20 45Q21 20 42 25Q62 9 76 39C101 38 100 82 73 79Z',coat)
 if(i===19)shape=path('M19 45C-9 12 110 10 81 45V81Q50 90 19 81Z',coat)
 let accessory=['',path('M31 31L25 12L42 21L50 5L58 21L75 12L69 31Z','#ffda29'),both(oval(34,53,12,11,'none'))+path('M46 53H54'),path('M14 54C11 6 87 6 86 54')+both(oval(16,55,7,13,'#736aff')),both('').concat(oval(68,26,8,14,'#ff54b9'),oval(68,26,14,8,'#ff54b9'),oval(68,26,5,5,'#ffec43')),path('M27 32L39 4L53 29Z','#52e7ff')+oval(39,7,5,5,'#ff6496')][j]
 return `<circle cx="50" cy="50" r="50" fill="${bg}"/><g stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${shape+details}${both(oval(34,53,3,4,ink)+oval(33,51,1.5,1.5,'white').replace('<ellipse','<ellipse stroke="none"')+oval(28,64,6,3,'#ff85a3').replace('<ellipse','<ellipse stroke="none"'))}${path(j===5?'M44 61H56Q50 74 44 61Z':'M44 61Q50 68 56 61',j===5?'#ff7098':'none')+accessory}</g>`
}
/** Inner SVG of prize i (0-6), viewBox 0 0 64 64. */
export function award(i: number): string{
 const art=[
 '<path fill="#ff632c" d="M30 4Q55 16 53 39C52 68 6 64 10 33L18 19L22 30Q32 24 30 4Z"/><path fill="#ffdf32" d="M31 32Q50 49 32 56Q16 50 31 32Z"/>',
 '<path fill="#74ed8d" d="M32 47Q4 44 5 15Q32 15 32 39Q33 9 59 10Q59 37 32 40"/><path d="M32 36V57" stroke="#225747"/>',
 '<rect x="21" y="5" width="22" height="36" rx="11" fill="#ff72bb"/><path d="M13 30A19 19 0 0 0 51 30M32 49V59M22 59H42M22 18H30M22 26H30" fill="none"/>',
 '<path fill="#ae8cff" d="M8 55L12 39L44 7Q58 6 57 20L25 52Z"/><path fill="#ffd943" d="M12 39L25 52L8 55ZM38 13L51 26L57 20Q58 5 44 7Z"/>',
 '<path fill="#6379ff" d="M9 4H26L32 21L39 4H55L42 32H23Z"/><circle cx="32" cy="38" r="21" fill="#ffce29"/><path fill="white" d="M32 24L36 33L46 34L39 41L41 51L32 46L23 51L25 41L18 34L28 33Z"/>',
 '<path fill="#ffb02c" d="M18 15H4Q4 35 23 34M46 15H60Q60 35 41 34M29 34V51H18V58H46V51H35V34Z"/><path fill="#ffe64a" d="M14 7H50Q50 42 32 42Q14 42 14 7Z"/><path d="M24 17V24" stroke="white"/>',
 '<path fill="#ffdd32" d="M32 3L40 21L61 24L46 39L50 59L32 49L14 59L18 39L3 24L24 21Z"/><path d="M25 32V35M39 32V35" />']
 return '<g stroke="#25214d" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">'+art[i]+'</g>'
}

export const livePip = ` <g stroke="#101c38" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
 <path d="M38 86L32 94H49L51 85M68 84L66 94H84L77 84" fill="#ff9a13"/>
 <ellipse cx="56" cy="64" rx="36" ry="26" fill="#172c50"/>
 <ellipse cx="57" cy="70" rx="24" ry="19" fill="#fff6d6"/>
 <path class="wing" d="M80 67Q93 28 110 28L106 41Q119 32 114 47Q106 71 80 74" fill="#172c50"/>
 <g class="head"><circle cx="55" cy="42" r="34" fill="#172c50"/>
 <path d="M26 48Q28 17 55 36Q86 14 85 50Q83 71 55 73Q23 70 26 48" fill="#fff5cd" stroke="none"/>
 <path d="M18 48C16 -10 97 -10 93 48" fill="none" stroke="#ff7f1a" stroke-width="7"/>
 <g fill="#ff8618"><rect x="12" y="36" width="15" height="24" rx="7"/><rect x="85" y="36" width="15" height="24" rx="7"/><path d="M47 53L56 49L66 53L56 62Z"/></g>
 <g class="eyes"><ellipse cx="40" cy="45" rx="3" ry="5"/><ellipse cx="71" cy="45" rx="3" ry="5"/></g>
 <path d="M33 56h6m33 0h6" stroke="#ff8e91" stroke-width="5"/></g></g>`;
