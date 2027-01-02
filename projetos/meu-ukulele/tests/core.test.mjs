import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState,validateBackup,mergeBackup,parseLine,renderSheet,safeUrl,extractChords,decodeSharedSheet,applySharedSheet,normalizeRhythmGuide,PRESETS,CHORDS,CHORD_GROUPS} from '../core.js';
import {studySheet,rhythmStrip,verseRows} from '../rhythm-guide.js';

test('a cifra mantém o texto e o ponto de entrada de cada acorde',()=>{
  assert.deepEqual(parseLine('Antes [C]depois [Am]fim'),[{chord:'',text:'Antes '},{chord:'C',text:'depois '},{chord:'Am',text:'fim'}]);
  assert.deepEqual(parseLine('[F]'),[{chord:'F',text:''}]);
  assert.deepEqual(parseLine('[Refrão] anotação'),[{chord:'',text:'[Refrão] anotação'}]);
  assert.deepEqual(extractChords('[C]texto [F]pessoal\n[C]novo'),['C','F']);
});
test('texto do usuário não se torna HTML executável',()=>{
  const html=renderSheet('[C]<img src=x onerror=alert(1)>\n{comment: <script>teste</script>}');
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('&lt;img'));
  assert.ok(html.includes('data-chord="C"'));
  assert.equal(safeUrl('javascript:alert(1)'),'');
  assert.equal(safeUrl('data:text/html,x'),'');
});
test('backups inválidos são rejeitados antes de alterar o repertório',()=>{
  const duplicate=initialState();duplicate.songs.push({...duplicate.songs[0]});
  assert.throws(()=>validateBackup(duplicate));
  const invalidPattern=initialState();invalidPattern.patterns=[{id:'custom-a',name:'Teste',beats:3,steps:['D']}];
  assert.throws(()=>validateBackup(invalidPattern));
  const invalidBody=initialState();invalidBody.songs[0].body={html:'bad'};
  assert.throws(()=>validateBackup(invalidBody));
  const unsafe=initialState();unsafe.songs[0].sourceUrl='javascript:alert(1)';
  assert.equal(validateBackup(unsafe).songs[0].sourceUrl,'');
});
test('importação atualiza IDs iguais e preserva outras músicas e preferências',()=>{
  const current=initialState();current.prefs.theme='light';
  const incoming=initialState();incoming.songs=[{...incoming.songs[0],title:'Título atualizado'}];
  incoming.songs.push({...incoming.songs[0],id:'pessoal',title:'Anotação própria'});
  const merged=mergeBackup(current,validateBackup(incoming));
  assert.equal(merged.songs.length,3);
  assert.equal(merged.songs.find(s=>s.id==='riptide').title,'Título atualizado');
  assert.ok(merged.songs.some(s=>s.id==='parabens-pra-voce'));
  assert.equal(merged.prefs.theme,'light');
  assert.equal(current.songs[0].title,'Riptide');
});

test('cifra recebida mantém preferências, progresso e demais músicas',()=>{
  const current=initialState();current.songs[0].bpm=85;current.songs[0].favorite=true;current.songs[0].progress[0]=true;current.songs[0].notes='Anotação anterior';
  const payload={type:'ukulele-sheet',version:1,song:{id:'riptide',title:'Meu trecho de teste',body:'[C]Texto [F9]pessoal',sourceUrl:'javascript:alert(1)'}};
  const encoded=Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sheet=decodeSharedSheet(encoded),result=applySharedSheet(current,sheet);
  assert.equal(sheet.sourceUrl,'');
  assert.equal(result.songs[0].body,'[C]Texto [F9]pessoal');
  assert.equal(result.songs[0].bpm,85);
  assert.equal(result.songs[0].favorite,true);
  assert.equal(result.songs[0].progress[0],true);
  assert.equal(result.songs[0].notes,'Anotação anterior');
  assert.deepEqual(result.songs[1],current.songs[1]);
  assert.equal(current.songs[0].body,'');
});
test('links inválidos e cifras ausentes são recusados',()=>{
  assert.throws(()=>decodeSharedSheet('%%%'));
  assert.throws(()=>decodeSharedSheet(Buffer.from('{}').toString('base64url')));
  assert.throws(()=>decodeSharedSheet(Buffer.from(JSON.stringify({type:'ukulele-sheet',version:1,song:{id:'x',title:'Teste',body:''}})).toString('base64url')));
});

