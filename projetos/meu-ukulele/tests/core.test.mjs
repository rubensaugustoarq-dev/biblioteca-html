import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState,validateBackup,mergeBackup,parseLine,renderSheet,safeUrl,extractChords} from '../core.js';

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
