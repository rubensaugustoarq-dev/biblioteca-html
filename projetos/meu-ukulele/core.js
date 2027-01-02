export const STORAGE_KEY = 'meu-ukulele:v1';
export const PRESETS = [
  { id:'baixo-4', name:'Primeiros passos · 4 tempos', beats:4, steps:['D','-','D','-','D','-','D','-'] },
  { id:'alternada-4', name:'Baixo e cima · 4 tempos', beats:4, steps:['D','U','D','U','D','U','D','U'] },
  { id:'baixo-3', name:'Primeiros passos · 3 tempos', beats:3, steps:['D','-','D','-','D','-'] },
  { id:'pop-4', name:'Batida do print · ↓ ↓↑ ↑↓↑', beats:4, steps:['D','-','D','U','-','U','D','U'] }
];
// Strings from left to right: G C E A. Fingers: 1 index, 2 middle, 3 ring, 4 little.
export const CHORDS = {
  C:{name:'Dó maior',shape:[0,0,0,3],fingers:[0,0,0,3]},
  D:{name:'Ré maior',shape:[2,2,2,0],fingers:[1,2,3,0]},
  E:{name:'Mi maior',shape:[4,4,4,2],fingers:[3,3,3,1],alt:{shape:[1,4,0,2],fingers:[1,4,0,2]}},
  F:{name:'Fá maior',shape:[2,0,1,0],fingers:[2,0,1,0]},
  G:{name:'Sol maior',shape:[0,2,3,2],fingers:[0,1,3,2]},
  A:{name:'Lá maior',shape:[2,1,0,0],fingers:[2,1,0,0]},
  B:{name:'Si maior',shape:[4,3,2,2],fingers:[4,3,2,1]},
  Cm:{name:'Dó menor',shape:[0,3,3,3],fingers:[0,1,2,3]},
  Dm:{name:'Ré menor',shape:[2,2,1,0],fingers:[2,3,1,0]},
  Em:{name:'Mi menor',shape:[0,4,3,2],fingers:[0,3,2,1]},
  Fm:{name:'Fá menor',shape:[1,0,1,3],fingers:[1,0,2,4]},
  Gm:{name:'Sol menor',shape:[0,2,3,1],fingers:[0,2,3,1]},
  Am:{name:'Lá menor',shape:[2,0,0,0],fingers:[2,0,0,0]},
  Bm:{name:'Si menor',shape:[4,2,2,2],fingers:[4,1,1,1]},
  C7:{name:'Dó com sétima',shape:[0,0,0,1],fingers:[0,0,0,1]},
  D7:{name:'Ré com sétima',shape:[2,0,2,0],fingers:[1,0,2,0]},
  E7:{name:'Mi com sétima',shape:[1,2,0,2],fingers:[1,2,0,3]},
  F7:{name:'Fá com sétima',shape:[2,3,1,0],fingers:[2,3,1,0]},
  G7:{name:'Sol com sétima',shape:[0,2,1,2],fingers:[0,2,1,3]},
  A7:{name:'Lá com sétima',shape:[0,1,0,0],fingers:[0,1,0,0]},
  B7:{name:'Si com sétima',shape:[2,3,2,2],fingers:[1,3,1,1]},
  Cmaj7:{name:'Dó com sétima maior',shape:[0,0,0,2],fingers:[0,0,0,2]},
  Dmaj7:{name:'Ré com sétima maior',shape:[2,2,2,4],fingers:[1,1,1,4]},
  Emaj7:{name:'Mi com sétima maior',shape:[1,3,0,2],fingers:[1,3,0,2]},
  Fmaj7:{name:'Fá com sétima maior',shape:[2,4,1,3],fingers:[2,4,1,3]},
  Gmaj7:{name:'Sol com sétima maior',shape:[0,2,2,2],fingers:[0,1,2,3]},
  Amaj7:{name:'Lá com sétima maior',shape:[1,1,0,0],fingers:[1,2,0,0]},
  Bmaj7:{name:'Si com sétima maior',shape:[3,3,2,2],fingers:[2,2,1,1]},
  Cm7:{name:'Dó menor com sétima',shape:[3,3,3,3],fingers:[1,2,3,4]},
  Dm7:{name:'Ré menor com sétima',shape:[2,2,1,3],fingers:[3,2,1,4]},
  Em7:{name:'Mi menor com sétima',shape:[0,2,0,2],fingers:[0,1,0,2]},
  Fm7:{name:'Fá menor com sétima',shape:[1,3,1,3],fingers:[1,3,2,4]},
  Gm7:{name:'Sol menor com sétima',shape:[0,2,1,1],fingers:[0,3,1,2]},
  Am7:{name:'Lá menor com sétima',shape:[0,0,0,0],fingers:[0,0,0,0]},
  Bm7:{name:'Si menor com sétima',shape:[2,2,2,2],fingers:[1,2,3,4]},
  F9:{name:'Fá com nona · Fadd9',shape:[0,0,1,0],fingers:[0,0,1,0]}
};
export const CHORD_GROUPS = [
  {title:'Maiores',chords:['C','D','E','F','G','A','B']},
  {title:'Menores',chords:['Cm','Dm','Em','Fm','Gm','Am','Bm']},
  {title:'Com sétima',chords:['C7','D7','E7','F7','G7','A7','B7']},
  {title:'Com sétima maior',chords:['Cmaj7','Dmaj7','Emaj7','Fmaj7','Gmaj7','Amaj7','Bmaj7']},
  {title:'Menores com sétima',chords:['Cm7','Dm7','Em7','Fm7','Gm7','Am7','Bm7']}
];
export const STATUS = {aprender:'A aprender',estudando:'Em estudo',pronta:'Pronta para tocar'};
export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const clampBpm = value => Math.min(180,Math.max(30,Math.round(Number(value)||60)));
export const safeUrl = value => {
  if (!String(value||'').trim()) return '';
  try {const u=new URL(String(value));return ['https:','http:'].includes(u.protocol)?u.href:'';} catch{return '';}
};
export function initialState(){
  return {version:1,songs:[
    {id:'riptide',title:'Riptide',artist:'Vance Joy',status:'aprender',favorite:false,bpm:60,rhythmId:'',sourceUrl:'https://www.youtube.com/watch?v=4TZuySJlF9w',body:'',notes:'',progress:[false,false,false],updatedAt:'2026-12-28'},
    {id:'parabens-pra-voce',title:'Parabéns pra Você',artist:'Aula do Cifra Club',status:'aprender',favorite:false,bpm:60,rhythmId:'',sourceUrl:'https://www.youtube.com/watch?v=L4W0OrnnqRo',body:'',notes:'',progress:[false,false,false],updatedAt:'2026-12-28'}
  ],patterns:[],prefs:{theme:'dark',sound:true,bpm:60,rhythmId:'baixo-4',font:18,scrollSpeed:20},lastOpenedId:''};
}
const validChord = /^[A-G](?:#|b)?(?:m|maj|min|dim|aug|sus|add|M)?[0-9]*(?:sus[24]|add[0-9]+)?(?:\/[A-G](?:#|b)?)?$/;
export function parseLine(line){
  const matcher=/\[([^\]\n]{1,16})\]/g;
  const chunks=[];let match,position=0,currentChord='';
  while((match=matcher.exec(line))){
    if(!validChord.test(match[1])) continue;
    const text=line.slice(position,match.index);
    if(text || currentChord)chunks.push({chord:currentChord,text});
    currentChord=match[1];position=match.index+match[0].length;
  }
  if(position===0)return [{chord:'',text:line}];
  chunks.push({chord:currentChord,text:line.slice(position)});
  return chunks;
}
export function renderSheet(body){
  return String(body).split('\n').map(line=>{
    const section=line.match(/^\{(?:comment|c|section):\s*(.*?)\}$/);
    if(section)return `<div class="section-label">${escapeHTML(section[1])}</div>`;
    const chunks=parseLine(line);
    if(!chunks.some(c=>c.chord))return `<div class="plain-line">${escapeHTML(line)||'&nbsp;'}</div>`;
    return '<div class="lyric-line">'+chunks.map(c=>`<span class="lyric-chunk">${c.chord?`<button class="chord-token" data-chord="${escapeHTML(c.chord)}" aria-label="Ver acorde ${escapeHTML(c.chord)}">${escapeHTML(c.chord)}</button>`:'<span class="chord-token" aria-hidden="true">&nbsp;</span>'}<span class="syllable">${escapeHTML(c.text)||'\u00a0'}</span></span>`).join('')+'</div>';
  }).join('');
}
export function extractChords(body){return [...new Set(String(body).split('\n').flatMap(parseLine).map(c=>c.chord).filter(Boolean))];}
export function normalizeRhythmGuide(value,body,patternIds){
  const guide=value&&typeof value==='object'?value:{};
  const lines=String(body||'').split('\n');const seen=new Set();
  const positive=(n,max)=>Number.isInteger(n)&&n>=1&&n<=max?n:null;
  return {totalCycles:positive(guide.totalCycles,999),lines:(Array.isArray(guide.lines)?guide.lines:[]).slice(0,200).filter(row=>{
    if(!row||!Number.isInteger(row.line)||row.line<0||row.line>=lines.length||!lines[row.line].trim()||seen.has(row.line))return false;
    seen.add(row.line);return true;
  }).map(row=>({line:row.line,startCycle:positive(row.startCycle,999),entryStep:Number.isInteger(row.entryStep)&&row.entryStep>=0&&row.entryStep<8?row.entryStep:null,cycles:positive(row.cycles,99),patternId:patternIds.has(row.patternId)?row.patternId:''})).sort((a,b)=>a.line-b.line)};
}
export function validateBackup(data){
  if(!data||data.version!==1||!Array.isArray(data.songs)||data.songs.length>500||!Array.isArray(data.patterns)||data.patterns.length>100)throw Error('Formato de backup não reconhecido.');
  const ids=new Set();const patterns=data.patterns.map(p=>{
    if(!p||typeof p.id!=='string'||!p.id.startsWith('custom-')||p.id.length>100||ids.has(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>80||![2,3,4].includes(p.beats)||!Array.isArray(p.steps)||p.steps.length!==p.beats*2||p.steps.some(s=>!['D','U','X','-'].includes(s)))throw Error('Uma batida do backup está inválida.');
    ids.add(p.id);return {id:p.id,name:p.name,beats:p.beats,steps:[...p.steps]};
  });
  ids.clear();const patternIds=new Set([...PRESETS,...patterns].map(p=>p.id));
  const songs=data.songs.map(s=>{
    if(!s||typeof s.id!=='string'||!s.id||s.id.length>100||ids.has(s.id)||typeof s.title!=='string'||!s.title.trim()||s.title.length>160||typeof s.body!=='string'||s.body.length>100000)throw Error('Uma música do backup está inválida.');
    ids.add(s.id);return {id:s.id,title:s.title.trim(),artist:String(s.artist||'').slice(0,160),status:Object.hasOwn(STATUS,s.status)?s.status:'aprender',favorite:s.favorite===true,bpm:clampBpm(s.bpm),rhythmId:patternIds.has(s.rhythmId)?s.rhythmId:'',sourceUrl:safeUrl(s.sourceUrl),body:s.body,notes:String(s.notes||'').slice(0,10000),progress:[0,1,2].map(i=>s.progress?.[i]===true),rhythmGuide:normalizeRhythmGuide(s.rhythmGuide,s.body,patternIds),updatedAt:String(s.updatedAt||'').slice(0,40)};
  });
  const prefs=data.prefs||{};
  return {version:1,songs,patterns,prefs:{theme:prefs.theme==='light'?'light':'dark',sound:prefs.sound!==false,bpm:clampBpm(prefs.bpm),rhythmId:patternIds.has(prefs.rhythmId)?prefs.rhythmId:'baixo-4',font:Math.min(28,Math.max(14,Number(prefs.font)||18)),scrollSpeed:20},lastOpenedId:typeof data.lastOpenedId==='string'&&ids.has(data.lastOpenedId)?data.lastOpenedId:''};
}
export function mergeBackup(current,incoming){
  const songs=new Map(current.songs.map(s=>[s.id,s]));incoming.songs.forEach(s=>songs.set(s.id,s));
  const patterns=new Map(current.patterns.map(p=>[p.id,p]));incoming.patterns.forEach(p=>patterns.set(p.id,p));
  if(songs.size>500||patterns.size>100)throw Error('O limite é de 500 músicas e 100 batidas.');
  return validateBackup({...current,songs:[...songs.values()],patterns:[...patterns.values()]});
}

// Personal sheet data travels in the URL fragment; no repertoire content is fetched.
export function validateSharedSheet(data){
  const s=data?.song;
  if(data?.type!=='ukulele-sheet'||data.version!==1||!s||typeof s.id!=='string'||!s.id||s.id.length>100||typeof s.title!=='string'||!s.title.trim()||s.title.length>160||typeof s.body!=='string'||!s.body.trim()||s.body.length>100000)throw Error('Cifra recebida inválida.');
  return {id:s.id,title:s.title.trim(),artist:typeof s.artist==='string'?s.artist.slice(0,160):'',body:s.body,sourceUrl:safeUrl(s.sourceUrl),notes:typeof s.notes==='string'?s.notes.slice(0,10000):'',rhythmId:typeof s.rhythmId==='string'?s.rhythmId.slice(0,100):''};
}
export function decodeSharedSheet(encoded){
  if(typeof encoded!=='string'||encoded.length>24000||!encoded.length||!/^[A-Za-z0-9_-]+$/.test(encoded))throw Error('Link de cifra inválido.');
  const normalized=encoded.replace(/-/g,'+').replace(/_/g,'/');
  const binary=atob(normalized+'='.repeat((4-normalized.length%4)%4));
  const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
  return validateSharedSheet(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
export function applySharedSheet(current,sheet){
  const previous=current.songs.find(s=>s.id===sheet.id);
  if(!previous&&current.songs.length>=500)throw Error('O repertório atingiu o limite de músicas.');
  const patternIds=new Set([...PRESETS,...current.patterns].map(p=>p.id));
  const song={...(previous||{id:sheet.id,status:'aprender',favorite:false,bpm:60,rhythmId:'',progress:[false,false,false]}),title:sheet.title,artist:sheet.artist||previous?.artist||'',sourceUrl:sheet.sourceUrl||previous?.sourceUrl||'',body:sheet.body,notes:previous?.notes||sheet.notes,rhythmId:patternIds.has(sheet.rhythmId)?sheet.rhythmId:(previous?.rhythmId||''),rhythmGuide:normalizeRhythmGuide(previous?.body===sheet.body?previous.rhythmGuide:null,sheet.body,patternIds),updatedAt:new Date().toISOString()};
  return {...current,songs:previous?current.songs.map(s=>s.id===song.id?song:s):[song,...current.songs],lastOpenedId:song.id};
}
