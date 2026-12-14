'use strict'
const $=s=>document.querySelector(s)
const reference='CPH2583_17.0.0.101(EX01)'
const outcomes=['Aprovado','Reprovado','Não aplicável','Em execução','Bloqueado','Parcial','Indisponível','Inconclusivo']
const severity=['A definir','Crítica','Alta','Média','Baixa']
const fields={
 title:'Título',description:'Descrição',environment:'Ambiente',steps:'Procedimento para reprodução',
 expected:'Resultado esperado',observed:'Resultado observado',frequency:'Frequência',
 severity,priority:['A definir','Urgente','Alta','Média','Baixa'],
 status:['Em investigação','Confirmado','Em correção','A retestar','Resolvido','Encerrado','Não reproduzido']
}
const labels={severity:'Severidade',priority:'Prioridade',status:'Situação'}
const tabs=['Painel','Testes','Defeitos','Dados']
const main=$('main')
let db,state,revision,build,tab=0,urls=[],busy=false,dirty=false
const text=v=>typeof v==='string'
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const options=(values,current)=>values.map(x=>'<option '+(x===current?'selected':'')+'>'+esc(x)+'</option>').join('')
const valid=condition=>{if(!condition)throw Error('Dados inválidos ou incompletos.')}
const isCase=id=>tests.some(t=>t[0]===id)
const all=s=>[...s.runs,...s.issues]
const note=msg=>$('#message').textContent=msg
const uid=()=>crypto.randomUUID()
const read=blob=>new Promise((resolve,reject)=>{
 const reader=new FileReader()
 reader.onload=()=>resolve(reader.result)
 reader.onerror=()=>reject(reader.error)
 reader.readAsDataURL(blob)
})
async function photo(file){
 if(text(file)){
  valid(/^data:image\/(png|jpeg|webp|gif|avif);base64,/i.test(file))
  file=await (await fetch(file)).blob()
 }
 valid(/^image\/(png|jpeg|webp|gif|avif)$/i.test(file.type))
 const bitmap=await createImageBitmap(file)
 bitmap.close()
 return file
}
async function legacy(raw){
 const records=raw.records??raw
 valid(records&&typeof records==='object'&&!Array.isArray(records))
 const data={builds:[reference],runs:[],issues:[],legacy:raw.defects??'',light:localStorage.labTheme==='light'}
 for(const [id,list] of Object.entries(records)){
  valid(isCase(id)&&Array.isArray(list))
  for(const r of list){
   valid(r.img===undefined||text(r.img))
   data.runs.push({id,build:reference,date:r.date,status:r.status,note:r.note,images:r.img?[await photo(r.img)]:[]})
  }
 }
 return data
}
function validate(s){
 valid(Array.isArray(s.builds)&&s.builds.length&&s.builds.every(x=>text(x)&&x.trim()===x&&x.length)&&new Set(s.builds).size===s.builds.length)
 valid(Array.isArray(s.runs)&&Array.isArray(s.issues)&&text(s.legacy)&&typeof s.light==='boolean')
 for(const r of all(s)){
  valid(s.builds.includes(r.build)&&text(r.date)&&r.date&&text(r.note)&&Array.isArray(r.images)&&r.images.every(f=>f instanceof Blob))
 }
 for(const r of s.runs)valid(isCase(r.id)&&outcomes.includes(r.status))
 for(const r of s.issues){
  valid(text(r.id)&&/^D[0-9]{3,12}$/.test(r.id)&&(r.test===''||isCase(r.test)))
  for(const [key,rule] of Object.entries(fields))valid(Array.isArray(rule)?rule.includes(r[key]):text(r[key])&&r[key].trim())
 }
}
function openDB(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('coloros17-test-lab',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('lab')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
}
// A revisão e os dados são conferidos dentro da mesma transação.
// O estado anterior à rc.2 pertence à homologação da PWA.
let archive
const phaseNames={F4:'F4 · Experimentos da PWA',F5:'F5 · Homologação oficial'}
function migrate(old){
 validate(old)
 return {active:'F4',F4:old,F5:{builds:[reference],runs:[],issues:[],legacy:'',light:old.light}}
}
function checkArchive(data){
 valid(['F4','F5'].includes(data.active))
 validate(data.F4)
 validate(data.F5)
}
function selectArchive(data){
 archive=data
 state=data[data.active]
}
function commit(next){
 return saveArchive({...archive,[archive.active]:next})
}
async function saveArchive(next){
 checkArchive(next)
 const token=uid()
 await new Promise((resolve,reject)=>{
  const tx=db.transaction('lab','readwrite'), store=tx.objectStore('lab')
  let reason
  tx.oncomplete=resolve
  tx.onabort=()=>reject(reason||tx.error||Error('Gravação interrompida.'))
  const check=store.get('revision')
  check.onsuccess=()=>{
   if(check.result!==revision){reason=Error('Dados alterados em outra aba. Recarregue antes de editar.');tx.abort();return}
   try{store.put(next,'data');store.put(token,'revision')}catch(e){reason=e;tx.abort()}
  }
 })
 revision=token
 selectArchive(next)
}
async function load(){
 db=await openDB()
 const store=db.transaction('lab').objectStore('lab')
 const [saved,token]=await Promise.all(['data','revision'].map(key=>new Promise((resolve,reject)=>{
  const req=store.get(key)
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })))
 revision=token
 if(saved?.active){checkArchive(saved);selectArchive(saved)}
 else if(saved)await saveArchive(migrate(saved))
 else await saveArchive(migrate(await legacy({records:JSON.parse(localStorage.getItem('coloros17tests')||'{}'),defects:localStorage.labDefects||''})))
 build=state.builds.at(-1)
 paint()
}
async function act(fn){
 if(busy)return
 busy=true
 document.body.inert=true
 try{await fn()}catch(e){console.error(e);alert('Operação não concluída. '+e.message)}
 finally{busy=false;document.body.inert=false}
}
function download(name,content,type){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([content],{type}))
 link.download='coloros17-'+new Date().toISOString().replaceAll(':','-')+'-'+name
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
async function hash(data){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)))
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
}
async function backup(){
 const data=structuredClone(archive)
 for(const phase of [data.F4,data.F5]){
  for(const r of all(phase))r.images=await Promise.all(r.images.map(read))
 }
 download('backup.json',JSON.stringify({schema:3,data,sha256:await hash(data)}),'application/json')
}
async function restore(file){
 const raw=JSON.parse(await file.text())
 const full=raw.schema===3
 let next
 if(raw.schema!==undefined){
  valid((full||raw.schema===2)&&raw.sha256===await hash(raw.data))
  next=full?raw.data:{...archive,active:'F4',F4:raw.data}
  for(const phase of full?[next.F4,next.F5]:[next.F4]){
   for(const r of all(phase))r.images=await Promise.all(r.images.map(photo))
  }
 }else{
  valid(Object.keys(raw).length>0&&!Array.isArray(raw)&&(!('records' in raw)||Object.keys(raw).every(k=>['records','defects'].includes(k))))
  next={...archive,active:'F4',F4:await legacy(raw)}
 }
 checkArchive(next)
 const details=(full?['F4','F5']:['F4']).map(k=>k+' · '+next[k].runs.length+' execuções e '+next[k].issues.length+' versões de defeitos').join('\n')
 const prompt=full?'Substituir F4 e F5?':'Backup anterior. Substituir apenas F4 e manter F5?'
 if(!confirm(prompt+'\n'+details+'\nExporte antes uma cópia atual.'))return
 await saveArchive(next)
 build=state.builds.at(-1)
 paint('Backup restaurado.')
}
const latest=list=>[...new Map(list.map(r=>[r.id,r])).values()]
const forBuild=(list,b)=>list.filter(r=>r.build===b)
const statusOf=(id,b)=>forBuild(state.runs,b).findLast(r=>r.id===id)?.status||'Pendente'
function summary(b){
 const statuses=tests.map(([id])=>statusOf(id,b))
 const counts=['Pendente',...outcomes].map(name=>[name,statuses.filter(s=>s===name).length])
 const done=statuses.filter(s=>outcomes.slice(0,3).includes(s)).length
 const issues=latest(forBuild(state.issues,b))
 const defects=severity.map(name=>[name,issues.filter(r=>r.severity===name).length])
 return {counts,defects,done,percent:Math.round(100*done/tests.length)}
}
const line=rows=>rows.map(([label,value])=>label+' '+value).join(' · ')
function comparison(id,previous){
 const before=statusOf(id,previous), now=statusOf(id,build)
 if(now==='Pendente')return 'Ainda sem execução nesta build · antes '+before
 if(before==='Pendente')return 'Primeira execução entre as duas builds · '+now
 if(before==='Aprovado'&&now==='Reprovado')return 'Possível regressão a investigar · '+before+' → '+now
 return 'Resultado alterado · '+before+' → '+now
}
function panel(){
 const {counts,defects,done,percent}=summary(build)
 const previous=state.builds[state.builds.indexOf(build)-1]
 const changes=previous?tests.filter(([id])=>statusOf(id,previous)!==statusOf(id,build)):[]
 main.innerHTML=`<article><small>Conclusão · ${done} de ${tests.length} testes</small>
 <h2>${percent}%</h2><progress aria-label="Conclusão" max="${tests.length}" value="${done}"></progress>
 <small>Contam os últimos resultados aprovados, reprovados ou não aplicáveis.</small></article>
 <div class="grid">${counts.filter(([,n],i)=>n||i<6).map(([label,n])=>`<div class="tile"><b>${n}</b>${label}</div>`).join('')}</div>
 <article><h3>Defeitos por severidade</h3>${line(defects)}<p><small>Última classificação por ID nesta build, incluindo ocorrências em investigação e encerradas.</small></p></article>
 <h3>Histórico por build</h3>${state.builds.map(b=>{
 const s=summary(b)
 return `<details><summary>${esc(b)} · ${s.percent}%</summary>${line(s.counts)}<p>${line(s.defects)}</p></details>`
 }).join('')}
 ${previous?`<details><summary>Mudanças desde ${esc(previous)} (${changes.length})</summary>${changes.map(([id,t])=>`<p>${id} ${esc(t)}<br>${comparison(id,previous)}</p>`).join('')}</details>`:''}`
}
const localTime=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'medium'})
function displayDate(value){
 const date=new Date(value)
 return /T.*Z$/.test(value)&&Number.isFinite(date.getTime())?localTime.format(date):value
}
function describe(r){
 const head=[displayDate(r.date),r.build,r.id,r.status].join(' · ')
 const extra=r.title?Object.entries(fields).filter(([k])=>k!=='status').map(([k,v])=>(labels[k]||v)+' — '+r[k]).join('\n')+'\nTeste — '+(r.test||'Sem vínculo'):''
 return [head,extra,r.note,'Imagens anexadas — '+r.images.length].filter(Boolean).join('\n')
}
function history(list){
 return list.slice().reverse().map(r=>'<pre>'+esc(describe(r))+'</pre>'+r.images.map(file=>{
  const url=URL.createObjectURL(file)
  urls.push(url)
  return `<a href="${url}" download="evidencia-${r.id}.${file.type.split('/')[1]}"><img loading="lazy" src="${url}" alt="Baixar evidência de ${r.id}"></a>`
 }).join('')).join('')
}
const common=`<label>Observações ou medições<textarea name="note"></textarea></label>
<label>Evidências · PNG, JPEG, WebP, GIF ou AVIF<span class="picker">Escolher imagens<input name="images" type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,image/avif"><output aria-live="polite">Nenhuma imagem selecionada</output></span></label>`
function cases(){
 main.innerHTML='<h2>Testes</h2><label>Filtrar por resultado<select id="filter">'+options(['Todos','Pendente',...outcomes])+'</select></label><p><small>Aprove apenas se o critério for atendido. Reprove ao observar uma divergência reproduzível em condições válidas. Sem referência ou limite objetivo, registre as medições e marque Inconclusivo. Documente bloqueios e exceções.</small></p>'
 main.insertAdjacentHTML('beforeend',tests.map(([id,title,steps,expected])=>{
  const status=statusOf(id,build)
  const runs=forBuild(state.runs,build).filter(r=>r.id===id)
  return `<details data-status="${status}"><summary>${id} · ${esc(title)}<br><small>${status} · ${runs.length} ${runs.length===1?'registro':'registros'}</small></summary>
  <h3>Procedimento</h3><ol>${steps.split(';').map(x=>'<li>'+esc(x.trim())+'</li>').join('')}</ol>
  <b>Resultado esperado</b><p>${esc(expected)}</p>
  <form data-case="${id}"><label>Resultado<select name="status" required><option value="">Selecione</option>${options(outcomes)}</select></label>
  ${common}<button class="primary">${runs.length?'Registrar reteste':'Registrar execução'}</button></form>
  ${history(runs)}</details>`
 }).join(''))
 $('#filter').onchange=e=>main.querySelectorAll('details').forEach(d=>d.hidden=e.target.value!=='Todos'&&d.dataset.status!==e.target.value)
}
function issueForm(r={}){
 return `<form data-issue="${r.id||''}">${r.id?'':'<label>ID opcional para ocorrência anterior<input name="priorId" pattern="D[0-9]{3,12}" placeholder="Automático"></label>'}<label>Teste relacionado<select name="test"><option value="">Sem vínculo</option>${tests.map(([id,t])=>`<option value="${id}" ${id===r.test?'selected':''}>${id} · ${esc(t)}</option>`).join('')}</select></label>
 ${Object.entries(fields).map(([k,v])=>'<label>'+(labels[k]||v)+(Array.isArray(v)?
 '<select name="'+k+'">'+options(v,r[k])+'</select>':
 '<textarea required name="'+k+'">'+esc(r[k]??(k==='environment'?'OnePlus 12 · CPH2583 · Android 17 · ColorOS 17':''))+'</textarea>')+'</label>').join('')}
 ${common}<button class="primary">${r.id?'Salvar revisão / reteste':'Registrar ocorrência'}</button></form>`
}
function issues(){
 main.innerHTML='<h2>Defeitos</h2><p>Histórico de todas as builds. Cada revisão será registrada em '+esc(build)+'.</p><details><summary>+ Nova ocorrência</summary>'+issueForm()+'</details>'+
 latest(state.issues).reverse().map(r=>`<details><summary>${r.id} · ${esc(r.title)}<br><small>${r.status} · ${r.severity} · ${esc(r.build)}</small></summary>
 <details><summary>Atualizar ou retestar</summary>${issueForm(r)}</details>${history(state.issues.filter(x=>x.id===r.id))}</details>`).join('')+
 (state.legacy?'<article>Registro anterior<pre>'+esc(state.legacy)+'</pre></article>':'')
}
function report(){
 const lines=['ColorOS 17 · Test Lab · 0.2.0-rc.2',phaseNames[archive.active],displayDate(new Date().toISOString())+' · '+localTime.resolvedOptions().timeZone,'OnePlus 12 CPH2583 · Android 17 · 16 GB + 4 GB · 512 GB · SwiftKey',
 'Conclusão inclui Aprovado, Reprovado e Não aplicável. As imagens estão no backup JSON privado.']
 for(const b of state.builds){
  const s=summary(b)
  lines.push('',b,s.percent+'% de conclusão',line(s.counts),'Severidade · '+line(s.defects))
  for(const [id,title,steps,expected] of tests)lines.push('',id+' '+title+' — '+statusOf(id,b),steps,expected,...forBuild(state.runs,b).filter(r=>r.id===id).map(describe))
  lines.push('Defeitos e revisões',...forBuild(state.issues,b).map(describe))
 }
 lines.push('Registro legado',state.legacy,'Limitações e conclusão do homologador', $('#conclusion').value||'Sem conclusão informada.')
 download(archive.active+'-relatorio.txt',lines.join('\n'),'text/plain;charset=utf-8')
}
function dataPage(){
 main.innerHTML=`<article><h3>Backup privado</h3><p>Inclui F4 e F5 com todas as builds, execuções, imagens e defeitos. Guarde o JSON em local seguro. Limpar dados do navegador pode apagar o histórico.</p>
 <button class="primary" id="backup">Exportar backup JSON</button>
 <label>Restaurar e substituir dados<input id="restore" type="file" accept=".json"></label></article>
 <article><h3>Relatório consolidado</h3><p>Somente ${phaseNames[archive.active]}</p><label>Limitações e conclusão (somente nesta exportação)<textarea id="conclusion"></textarea></label>
 <button class="primary" id="report">Exportar relatório TXT</button></article>`
 $('#backup').onclick=()=>act(backup)
 $('#restore').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file&&leave())act(()=>restore(file))}
 $('#report').onclick=report
}
function theme(){
 document.body.classList.toggle('light',state.light)
 $('#theme').textContent=state.light?'Tema escuro':'Tema claro'
}
function paint(msg=''){
 dirty=false
 $('#phase').value=archive.active
 urls.forEach(url=>URL.revokeObjectURL(url))
 urls=[]
 theme()
 $('#build').innerHTML=options(state.builds,build)
 $('nav').innerHTML=tabs.map((t,i)=>`<button aria-current="${i===tab}">${t}</button>`).join('')
 $('nav').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{if(leave()){tab=i;paint()}})
 note(msg)
 ;[panel,cases,issues,dataPage][tab]()
 window.scrollTo(0,0)
}
const leave=()=>!dirty||confirm('Descartar campos ainda não salvos?')
main.onchange=e=>{
 if(e.target.name!=='images')return
 const n=e.target.files.length
 e.target.nextElementSibling.textContent=n===0?'Nenhuma imagem selecionada':n===1?'1 imagem selecionada':n+' imagens selecionadas'
}
main.oninput=e=>{
 const form=e.target.closest('form')
 if(form)form.dataset.edited='true'
 if(form||e.target.id==='conclusion')dirty=true
}
window.onbeforeunload=e=>{if(dirty)e.preventDefault()}
main.onsubmit=e=>{
 e.preventDefault()
 const form=e.target
 act(async()=>{
  if([...main.querySelectorAll('form[data-edited]')].some(f=>f!==form) && !confirm('Salvar este registro e descartar as outras fichas em edição?'))return
  const data=new FormData(form)
  const images=[]
  for(const f of data.getAll('images'))if(f.name)images.push(await photo(f))
  const record={...Object.fromEntries(data),images,date:new Date().toISOString(),build}
  const next={...state}
  if(form.dataset.case){
   record.id=form.dataset.case
   next.runs=[...state.runs,record]
  }else{
   if(record.priorId&&state.issues.some(r=>r.id===record.priorId))throw Error('ID já utilizado. Abra a ocorrência para retestar.')
   record.id=form.dataset.issue||record.priorId||'D'+String(state.issues.reduce((n,r)=>Math.max(n,Number(r.id.slice(1))),0)+1).padStart(3,'0')
   delete record.priorId
   next.issues=[...state.issues,record]
  }
  await commit(next)
  paint(record.id+' · Registro salvo.')
 })
}
$('#theme').onclick=()=>act(async()=>{
 const light=!state.light
 await saveArchive({...archive,F4:{...archive.F4,light},F5:{...archive.F5,light}})
 theme()
})
$('#phase').onchange=e=>{
 const active=e.target.value
 e.target.value=archive.active
 if(!leave())return
 act(async()=>{
  await saveArchive({...archive,active})
  build=state.builds.at(-1)
  tab=0
  paint(phaseNames[active])
 })
}
$('#build').onchange=e=>{
 if(!leave()){e.target.value=build;return}
 build=e.target.value
 paint()
}
$('#add').onclick=()=>act(async()=>{
 const value=prompt('Identificador da nova build')?.trim()
 if(!value||!leave())return
 if(state.builds.includes(value))throw Error('Build já cadastrada.')
 await commit({...state,builds:[...state.builds,value]})
 build=value
 paint()
})
async function monitorUpdates(){
 const reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
 const banner=$('#update')
 function show(){
  banner.hidden=!reg.waiting
  if(reg.waiting)banner.textContent='Atualização disponível. Salve seus registros, feche todas as abas e janelas do Test Lab e abra novamente.'
 }
 function watch(){
  reg.installing?.addEventListener('statechange',show)
  show()
 }
 reg.addEventListener('updatefound',watch)
 watch()
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&navigator.onLine)reg.update().catch(()=>{})
 })
 await navigator.serviceWorker.ready
 $('#offline').textContent='Disponível offline'
 show()
}
monitorUpdates().catch(()=>$('#offline').textContent='Modo offline indisponível')
act(async()=>{try{await load()}catch(e){note('Banco indisponível. Preserve os dados do navegador.');throw e}})
