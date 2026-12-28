import {escapeHTML as esc,renderSheet,parseLine,normalizeRhythmGuide} from './core.js?v=1.2.0';

export const arrowFor=step=>({D:'↓',U:'↑',X:'×','-':'·'}[step]||'·');
function arrowGlyph(step){
  if(step!=='D'&&step!=='U')return arrowFor(step);
  return `<svg class="strum-arrow" viewBox="0 0 28 48" aria-hidden="true"><path fill="currentColor" ${step==='U'?'transform="rotate(180 14 24)"':''} d="M11 2h6v28h9L14 46 2 30h9z"/></svg>`;
}
export function verseRows(body){
  return String(body||'').split('\n').map((text,line)=>({line,text,plain:parseLine(text).map(c=>c.text).join('')})).filter(row=>row.text.trim()&&!/^\{(?:comment|c|section):/.test(row.text)&&row.plain.trim()&&!/^(?:[A-G](?:#|b)?(?:m|maj|min|dim|aug|sus|add)?\d*\s*)+$/.test(row.plain));
}
export function rhythmStrip(pattern,{totalCycles=null,hasChanges=false,compact=false,editable=true}={}){
  if(!pattern)return `<section class="song-rhythm-strip rhythm-unset"><div><span class="eyebrow">BATIDA ACIMA DA CIFRA</span><p>Escolha a batida que você usa nesta música.</p></div>${editable?'<button class="button small" data-action="rhythm-guide">Escolher batida</button>':''}</section>`;
  const attacks=pattern.steps.filter(s=>s!=='-').length;
  const total=totalCycles?`${totalCycles} ciclos${hasChanges?' · batidas variáveis':` · ${totalCycles*pattern.beats} tempos · ${totalCycles*attacks} toques`}`:'Total de repetições a marcar';
  return `<section class="song-rhythm-strip ${compact?'compact-strip':''}" data-rhythm-strip="${esc(pattern.id)}"><div class="rhythm-strip-heading"><div><span class="eyebrow">${compact?'MUDANÇA DE BATIDA':'BATIDA DA MÚSICA'}</span><h3>${pattern.beats} tempos <span>· ${attacks} toques por ciclo</span></h3></div>${editable?'<button class="button subtle small" data-action="rhythm-guide">Ajustar</button>':''}</div><div class="pattern-steps rhythm-big-steps" style="--steps:${pattern.steps.length}">${pattern.steps.map((s,i)=>`<div class="pattern-step ${s==='-'?'rest':''}" data-step="${i}" data-rhythm-id="${esc(pattern.id)}" aria-label="${i%2?'e':i/2+1}: ${{D:'baixo',U:'cima',X:'abafar','-':'retorno'}[s]}"><span class="arrow">${arrowGlyph(s)}</span><small>${i%2?'e':i/2+1}</small></div>`).join('')}</div><div class="rhythm-strip-footer"><span>${compact?esc(pattern.name):hasChanges?'As mudanças aparecem antes do verso correspondente.':'A mesma batida se repete ao longo da música.'}</span>${!compact?`<span class="rhythm-total">${total}</span><span class="cycle-indicator">Treino: ciclo <b data-cycle-current>–</b></span>`:''}</div></section>`;
}
export function studySheet(song,patterns){
  const ids=new Set(patterns.map(p=>p.id)),guide=normalizeRhythmGuide(song.rhythmGuide,song.body,ids);
  let active=patterns.find(p=>p.id===song.rhythmId),number=0;
  return String(song.body||'').split('\n').map((text,line)=>{
    if(!verseRows(text).length)return renderSheet(text);
    number++;const cue=guide.lines.find(row=>row.line===line);
    const chosen=cue?.patternId?patterns.find(p=>p.id===cue.patternId):null;
    let strip='';if(chosen&&chosen.id!==active?.id){active=chosen;strip=rhythmStrip(active,{compact:true});}
    const labels=[];
    if(cue?.startCycle)labels.push('Ciclo '+cue.startCycle);
    if(cue?.entryStep!=null&&active&&cue.entryStep<active.steps.length)labels.push('Entra no '+(Math.floor(cue.entryStep/2)+1)+(cue.entryStep%2?' e':''));
    if(cue?.cycles)labels.push(cue.cycles+'× a batida');
    return `${strip}<section class="lyric-verse" data-verse-line="${line}">${labels.length?`<button class="verse-entry" data-action="verse-entry" data-line="${line}" aria-label="Marcar entrada do verso ${number}"><span>VERSO ${number}</span><span>${esc(labels.join(' · '))}</span></button>`:''}${renderSheet(text)}</section>`;
  }).join('');
}
