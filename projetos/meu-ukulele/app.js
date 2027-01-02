import {STORAGE_KEY,PRESETS,CHORDS,CHORD_GROUPS,STATUS,escapeHTML as esc,clampBpm,safeUrl,initialState,renderSheet,extractChords,validateBackup,mergeBackup,decodeSharedSheet,applySharedSheet,normalizeRhythmGuide} from './core.js?v=1.4.0';
import {verseRows,studySheet,rhythmStrip,arrowFor} from './rhythm-guide.js?v=1.4.0';

const $ = selector => document.querySelector(selector);
const mobileQuery=matchMedia('(max-width:760px)');
let state=initialState(),storageWarning='';
try{
  const raw=localStorage.getItem(STORAGE_KEY);
  if(raw){try{state=validateBackup(JSON.parse(raw));}catch{localStorage.setItem(STORAGE_KEY+':recovery',raw);storageWarning='O arquivo local anterior foi preservado para recuperação. Importe um backup para continuar.';}}
}catch{storageWarning='O navegador não liberou o armazenamento. Exporte um backup antes de fechar.';}
let filter='all',search='',toastTimer,scrollFrame=0,scrolling=false,lastScroll=0,scrollPosition=0,draftPattern=null,receivedSheet=null;
let audioContext=null,audioUnavailable=false,running=false,starting=false,tickTimer=0,nextTick=0,stepIndex=0,currentCycle=0,scheduleToken=0,taps=[];
const paths={
  repertoire:'<path d="M4 4h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v16h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4z"/><path d="M12 5v16"/>',
  rhythm:'<path d="M5 12v3m4-8v12m6-15v16m4-11v5"/>',
  chords:'<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 4v16m6-16v16M5 9h14M5 15h14"/><circle cx="9" cy="12" r="1"/>',
  music:'<path d="M9 17V5l11-2v12M9 8l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',
  search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/>',
  edit:'<path d="m15 4 5 5M4 20l5-1 12-12a2 2 0 0 0-5-5L4 14z"/>',
  play:'<path d="m9 5 11 7-11 7z"/>',
  external:'<path d="M14 3h7v7m0-7L10 14"/><path d="M10 4H4v16h16v-6"/>'
};
function icon(name){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.music}</svg>`;}
function transportIcon(playing){return `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${playing?'<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>':'<path d="m7 4 14 8-14 8z"/>'}</svg>`;}
function toast(message){clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,5000);}
function persist(){
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));return true;}
  catch{toast('Alteração disponível nesta sessão. Exporte um backup para guardar.');return false;}
}
function route(){
  const hash=location.hash.slice(1);
  if(hash.startsWith('receber/'))return {view:'receive',payload:hash.slice(8)};
  if(hash.startsWith('musica/')){try{return {view:'song',id:decodeURIComponent(hash.slice(7))};}catch{return {view:'library'};}}
  return {view:hash==='batidas'?'rhythm':hash==='acordes'?'chords':'library'};
}
function currentSong(){const r=route();return r.view==='song'?state.songs.find(s=>s.id===r.id):null;}
function allPatterns(){return [...PRESETS,...state.patterns];}
function settings(){
  const s=currentSong();const owner=s||state.prefs;
  let pattern=allPatterns().find(p=>p.id===owner.rhythmId)||PRESETS[0];
  if(s&&currentCycle>0){const changes=(s.rhythmGuide?.lines||[]).filter(row=>row.patternId&&row.startCycle&&row.startCycle<=currentCycle).sort((a,b)=>a.startCycle-b.startCycle||a.line-b.line);const last=changes.at(-1);if(last)pattern=allPatterns().find(p=>p.id===last.patternId)||pattern;}
  return {bpm:owner.bpm,pattern,rhythmId:owner.rhythmId||''};
}
function setTheme(){document.documentElement.dataset.theme=state.prefs.theme;$('meta[name="theme-color"]').content=state.prefs.theme==='dark'?'#101012':'#f5f5f7';}
function closeMenu(){$('body').classList.remove('menu-open');$('[data-action="menu"]').setAttribute('aria-expanded','false');$('#sidebar').inert=mobileQuery.matches;$('#sidebar').setAttribute('aria-hidden',String(mobileQuery.matches));}
function refreshChrome(){
  const r=route();const sections=[['repertorio','repertoire','Repertório','library'],['batidas','rhythm','Batidas','rhythm'],['acordes','chords','Acordes','chords']];
  const nav=sections.map(([hash,ic,label,view])=>`<a class="nav-item ${(r.view===view||(['song','receive'].includes(r.view)&&view==='library'))?'active':''}" href="#${hash}" ${(r.view===view||(['song','receive'].includes(r.view)&&view==='library'))?'aria-current="page"':''}><span class="nav-icon">${icon(ic)}</span><span>${label}</span>${view==='library'?`<span class="nav-count">${state.songs.length}</span>`:''}</a>`).join('');
  $('#desktop-nav').innerHTML=nav;$('#mobile-nav').innerHTML=nav;
  $('#quick-songs').innerHTML=state.songs.slice(0,8).map((s,i)=>`<a class="quick-song ${r.id===s.id?'active':''}" href="#musica/${encodeURIComponent(s.id)}"><span>${String(i+1).padStart(2,'0')}</span><span>${esc(s.title)}</span></a>`).join('')||'<span class="muted" style="font-size:11px;padding:12px">Adicione sua primeira música.</span>';
  $('#page-label').textContent=r.view==='song'?(currentSong()?.title||'Música'):r.view==='receive'?'Receber cifra':r.view==='rhythm'?'Treinar batidas':r.view==='chords'?'Acordes':'Repertório';
}
function songCards(){
  const query=search.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const songs=state.songs.filter(s=>(filter==='all'||filter==='favorites'&&s.favorite||filter===s.status)&&`${s.title} ${s.artist}`.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(query));
  return songs.map(s=>`<article class="song-card"><a href="#musica/${encodeURIComponent(s.id)}" aria-label="Abrir ${esc(s.title)}"><span class="card-symbol">${icon('music')}</span><h2>${esc(s.title)}</h2><p>${esc(s.artist||'Meu repertório')}</p><div class="card-footer"><span class="tag"><span class="status-dot"></span>${STATUS[s.status]}</span><span>${s.body?'Cifra pessoal salva':s.sourceUrl?'Aula salva':'Anotações pessoais'}</span><span class="open-arrow nav-icon" aria-hidden="true">${icon('external')}</span></div></a><button class="icon-button favorite ${s.favorite?'is-favorite':''}" data-action="favorite" data-id="${esc(s.id)}" aria-label="${s.favorite?'Remover dos':'Adicionar aos'} favoritos: ${esc(s.title)}" aria-pressed="${s.favorite}">${icon('star')}</button></article>`).join('')||'<div class="empty-state"><h3>Nenhuma música por aqui</h3><p>Experimente outra busca ou adicione uma música.</p><button class="button" data-action="new-song">＋ Nova música</button></div>';
}
function library(){
  return `<div class="page"><div class="page-intro"><div><p class="eyebrow">SÓ VOCÊ E SEU UKULELE</p><h1>Meu repertório<span class="muted">.</span></h1><p>Escolha uma música, abra e comece a estudar.</p></div><button class="button primary" data-action="new-song">＋ Nova música</button></div><div class="search-row"><label class="search-box"><span class="nav-icon">${icon('search')}</span><input id="song-search" type="search" placeholder="Buscar uma música…" value="${esc(search)}" aria-label="Buscar no repertório" autocomplete="off"></label><button class="icon-button mobile-add" data-action="new-song" aria-label="Nova música">＋</button><button class="icon-button" data-action="backup" aria-label="Exportar backup" title="Exportar backup">↓</button></div><div class="filters" role="group" aria-label="Filtrar músicas">${[['all','Todas'],['favorites','Favoritas'],['estudando','Em estudo'],['pronta','Prontas']].map(([value,label])=>`<button class="filter-chip ${filter===value?'active':''}" data-filter="${value}" aria-pressed="${filter===value}">${label}</button>`).join('')}</div><div class="song-grid" id="song-grid">${songCards()}</div>${chordChart()}${stringGuide()}<a href="#batidas" class="training-banner"><div><div class="mini-arrows" aria-hidden="true"><span>↓</span><span>↑</span><span>↓</span><span>↑</span></div><h3>Encontre seu ritmo</h3><p>Setas animadas e metrônomo para treinar com calma.</p></div><span class="button">Treinar <span class="nav-icon" aria-hidden="true">${icon('external')}</span></span></a><p class="storage-note"><span class="status-dot"></span><span>Suas edições ficam neste navegador. <button class="backup-link" data-action="help">Backup e acesso no telefone</button></span></p></div>`;
}
function patternSteps(pattern){return `<div class="pattern-steps" style="--steps:${pattern.steps.length}" role="group" aria-label="Batida: ${esc(pattern.name)}">${pattern.steps.map((s,i)=>`<div class="pattern-step ${s==='-'?'rest':''}" data-step="${i}" aria-label="${i%2?'e':(i/2+1)}: ${{D:'baixo',U:'cima',X:'abafar','-':'retorno sem tocar'}[s]}"><span class="arrow">${{D:'↓',U:'↑',X:'×','-':'·'}[s]}</span><small>${i%2?'e':i/2+1}</small></div>`).join('')}</div>`;}
function patternOptions(selected,forSong){return (forSong?'<option value="">Treino livre · 4 tempos</option>':'')+allPatterns().map(p=>`<option value="${esc(p.id)}" ${p.id===selected?'selected':''}>${esc(p.name)}</option>`).join('');}
function practicePanel(large=false){
  const song=currentSong(),s=settings();
  return `<section class="${large?'panel trainer-large':'practice-card'}" aria-label="Metrônomo e batida"><div class="practice-title"><div><p class="eyebrow">NO SEU RITMO</p><h2 style="margin-top:7px">Metrônomo e batida</h2></div><span class="tag">${s.pattern.beats} tempos</span></div><label class="field" style="margin:0">Batida de estudo<select class="rhythm-select" aria-label="Batida de estudo">${patternOptions(s.rhythmId||'baixo-4',Boolean(song))}</select></label><div class="bpm-control"><button class="icon-button" data-action="bpm-down" aria-label="Diminuir 5 BPM">−</button><div class="bpm-number"><span class="bpm-value">${s.bpm}</span><small>BATIDAS / MIN</small></div><button class="icon-button" data-action="bpm-up" aria-label="Aumentar 5 BPM">＋</button></div><input class="bpm-range" type="range" min="30" max="180" value="${s.bpm}" step="1" aria-label="Velocidade do metrônomo em BPM"><div class="bpm-settings"><label><input class="sound-toggle" type="checkbox" ${state.prefs.sound?'checked':''}> Som do metrônomo</label><button class="button subtle small" data-action="tap-tempo" title="Toque repetidamente no ritmo desejado">Marcar pulso</button></div>${song?'':patternSteps(s.pattern)}<div class="legend" ${song?'hidden':''}><span><b>↓</b> Baixo</span><span><b>↑</b> Cima</span><span><b>×</b> Abafar</span><span><b>·</b> Retorno</span></div><button class="button primary full-width start-trainer" data-action="toggle-trainer" aria-pressed="false">${transportIcon(false)} Iniciar metrônomo</button><p class="practice-hint" ${song?'hidden':''}>${song&&!song.rhythmId?'Treino livre para coordenação. Escolha a batida da sua versão e ajuste o BPM seguindo sua aula.':'Acompanhe as setas: ↓ para baixo e ↑ para cima. Nos espaços, a mão volta sem tocar.'}</p>${large?'<div class="divider"></div><button class="button full-width" data-action="new-pattern" aria-label="Criar minha batida">＋ Criar minha batida</button>':''}</section>`;
}
function songPage(song){
  if(!song)return '<div class="page empty-state"><h1>Música não encontrada</h1><p>Ela pode ter sido removida deste navegador.</p><a class="button" href="#repertorio">Abrir repertório</a></div>';
  const chords=extractChords(song.body);
  return `<div class="page"><header class="song-header"><a class="back-link" href="#repertorio">← Meu repertório</a><div class="song-title-row"><div><h1>${esc(song.title)}</h1><p>${esc(song.artist||'Meu ukulele · cifra pessoal')}</p></div><div class="song-actions"><button class="icon-button favorite ${song.favorite?'is-favorite':''}" data-action="favorite" data-id="${esc(song.id)}" aria-label="Favoritar música" aria-pressed="${song.favorite}">${icon('star')}</button><button class="icon-button" data-action="edit-song" aria-label="Editar música">${icon('edit')}</button></div></div><div class="song-tags"><span class="tag"><span class="status-dot"></span>${STATUS[song.status]}</span><span class="tag">Ukulele · G C E A</span>${song.body?'<span class="tag">Sua cifra</span>':'<span class="tag">Adicionar cifra pessoal</span>'}</div></header><div class="song-layout"><div><section class="sheet-card" aria-label="Cifra pessoal"><div class="sheet-toolbar"><span class="muted">CIFRA E ANOTAÇÕES</span><div class="toolbar-group"><button class="icon-button" data-action="font-down" aria-label="Diminuir texto">A−</button><button class="icon-button" data-action="font-up" aria-label="Aumentar texto">A＋</button><button class="icon-button" data-action="scroll" aria-label="Ativar rolagem automática" aria-pressed="false">↕</button><button class="button subtle small" data-action="edit-song">Editar</button></div></div>${songRhythmStrip(song)}<div class="sheet-content" style="--sheet-font:${state.prefs.font}px">${song.body?studySheet(song,allPatterns()):'<div class="empty-state"><span class="empty-icon" aria-hidden="true">♫</span><h3>Sua cifra, do seu jeito</h3><p>Adicione seu texto e coloque os acordes<br>exatamente onde quer tocar.</p><button class="button" data-action="edit-song">＋ Adicionar cifra</button></div>'}</div></section>${song.notes?`<section class="notes-panel"><h3>Minhas anotações</h3><p>${esc(song.notes)}</p></section>`:''}</div><div class="study-tools">${practicePanel()}${song.sourceUrl?`<a class="button lesson-link" href="${esc(safeUrl(song.sourceUrl))}" target="_blank" rel="noopener noreferrer"><span>Abrir aula de referência</span><span class="nav-icon">${icon('external')}</span></a><p class="source-description">A aula abre em outra aba. Volte aqui para acompanhar seu estudo.</p>`:''}<section class="notes-panel"><h3>Meu progresso</h3><div class="practice-progress">${['Conhecer os acordes','Trocar sem interromper o ritmo','Tocar do início ao fim'].map((t,i)=>`<label><input type="checkbox" data-progress="${i}" ${song.progress[i]?'checked':''}>${t}</label>`).join('')}</div></section></div></div></div>`;
}
function songRhythmStrip(song){
  const guide=normalizeRhythmGuide(song.rhythmGuide,song.body,new Set(allPatterns().map(p=>p.id)));
  return rhythmStrip(allPatterns().find(p=>p.id===song.rhythmId),{totalCycles:guide.totalCycles,hasChanges:guide.lines.some(row=>row.patternId&&row.patternId!==song.rhythmId)});
}
function guideEntryOptions(pattern,selected){
  return '<option value="">A marcar</option>'+pattern.steps.map((step,i)=>`<option value="${i}" ${selected===i?'selected':''}>${Math.floor(i/2)+1}${i%2?' e':''} · ${arrowFor(step)}</option>`).join('');
}
function showRhythmGuide(onlyLine=null){
  const song=currentSong();if(!song)return;stopTrainer();stopScroll();
  const guide=normalizeRhythmGuide(song.rhythmGuide,song.body,new Set(allPatterns().map(p=>p.id)));
  const rows=verseRows(song.body).slice(0,200);const selected=Number.isInteger(onlyLine)?rows.filter(row=>row.line===onlyLine):rows;
  $('#aux-dialog').innerHTML=`<form id="rhythm-guide-form"><header class="modal-head"><h2 id="aux-title">Batida e entradas dos versos</h2><button type="button" class="icon-button" data-action="close-aux" aria-label="Fechar marcações">×</button></header><div class="modal-body"><label class="field">Batida principal<select name="globalRhythm" data-guide-global required><option value="">Escolher batida…</option>${patternOptions(song.rhythmId,false)}</select></label><label class="field">Quantos ciclos a música inteira repete?<input name="totalCycles" type="number" min="1" max="999" value="${guide.totalCycles||''}" placeholder="Deixe vazio enquanto não souber"><span class="field-hint">Um ciclo é uma passagem pelo desenho completo das setas. O total só aparece quando você o informar.</span></label><p>Use o ciclo e o tempo para marcar onde começa a cantar. Se a batida for a mesma, deixe “Manter a batida” em todos os versos: o desenho aparecerá uma única vez no topo.</p>${selected.length?selected.map(row=>{
    const cue=guide.lines.find(c=>c.line===row.line)||{};const pattern=allPatterns().find(p=>p.id===(cue.patternId||song.rhythmId))||PRESETS[0];const number=rows.findIndex(r=>r.line===row.line)+1;
    return `<fieldset class="guide-verse-fields" data-guide-line="${row.line}"><legend>Verso ${number}</legend><p>${esc(row.plain)}</p><label class="field">Batida deste verso<select name="versePattern-${row.line}" data-guide-pattern><option value="">Manter a batida</option>${patternOptions(cue.patternId,false)}</select></label><div class="field-row"><label class="field">Começa no ciclo<input name="startCycle-${row.line}" type="number" min="1" max="999" value="${cue.startCycle||''}" placeholder="A marcar"></label><label class="field">Entrada na contagem<select name="entryStep-${row.line}" data-guide-entry>${guideEntryOptions(pattern,cue.entryStep)}</select></label></div><label class="field">Quantas vezes repete a batida neste verso?<input name="cycles-${row.line}" type="number" min="1" max="99" value="${cue.cycles||''}" placeholder="A marcar"></label></fieldset>`;
  }).join(''):'<p>Adicione a cifra para marcar as entradas de cada verso.</p>'}<p>As mudanças de batida começam no início do ciclo marcado. Com ciclo e entrada preenchidos, o verso acende durante o treino. Campos vazios ficam sem estimativa.</p></div><footer class="modal-actions"><button type="button" class="button" data-action="close-aux">Cancelar</button><button type="submit" class="button primary">Salvar marcações</button></footer></form>`;
  const global=$('#rhythm-guide-form [name="globalRhythm"]');global.value=song.rhythmId||'';
  $('#aux-dialog').querySelectorAll('[data-guide-line]').forEach(field=>{const line=Number(field.dataset.guideLine),cue=guide.lines.find(c=>c.line===line);field.querySelector('[data-guide-pattern]').value=cue?.patternId||'';});
  refreshGuideEntries();$('#aux-dialog').showModal();
}
function refreshGuideEntries(){
  const form=$('#rhythm-guide-form');if(!form)return;
  const song=currentSong(),rows=verseRows(song?.body||'');let active=form.elements.globalRhythm.value;
  for(const row of rows){
    const fields=form.querySelector(`[data-guide-line="${row.line}"]`);
    const existing=song?.rhythmGuide?.lines?.find(cue=>cue.line===row.line);
    const change=fields?fields.querySelector('[data-guide-pattern]').value:existing?.patternId;
    if(change)active=change;
    if(fields){const select=fields.querySelector('[data-guide-entry]');const previous=select.value===''?null:Number(select.value);const pattern=allPatterns().find(p=>p.id===active)||PRESETS[0];select.innerHTML=guideEntryOptions(pattern,previous);if(previous==null||previous>=pattern.steps.length)select.value='';}
  }
}
function saveRhythmGuide(form){
  const song=currentSong();if(!song)return;const values=new FormData(form),rhythmId=String(values.get('globalRhythm')||'');
  if(!allPatterns().some(p=>p.id===rhythmId)){toast('Escolha a batida principal.');return;}
  const existing=new Map((song.rhythmGuide?.lines||[]).map(row=>[row.line,row]));
  const number=name=>{const value=String(values.get(name)||'');return value===''?null:Number(value);};
  form.querySelectorAll('[data-guide-line]').forEach(field=>{
    const line=Number(field.dataset.guideLine),row={line,startCycle:number('startCycle-'+line),entryStep:number('entryStep-'+line),cycles:number('cycles-'+line),patternId:String(values.get('versePattern-'+line)||'')};
    if(row.startCycle||row.entryStep!=null||row.cycles||row.patternId)existing.set(line,row);else existing.delete(line);
  });
  song.rhythmId=rhythmId;song.rhythmGuide=normalizeRhythmGuide({totalCycles:number('totalCycles'),lines:[...existing.values()]},song.body,new Set(allPatterns().map(p=>p.id)));
  const saved=persist();$('#aux-dialog').close();render();if(saved)toast('Batida e marcações salvas.');
}
function showTempoDialog(){
  $('#aux-dialog').innerHTML=`<form id="tempo-form"><header class="modal-head"><h2 id="aux-title">Velocidade do metrônomo</h2><button type="button" class="icon-button" data-action="close-aux" aria-label="Fechar">×</button></header><div class="modal-body"><label class="field">Batidas por minuto<input type="number" name="bpm" min="30" max="180" value="${settings().bpm}" required></label></div><footer class="modal-actions"><button type="button" class="button" data-action="close-aux">Cancelar</button><button type="submit" class="button primary">Ajustar BPM</button></footer></form>`;$('#aux-dialog').showModal();
}
function receivePage(encoded){
  try{receivedSheet=decodeSharedSheet(encoded);}catch{receivedSheet=null;return '<div class="page empty-state"><h1>Não foi possível abrir a cifra</h1><p>Confira se o link foi copiado por inteiro. Seu repertório continua salvo.</p><a class="button" href="#repertorio">Voltar ao repertório</a></div>';}
  const previous=state.songs.find(s=>s.id===receivedSheet.id);
  return `<div class="page"><a class="back-link" href="#repertorio">← Meu repertório</a><div class="page-intro"><div><p class="eyebrow">PRONTA PARA SEU REPERTÓRIO</p><h1>${esc(receivedSheet.title)}</h1><p>Confira a cifra e salve para abrir direto no seu telefone.</p></div></div><section class="sheet-card"><div class="sheet-toolbar"><span class="muted">ACORDES ACIMA DO TEXTO</span><button class="button primary" data-action="save-received-sheet">Salvar e abrir música</button></div>${rhythmStrip(allPatterns().find(p=>p.id===receivedSheet.rhythmId),{editable:false})}<div class="sheet-content" style="--sheet-font:${state.prefs.font}px">${studySheet(receivedSheet,allPatterns())}</div></section><section class="notes-panel"><h3>Só neste navegador</h3><p>Ao salvar, a cifra entra no seu repertório pessoal. Suas outras músicas, BPM, favoritos e progresso serão mantidos.${previous?.body&&previous.body!==receivedSheet.body?' A cifra anterior desta música será substituída; uma cópia de recuperação será guardada.':''}</p><button class="button primary full-width" style="margin-top:18px" data-action="save-received-sheet">Salvar e abrir música</button></section></div>`;
}
function saveReceivedSheet(){
  if(!receivedSheet)return;
  try{
    const updated=applySharedSheet(state,receivedSheet);
    localStorage.setItem(STORAGE_KEY+':before-sheet-import',JSON.stringify(state));
    localStorage.setItem(STORAGE_KEY,JSON.stringify(updated));
    const id=receivedSheet.id;state=updated;receivedSheet=null;
    history.replaceState(null,'','#musica/'+encodeURIComponent(id));render();$('#main').focus({preventScroll:true});toast('Cifra salva no seu repertório deste navegador.');
  }catch{toast('Não foi possível salvar neste navegador. O link continua disponível para tentar novamente.');}
}
function rhythmPage(){return `<div class="page"><div class="page-intro"><div><p class="eyebrow">UM POUCO A CADA DIA</p><h1>Treinar batidas<span class="muted">.</span></h1><p>Acompanhe as setas. Deixe o ritmo entrar na mão.</p></div><button class="button" data-action="new-pattern">＋ Minha batida</button></div><div class="trainer-layout">${practicePanel(true)}<aside class="panel trainer-info"><h3>Comece por aqui</h3><ol><li><strong>Abafe as quatro cordas</strong><br>Encoste os dedos da mão esquerda sem apertar contra o braço.</li><li><strong>Comece a 60 BPM</strong><br>Faça uma descida por clique. Conte em voz alta.</li><li><strong>Acompanhe as setas</strong><br>↓ é para baixo, ↑ é para cima. Nos espaços, a mão retorna sem tocar.</li><li><strong>Depois, segure só um acorde</strong><br>Pratique a mesma batida antes de acrescentar as trocas.</li></ol><div class="divider"></div><p class="practice-hint">Os padrões desta área são exercícios básicos de coordenação. Você pode criar e salvar suas próprias batidas.</p><button class="button full-width" data-action="new-pattern">＋ Criar uma batida</button></aside></div></div>`;}
function chordSVG(name,{compact=false,alt=false}={}){
  const chord=CHORDS[name];if(!chord)return '';const c=alt?{...chord,...chord.alt}:chord;
  const g=compact?{w:76,h:98,x:11,dx:18,y:17,dy:19,r:8.5,o:3}:{w:120,h:145,x:27,dx:22,y:28,dy:23,r:9,o:3};
  const x=i=>g.x+i*g.dx,y=fret=>g.y+(fret-.5)*g.dy,end=g.y+4*g.dy;
  const bars=[1,2,3,4].map(f=>{const on=[0,1,2,3].filter(i=>c.fingers[i]===f);return on.length>1?`<path class="barre finger-${f}" d="M${x(on[0])} ${y(c.shape[on[0]])}H${x(on.at(-1))}"/>`:'';}).join('');
  return `<svg class="chord-svg ${compact?'chord-svg-compact':''}" viewBox="0 0 ${g.w} ${g.h}" role="img" aria-label="${esc(c.name)}. Cordas Sol, Dó, Mi e Lá: casas ${c.shape.join(', ')}"><path class="nut" d="M${x(0)} ${g.y}H${x(3)}"/>${[1,2,3,4].map(i=>`<path class="fret" d="M${x(0)} ${g.y+i*g.dy}H${x(3)}"/>`).join('')}${[0,1,2,3].map(i=>`<path class="string" d="M${x(i)} ${g.y}V${end}"/>`).join('')}${bars}${[0,1,2,3].map(i=>`${c.shape[i]?`<circle class="dot finger-${c.fingers[i]}" cx="${x(i)}" cy="${y(c.shape[i])}" r="${g.r}"/><text class="finger finger-text-${c.fingers[i]}" x="${x(i)}" y="${y(c.shape[i])}">${c.fingers[i]}</text>`:`<circle class="open" cx="${x(i)}" cy="${g.y-(compact?9:13)}" r="${g.o}"/>`}${compact?'':`<text class="string-name" x="${x(i)}" y="139">${['G','C','E','A'][i]}</text>`}`).join('')}</svg>`;
}
function fingerLegend(){return `<div class="finger-legend" aria-label="Cores dos dedos">${['Indicador','Médio','Anelar','Mínimo'].map((label,i)=>`<span><i class="finger-chip finger-chip-${i+1}">${i+1}</i>${label}</span>`).join('')}</div>`;}
// The video stays on TikTok: the player only loads after a tap, and the link always works.
const STRING_VIDEO={id:'7544124417585007877',url:'https://www.tiktok.com/@amanda_vannini/video/7544124417585007877',author:'@amanda_vannini'};
function stringGuide(){
  const {url,author}=STRING_VIDEO;
  return `<section class="string-guide" aria-labelledby="strings-title"><div class="string-guide-text"><h2 id="strings-title">Como trocar as cordas</h2><p>Vídeo de 55 segundos de ${author}, no TikTok. Mostra a troca do começo ao fim, da retirada das cordas velhas ao acabamento.</p><div class="string-guide-actions"><button class="button primary" data-action="play-strings"><span class="nav-icon" aria-hidden="true">${icon('play')}</span> Ver aqui</button><a class="button" href="${url}" target="_blank" rel="noopener noreferrer">Abrir no TikTok <span class="nav-icon" aria-hidden="true">${icon('external')}</span></a></div></div><div class="string-video" id="string-video" hidden></div></section>`;
}
function playStringVideo(){
  if(!navigator.onLine){toast('Conecte-se à internet para ver o vídeo.');return;}
  stopTrainer();const box=$('#string-video');box.hidden=false;
  box.innerHTML=`<iframe src="https://www.tiktok.com/player/v1/${STRING_VIDEO.id}?autoplay=1&rel=0" title="Vídeo: como trocar as cordas do ukulele" allow="autoplay; fullscreen; encrypted-media" allowfullscreen></iframe>`;
  box.scrollIntoView({block:'center'});
}
function chordChart(){
  const card=(name,alt=false)=>`<button class="chart-chord" data-chord="${name}" aria-label="Ver acorde ${name}${alt?', outra forma':''}"><strong>${name}${alt?' <small>outra forma</small>':''}</strong>${chordSVG(name,{compact:true,alt})}</button>`;
  return `<section class="chord-chart" aria-labelledby="chart-title"><div class="chart-head"><div><h2 id="chart-title">Acordes do ukulele</h2><p>Toque em um acorde para ver maior.</p></div>${fingerLegend()}</div>${CHORD_GROUPS.map(group=>`<h3>${group.title}</h3><div class="chart-grid">${group.chords.map(name=>card(name)).join('')}${group.chords.filter(name=>CHORDS[name].alt).map(name=>card(name,true)).join('')}</div>`).join('')}<p class="chart-note">Cordas da esquerda para a direita: G, C, E, A. Círculo vazio: corda solta. Números iguais ligados por uma faixa: o mesmo dedo aperta todas essas cordas.</p></section>`;
}
function chordsPage(){return `<div class="page"><div class="page-intro"><div><p class="eyebrow">QUATRO CORDAS, MUITAS POSSIBILIDADES</p><h1>Acordes de ukulele<span class="muted">.</span></h1><p>Afinação padrão G–C–E–A. Diagramas vistos de frente.</p></div></div>${fingerLegend()}<div class="chord-grid">${Object.entries(CHORDS).map(([name,c])=>`<article class="chord-card"><h2>${name}</h2><p>${c.name}</p>${chordSVG(name)}<div class="chord-shape">${c.shape.join(' · ')}</div></article>`).join('')}</div><p class="chord-note">Círculo vazio: corda solta. Os números nos pontos indicam os dedos: 1 indicador, 2 médio, 3 anelar e 4 mínimo. As cordas aparecem da esquerda para a direita como G, C, E e A. Comece por C, Am e F.</p></div>`;}
function render(){
  stopTrainer();stopScroll();closeMenu();const r=route();setTheme();refreshChrome();
  const song=currentSong();if(song&&state.lastOpenedId!==song.id){state.lastOpenedId=song.id;persist();}
  $('#main').innerHTML=r.view==='receive'?receivePage(r.payload):r.view==='song'?songPage(song):r.view==='rhythm'?rhythmPage():r.view==='chords'?chordsPage():library();
  $('#main').scrollTop=0;const hasPlayer=r.view==='rhythm'||r.view==='song'&&Boolean(song);
  $('#main').classList.toggle('has-player',hasPlayer);$('#player-dock').hidden=!hasPlayer;
  if(hasPlayer)renderDock();
  if(song?.body){const sheet=$('.sheet-card'),main=$('#main');main.scrollTop+=sheet.getBoundingClientRect().top-main.getBoundingClientRect().top-12;}
  if(song&&!song.rhythmId)$('.rhythm-select').value='';
}
function renderDock(){
  const s=settings();$('#player-dock').innerHTML=`<div class="dock-icon" aria-hidden="true">♩</div><div class="dock-info"><strong>${esc(currentSong()?.title||'Treino de batida')}</strong><small id="dock-state">Metrônomo pronto · ${s.pattern.beats} tempos</small></div><div class="dock-beats" aria-hidden="true">${Array.from({length:s.pattern.beats},(_,i)=>`<span data-beat="${i}"></span>`).join('')}</div><button class="dock-bpm" data-action="tempo-dialog" aria-label="Ajustar BPM"><span class="bpm-value">${s.bpm}</span> <small>BPM</small></button><button class="dock-play" data-action="toggle-trainer" aria-label="Iniciar metrônomo" aria-pressed="false">${transportIcon(false)}</button>`;
}
function updatePlayUI(){
  const meter=$('.practice-card .practice-title .tag');if(meter)meter.textContent=settings().pattern.beats+' tempos';
  document.querySelectorAll('[data-action="toggle-trainer"]').forEach(el=>{el.setAttribute('aria-pressed',String(running));el.setAttribute('aria-label',running?'Pausar metrônomo':'Iniciar metrônomo');el.innerHTML=transportIcon(running)+(el.classList.contains('dock-play')?'':`<span>${running?'Pausar':'Iniciar'} metrônomo</span>`);});
  if($('#dock-state'))$('#dock-state').textContent=running?'Acompanhe o pulso':`Metrônomo pronto · ${settings().pattern.beats} tempos`;
}
function highlightStep(index){
  const pattern=settings().pattern;
  document.querySelectorAll('[data-step]').forEach(el=>el.classList.toggle('active',Number(el.dataset.step)===index&&(!el.dataset.rhythmId||el.dataset.rhythmId===pattern.id)));
  const beatDots=$('.dock-beats');if(beatDots&&beatDots.children.length!==pattern.beats)beatDots.innerHTML=Array.from({length:pattern.beats},(_,i)=>`<span data-beat="${i}"></span>`).join('');
  const entries=(currentSong()?.rhythmGuide?.lines||[]).filter(row=>row.startCycle&&row.entryStep!=null&&(row.startCycle<currentCycle||row.startCycle===currentCycle&&row.entryStep<=index)).sort((a,b)=>a.startCycle-b.startCycle||a.entryStep-b.entryStep||a.line-b.line);
  const active=index>=0?entries.at(-1)?.line:null;
  document.querySelectorAll('[data-verse-line]').forEach(el=>el.classList.toggle('verse-cue-active',Number(el.dataset.verseLine)===active));
  document.querySelectorAll('[data-beat]').forEach(el=>el.classList.toggle('active',Number(el.dataset.beat)===Math.floor(index/2)));
}
function clickSound(accent){
  if(!state.prefs.sound||!audioContext||audioContext.state!=='running')return;
  const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();const now=audioContext.currentTime;
  oscillator.type='sine';oscillator.frequency.value=accent?1050:760;gain.gain.setValueAtTime(.16,now);gain.gain.exponentialRampToValueAtTime(.001,now+.035);
  oscillator.connect(gain);gain.connect(audioContext.destination);oscillator.start(now);oscillator.stop(now+.04);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
}
function tick(){
  if(!running)return;if(stepIndex===0){currentCycle++;const total=currentSong()?.rhythmGuide?.totalCycles;if(total&&currentCycle>total){stopTrainer();toast('Treino concluído: total de ciclos marcado atingido.');return;}}
  document.querySelectorAll('[data-cycle-current]').forEach(el=>el.textContent=currentCycle);
  const s=settings();highlightStep(stepIndex);if(stepIndex%2===0)clickSound(stepIndex===0);
  stepIndex=(stepIndex+1)%s.pattern.steps.length;nextTick+=30000/s.bpm;
  const now=performance.now();if(nextTick<now-500)nextTick=now+30000/s.bpm;
  tickTimer=setTimeout(tick,Math.max(0,nextTick-now));
}
async function startTrainer(){
  const token=++scheduleToken;starting=true;
  if(state.prefs.sound){try{const Context=window.AudioContext||window.webkitAudioContext;if(!Context)throw Error('unavailable');audioContext=audioContext||new Context();await audioContext.resume();}catch{if(!audioUnavailable){toast('O treino visual está ativo. Este navegador não liberou o som.');audioUnavailable=true;}}}
  if(token!==scheduleToken)return;starting=false;running=true;stepIndex=0;currentCycle=0;nextTick=performance.now();updatePlayUI();tick();
}
function stopTrainer(){running=false;starting=false;scheduleToken++;clearTimeout(tickTimer);highlightStep(-1);currentCycle=0;document.querySelectorAll('[data-cycle-current]').forEach(el=>el.textContent='–');updatePlayUI();}
function toggleTrainer(){if(running||starting)stopTrainer();else void startTrainer();}
function setBpm(value){
  const owner=currentSong()||state.prefs;owner.bpm=clampBpm(value);persist();
  document.querySelectorAll('.bpm-value').forEach(el=>el.textContent=owner.bpm);document.querySelectorAll('.bpm-range').forEach(el=>el.value=owner.bpm);
  if(running||starting){stopTrainer();void startTrainer();}
}
function updatePractice(){const r=route();if(r.view!=='song'&&r.view!=='rhythm')return;stopTrainer();if(r.view==='song'){render();return;}const target=r.view==='song'?$('.practice-card'):$('.trainer-large');target.outerHTML=practicePanel(r.view==='rhythm');if(currentSong()&&!currentSong().rhythmId)$('.rhythm-select').value='';renderDock();}
function stopScroll(){scrolling=false;cancelAnimationFrame(scrollFrame);const button=$('[data-action="scroll"]');if(button)button.setAttribute('aria-pressed','false');}
function autoScroll(now){
  if(!scrolling)return;const main=$('#main');const delta=Math.min(now-lastScroll,100);lastScroll=now;scrollPosition+=delta*state.prefs.scrollSpeed/1000;main.scrollTop=scrollPosition;
  if(main.scrollTop+main.clientHeight>=main.scrollHeight-2){stopScroll();return;}scrollFrame=requestAnimationFrame(autoScroll);
}
function toggleScroll(){if(scrolling){stopScroll();return;}if(!currentSong()?.body){toast('Adicione uma cifra para usar a rolagem.');return;}scrolling=true;lastScroll=performance.now();scrollPosition=$('#main').scrollTop;$('[data-action="scroll"]').setAttribute('aria-pressed','true');scrollFrame=requestAnimationFrame(autoScroll);}
function openEditor(song=null){
  stopTrainer();stopScroll();const s=song||{title:'',artist:'',status:'aprender',sourceUrl:'',body:'',notes:'',bpm:60,rhythmId:''};
  $('#editor').innerHTML=`<form id="song-form" data-id="${esc(song?.id||'')}"><header class="modal-head"><h2 id="editor-title">${song?'Editar música':'Nova música'}</h2><button class="icon-button" type="button" data-action="close-editor" aria-label="Fechar editor">×</button></header><div class="modal-body"><label class="field">Nome da música<input name="title" value="${esc(s.title)}" maxlength="160" required autocomplete="off"></label><div class="field-row"><label class="field">Artista ou referência<input name="artist" value="${esc(s.artist)}" maxlength="160"></label><label class="field">Meu momento<select name="status">${Object.entries(STATUS).map(([key,label])=>`<option value="${key}" ${s.status===key?'selected':''}>${label}</option>`).join('')}</select></label></div><label class="field">Link da aula (opcional)<input name="sourceUrl" type="url" value="${esc(s.sourceUrl)}" placeholder="https://…" maxlength="2000"></label><div class="field-row"><label class="field">BPM para estudar<input name="bpm" type="number" min="30" max="180" value="${s.bpm}" required></label><label class="field">Minha batida<select name="rhythmId">${patternOptions(s.rhythmId,true)}</select></label></div><div class="editor-tools"><label for="song-body">Minha cifra</label><label class="button small" for="import-text">Importar .txt / .cho<input type="file" id="import-text" accept=".txt,.cho,.chordpro,text/plain" hidden></label></div><label class="field"><textarea id="song-body" name="body" rows="8" maxlength="100000" placeholder="Cole ou escreva sua cifra aqui…">${esc(s.body)}</textarea><span class="field-hint">Para colocar o acorde acima do texto, escreva [C] antes da palavra. Linhas com cifras já alinhadas também são preservadas. Insira o seu próprio material.</span></label><label class="field">Anotações pessoais<textarea name="notes" rows="3" maxlength="10000" placeholder="O que quero praticar nesta música…">${esc(s.notes)}</textarea></label></div><footer class="modal-actions">${song?'<button class="button danger" type="button" data-action="delete-song">Excluir</button>':''}<button class="button" type="button" data-action="close-editor">Cancelar</button><button class="button primary" type="submit">Salvar música</button></footer></form>`;
  if(!s.rhythmId)$('#editor select[name="rhythmId"]').value='';$('#editor').showModal();
}
function saveSong(form){
  const data=new FormData(form),old=state.songs.find(s=>s.id===form.dataset.id);const title=String(data.get('title')).trim();
  if(!title){form.elements.title.setCustomValidity('Digite o nome da música.');form.elements.title.reportValidity();return;}
  const url=String(data.get('sourceUrl')||'').trim();if(url&&!safeUrl(url)){toast('Use um link que comece com https:// ou http://.');return;}
  if(!old&&state.songs.length>=500){toast('O limite é de 500 músicas. Exporte um backup antes de reorganizar.');return;}
  const song={id:old?.id||crypto.randomUUID(),title,artist:String(data.get('artist')||'').trim(),status:String(data.get('status')),bpm:clampBpm(data.get('bpm')),rhythmId:String(data.get('rhythmId')||''),sourceUrl:safeUrl(url),body:String(data.get('body')||''),notes:String(data.get('notes')||''),favorite:old?.favorite||false,progress:old?.progress||[false,false,false],rhythmGuide:normalizeRhythmGuide(old?.body===String(data.get('body')||'')?old?.rhythmGuide:null,String(data.get('body')||''),new Set(allPatterns().map(p=>p.id))),updatedAt:new Date().toISOString()};
  if(old)state.songs=state.songs.map(s=>s.id===old.id?song:s);else state.songs.unshift(song);
  const saved=persist();$('#editor').close();const hash='#musica/'+encodeURIComponent(song.id);if(location.hash===hash)render();else location.hash=hash;if(saved)toast('Música salva neste navegador.');
}
function showHelp(){
  $('#aux-dialog').innerHTML=`<header class="modal-head"><h2 id="aux-title">Seu ukulele, sempre à mão</h2><button class="icon-button" data-action="close-aux" aria-label="Fechar ajuda">×</button></header><div class="modal-body"><h3>Abrir e tocar</h3><p>No repertório, toque no nome da música. A tela reúne sua cifra, a batida, o metrônomo e o link da aula. Ajuste o BPM e toque em ▶ para começar.</p><h3>Inserir minha cifra</h3><p>Toque em Editar e cole seu texto. Coloque acordes entre colchetes para exibi-los acima das palavras:</p><div class="code-sample">[C]Minha anotação [F]pessoal</div><p>Toque em um acorde da cifra para consultar seu diagrama, quando disponível.</p><h3>Guardar e levar para outro aparelho</h3><p>Suas músicas e edições ficam neste navegador. Elas não são enviadas ao GitHub e não sincronizam automaticamente. Exporte seu backup e importe-o no outro aparelho. Uma importação adiciona músicas; IDs iguais são atualizados após confirmação.</p><div class="help-actions"><button class="button primary" data-action="backup">↓ Exportar backup</button><button class="button" data-action="import-backup">↑ Importar backup</button></div><h3>No iPhone</h3><p>Abra o link no Safari. Use Compartilhar → Adicionar à Tela de Início. Depois do primeiro acesso com internet, o app e as cifras salvas podem abrir offline. As aulas externas precisam de conexão.</p><h3>Batidas pessoais</h3><p>Em Batidas, toque em Criar minha batida. Toque em cada posição para alternar entre ↓, ↑, × e retorno sem tocar. Ao editar uma música, escolha a batida que você criou.</p><h3>Som e acessibilidade</h3><p>O metrônomo começa após seu toque. Você pode desligar o som e seguir as setas. Use A− e A＋ para ajustar o tamanho da cifra. O treino pausa ao trocar de página ou sair da aba.</p><p class="muted">Meu Ukulele · versão 1.4 · feito para afinação G–C–E–A.</p></div><footer class="modal-actions"><button class="button" data-action="print">Imprimir cifra</button><button class="button primary" data-action="close-aux">Entendi</button></footer>`;
  $('#aux-dialog').showModal();
}
function showChord(name){const chord=CHORDS[name];$('#aux-dialog').innerHTML=`<header class="modal-head"><h2 id="aux-title">${esc(name)}${chord?' · '+chord.name:''}</h2><button class="icon-button" data-action="close-aux" aria-label="Fechar acorde">×</button></header><div class="modal-body">${chord?`${chordSVG(name)}<p style="text-align:center;margin-top:15px">Cordas G–C–E–A: ${chord.shape.join(' · ')}</p>${chord.alt?`<h3 style="text-align:center;margin-top:22px">Outra forma</h3>${chordSVG(name,{alt:true})}<p style="text-align:center;margin-top:15px">Cordas G–C–E–A: ${chord.alt.shape.join(' · ')}</p>`:''}${fingerLegend()}<p style="text-align:center;margin-top:15px">0 = corda solta. Números nos pontos = dedos.</p>`:'<p>Esse acorde está na sua cifra. O dicionário desta versão ainda não inclui seu diagrama.</p>'}</div>`;$('#aux-dialog').showModal();}
function exportBackup(){
  const blob=new Blob([JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='Meu_Ukulele_Backup.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Backup preparado. Guarde o arquivo para importar em outro aparelho.');
}
async function importBackup(file){
  if(!file)return;if(file.size>2_000_000){toast('Use um backup de até 2 MB.');return;}
  try{const incoming=validateBackup(JSON.parse(await file.text()));const overlaps=incoming.songs.filter(s=>state.songs.some(old=>old.id===s.id)).length;
    if(!confirm(`Importar ${incoming.songs.length} música(s) e ${incoming.patterns.length} batida(s)? ${overlaps} música(s) com o mesmo ID serão atualizadas. As demais músicas atuais serão mantidas.`))return;
    const merged=mergeBackup(state,incoming);localStorage.setItem(STORAGE_KEY+':before-import',JSON.stringify(state));state=merged;if(persist())toast('Backup importado. Suas outras músicas foram mantidas.');render();
  }catch{toast('Não foi possível importar. Confira se é um backup válido do Meu Ukulele. Nenhuma música foi alterada.');}
}
function patternEditorSteps(){return draftPattern.steps.map((s,i)=>`<button type="button" data-pattern-step="${i}" aria-label="Posição ${i+1}: ${{D:'baixo',U:'cima',X:'abafar','-':'retorno'}[s]}">${{D:'↓',U:'↑',X:'×','-':'·'}[s]}<small>${i%2?'e':i/2+1}</small></button>`).join('');}
function newPattern(){
  stopTrainer();draftPattern={beats:4,steps:[...PRESETS[0].steps]};$('#aux-dialog').innerHTML=`<form id="pattern-form"><header class="modal-head"><h2 id="aux-title">Minha batida</h2><button type="button" class="icon-button" data-action="close-aux" aria-label="Fechar">×</button></header><div class="modal-body"><label class="field">Nome da batida<input name="name" maxlength="80" placeholder="Ex.: meu treino de hoje" required></label><label class="field">Tempos por compasso<select id="pattern-beats"><option value="2">2 tempos</option><option value="3">3 tempos</option><option value="4" selected>4 tempos</option></select></label><p>Toque em cada posição para alternar o movimento: ↓ baixo, ↑ cima, × abafar e · retorno sem tocar.</p><div class="pattern-editor" id="pattern-editor" style="--steps:8">${patternEditorSteps()}</div><p>As posições com “e” ficam entre os números. O metrônomo marca os números.</p></div><footer class="modal-actions"><button type="button" class="button" data-action="close-aux">Cancelar</button><button class="button primary" type="submit">Salvar batida</button></footer></form>`;$('#aux-dialog').showModal();
}
function savePattern(form){const name=String(new FormData(form).get('name')||'').trim();if(!name){toast('Dê um nome à batida.');return;}if(state.patterns.length>=100){toast('O limite é de 100 batidas pessoais.');return;}const pattern={id:'custom-'+crypto.randomUUID(),name,beats:draftPattern.beats,steps:[...draftPattern.steps]};state.patterns.push(pattern);(currentSong()||state.prefs).rhythmId=pattern.id;const saved=persist();$('#aux-dialog').close();if(route().view==='song'||route().view==='rhythm')updatePractice();if(saved)toast('Batida salva e selecionada para este treino.');}

document.addEventListener('click',event=>{
  const chord=event.target.closest('[data-chord]');if(chord){showChord(chord.dataset.chord);return;}
  const filterButton=event.target.closest('[data-filter]');if(filterButton){filter=filterButton.dataset.filter;document.querySelectorAll('[data-filter]').forEach(el=>{el.classList.toggle('active',el===filterButton);el.setAttribute('aria-pressed',String(el===filterButton));});$('#song-grid').innerHTML=songCards();return;}
  const patternStep=event.target.closest('[data-pattern-step]');if(patternStep&&draftPattern){const i=Number(patternStep.dataset.patternStep),options=['D','U','X','-'];draftPattern.steps[i]=options[(options.indexOf(draftPattern.steps[i])+1)%4];$('#pattern-editor').innerHTML=patternEditorSteps();return;}
  if(event.target.closest('a[href^="#"]'))closeMenu();
  const button=event.target.closest('[data-action]');if(!button)return;
  switch(button.dataset.action){
    case 'menu':{const open=$('body').classList.toggle('menu-open');button.setAttribute('aria-expanded',String(open));$('#sidebar').inert=!open&&mobileQuery.matches;$('#sidebar').setAttribute('aria-hidden',String(!open&&mobileQuery.matches));break;}
    case 'theme':state.prefs.theme=state.prefs.theme==='dark'?'light':'dark';setTheme();persist();break;
    case 'new-song':openEditor();break;
    case 'play-strings':playStringVideo();break;
    case 'edit-song':openEditor(currentSong());break;
    case 'close-editor':$('#editor').close();break;
    case 'close-aux':$('#aux-dialog').close();break;
    case 'help':showHelp();break;
    case 'save-received-sheet':saveReceivedSheet();break;
    case 'backup':exportBackup();break;
    case 'import-backup':$('#import-backup').click();break;
    case 'toggle-trainer':toggleTrainer();break;
    case 'bpm-down':setBpm(settings().bpm-5);break;
    case 'bpm-up':setBpm(settings().bpm+5);break;
    case 'tap-tempo':{const now=performance.now();if(taps.length&&now-taps.at(-1)>2500)taps=[];taps.push(now);taps=taps.slice(-6);if(taps.length>1)setBpm(60000/((taps.at(-1)-taps[0])/(taps.length-1)));break;}
    case 'favorite':{const song=state.songs.find(s=>s.id===button.dataset.id);if(!song)break;song.favorite=!song.favorite;persist();refreshChrome();if(route().view==='library')$('#song-grid').innerHTML=songCards();else{button.classList.toggle('is-favorite',song.favorite);button.setAttribute('aria-pressed',String(song.favorite));}break;}
    case 'font-down':case 'font-up':state.prefs.font=Math.min(28,Math.max(14,state.prefs.font+(button.dataset.action==='font-up'?2:-2)));$('.sheet-content')?.style.setProperty('--sheet-font',state.prefs.font+'px');persist();break;
    case 'scroll':toggleScroll();break;
    case 'new-pattern':newPattern();break;
    case 'rhythm-guide':showRhythmGuide();break;
    case 'verse-entry':showRhythmGuide(Number(button.dataset.line));break;
    case 'tempo-dialog':showTempoDialog();break;
    case 'print':$('#aux-dialog').close();window.print();break;
    case 'delete-song':{const id=$('#song-form')?.dataset.id,song=state.songs.find(s=>s.id===id);if(song&&confirm(`Excluir “${song.title}” deste navegador? Exporte um backup antes se quiser guardá-la.`)){state.songs=state.songs.filter(s=>s.id!==id);if(persist())toast('Música removida deste navegador.');$('#editor').close();location.hash='repertorio';}break;}
  }
});
document.addEventListener('input',event=>{
  if(event.target.id==='song-search'){search=event.target.value;$('#song-grid').innerHTML=songCards();}
  if(event.target.classList.contains('bpm-range'))setBpm(event.target.value);
  if(event.target.name==='title')event.target.setCustomValidity('');
});
document.addEventListener('change',async event=>{
  const target=event.target;
  if(target.classList.contains('rhythm-select')){(currentSong()||state.prefs).rhythmId=target.value;persist();updatePractice();}
  if(target.classList.contains('sound-toggle')){state.prefs.sound=target.checked;persist();if(running){stopTrainer();void startTrainer();}}
  if(target.hasAttribute('data-progress')&&currentSong()){currentSong().progress[Number(target.dataset.progress)]=target.checked;persist();}
  if(target.id==='import-backup'){await importBackup(target.files[0]);target.value='';}
  if(target.id==='import-text'){
    const file=target.files[0];
    if(file){
      if(file.size>100000)toast('Use um texto de até 100 KB.');
      else{try{$('#song-body').value=await file.text();toast('Texto carregado no editor. Toque em Salvar música para guardar.');}catch{toast('Não foi possível ler este arquivo.');}}
    }
    target.value='';
  }
  if(target.hasAttribute('data-guide-pattern')||target.hasAttribute('data-guide-global'))refreshGuideEntries();
  if(target.id==='pattern-beats'&&draftPattern){draftPattern.beats=Number(target.value);draftPattern.steps=Array.from({length:draftPattern.beats*2},(_,i)=>i%2?'-':'D');$('#pattern-editor').style.setProperty('--steps',draftPattern.steps.length);$('#pattern-editor').innerHTML=patternEditorSteps();}
});
document.addEventListener('submit',event=>{if(event.target.id==='rhythm-guide-form'){event.preventDefault();saveRhythmGuide(event.target);}if(event.target.id==='tempo-form'){event.preventDefault();setBpm(new FormData(event.target).get('bpm'));$('#aux-dialog').close();}if(event.target.id==='song-form'){event.preventDefault();saveSong(event.target);}if(event.target.id==='pattern-form'){event.preventDefault();savePattern(event.target);}});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape')closeMenu();
  const input=event.target.closest('input,textarea,select,button,a');
  if(!input&&event.code==='Space'&&!$('#editor').open&&!$('#aux-dialog').open&&!$('#player-dock').hidden){event.preventDefault();toggleTrainer();}
  if(!input&&event.key==='/'&&$('#song-search')){event.preventDefault();$('#song-search').focus();}
});
$('#sidebar-backdrop').addEventListener('click',closeMenu);
$('#main').addEventListener('wheel',stopScroll,{passive:true});$('#main').addEventListener('touchstart',stopScroll,{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopTrainer();stopScroll();}});
window.addEventListener('pagehide',()=>{stopTrainer();stopScroll();});
window.addEventListener('hashchange',render);
mobileQuery.addEventListener('change',closeMenu);
window.addEventListener('storage',event=>{if(event.key===STORAGE_KEY){try{const incoming=validateBackup(JSON.parse(event.newValue));state=incoming;render();toast('Repertório atualizado pela outra aba.');}catch{toast('Uma alteração em outra aba não pôde ser lida.');}}});
render();if(storageWarning)toast(storageWarning);
if('serviceWorker' in navigator&&['https:','http:'].includes(location.protocol)){navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});}