test('a batida principal não se repete antes de versos com o mesmo padrão',()=>{
  const song={body:'[C]Primeiro trecho\n[F]Segundo trecho',rhythmId:'pop-4',rhythmGuide:{lines:[{line:0,patternId:'pop-4'},{line:1,patternId:'pop-4'}]}};
  assert.equal(verseRows(song.body).length,2);
  assert.ok(!studySheet(song,PRESETS).includes('data-rhythm-strip'));
  const strip=rhythmStrip(PRESETS.find(p=>p.id==='pop-4'));
  assert.equal((strip.match(/class="strum-arrow"/g)||[]).length,6);
  assert.ok(!strip.includes('<small>'));
  song.rhythmGuide.lines[1].patternId='baixo-3';
  assert.equal((studySheet(song,PRESETS).match(/data-rhythm-strip/g)||[]).length,1);
});
test('entradas e totais não são estimados e sobrevivem ao backup',()=>{
  const ids=new Set(PRESETS.map(p=>p.id));
  assert.deepEqual(normalizeRhythmGuide(null,'Texto',ids),{totalCycles:null,lines:[]});
  const current=initialState();current.songs[0].body='[C]Primeiro\n[F]Segundo';
  current.songs[0].rhythmGuide={totalCycles:8,lines:[{line:0,startCycle:1,entryStep:0,cycles:2,patternId:''},{line:1,startCycle:3,entryStep:3,cycles:2,patternId:'pop-4'}]};
  const restored=validateBackup(JSON.parse(JSON.stringify(current)));
  assert.deepEqual(restored.songs[0].rhythmGuide,current.songs[0].rhythmGuide);
  const invalid=normalizeRhythmGuide({totalCycles:-1,lines:[{line:99,startCycle:1},{line:0,startCycle:-2,entryStep:99,cycles:1000,patternId:'invalid'}]},current.songs[0].body,ids);
  assert.equal(invalid.totalCycles,null);assert.equal(invalid.lines.length,1);assert.equal(invalid.lines[0].entryStep,null);
});
test('a sequência expressamente recebida pode atualizar a música preservando BPM',()=>{
  const current=initialState();current.songs[0].bpm=75;
  const encoded=Buffer.from(JSON.stringify({type:'ukulele-sheet',version:1,song:{id:'riptide',title:'Trecho de estudo',body:'[C]Texto próprio',rhythmId:'pop-4'}})).toString('base64url');
  const result=applySharedSheet(current,decodeSharedSheet(encoded));
  assert.equal(result.songs[0].rhythmId,'pop-4');assert.equal(result.songs[0].bpm,75);
});
test('todos os diagramas do quadro têm somente notas do acorde e incluem as essenciais',()=>{
  const open=[7,0,4,9],root={C:0,D:2,E:4,F:5,G:7,A:9,B:11},tones={'':[0,4,7],m:[0,3,7],7:[0,4,7,10],maj7:[0,4,7,11],m7:[0,3,7,10]};
  const names=CHORD_GROUPS.flatMap(g=>g.chords);assert.equal(names.length,35);assert.equal(new Set(names).size,35);
  // D7 (2020) sem a fundamental e F7 (2310) sem a quinta são posições usuais simplificadas.
  const reduced={D7:[2],F7:[0]};
  for(const name of names){
    const expected=tones[name.slice(1)].map(i=>(root[name[0]]+i)%12);
    for(const c of [CHORDS[name],CHORDS[name].alt].filter(Boolean)){
      const notes=c.shape.map((fret,i)=>(open[i]+fret)%12);
      assert.ok(notes.every(n=>expected.includes(n)),name+' tem nota fora do acorde');
      assert.deepEqual(expected.filter(n=>!notes.includes(n)),reduced[name]||[],name+' sem nota necessária');
      assert.ok(c.shape.every((fret,i)=>(fret>0)===(c.fingers[i]>0)&&fret<=4),name+' com dedo e casa incompatíveis');
    }
  }
});
