"""Executar com Python 3, Playwright e Chromium instalados."""
import functools, http.server as http, json, threading, shutil, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
tmp = tempfile.TemporaryDirectory()
site = Path(tmp.name)/'ColorOS17---Test-Lab'
site.mkdir()
for pattern in ['*.js','*.html','*.png','*.css','*.webmanifest']:
    for file in root.glob(pattern):
        shutil.copy(file,site)
server=http.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.SimpleHTTPRequestHandler,directory=tmp.name))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/{site.name}/'
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path=shutil.which('chromium'))
    ctx=browser.new_context(viewport={'width':360,'height':800})
    ctx.set_default_timeout(5000)
    p=ctx.new_page()
    errors=[]
    dialogs=[]
    def dialog(d):
        dialogs.append(d.message)
        if d.type=='prompt': d.accept('Build B')
        else: d.accept()
    p.on('dialog',dialog)
    p.on('pageerror',lambda e:errors.append(str(e)))
    def tab(i):
        p.locator('nav button').nth(i).click()
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
    def load():
        p.goto(url)
        p.wait_for_selector('nav button')
        p.wait_for_function("document.querySelector('#offline').textContent.includes('Disponível')")
    def download(selector):
        with p.expect_download() as dl: p.click(selector)
        return dl.value.path().read_text()
    def upload(obj):
        p.set_input_files('#restore',dict(name='b.json',mimeType='application/json',buffer=json.dumps(obj).encode()))
        p.wait_for_function('!busy')
    load()
    p.click('#theme')
    p.wait_for_function('state.light')
    ctx.set_offline(True)
    load()
    assert p.evaluate('state.light')
    tab(1)
    assert p.locator('main details').count()==39
    for i,status in enumerate(['Reprovado','Aprovado']):
        p.locator('summary').first.click()
        form=p.locator('form').first
        assert not form.locator('select').input_value()
        form.locator('select').select_option(status)
        form.locator('textarea').fill('sintético')
        form.locator('input').set_input_files([site/'icon-192.png',site/'icon-512.png'])
        assert form.locator('output').inner_text()=='2 imagens selecionadas'
        form.locator('button').click()
        p.wait_for_function(f'state.runs.length==={i+1}')
        assert p.locator('summary').first.inner_text().endswith(['1 registro','2 registros'][i])
    tab(0)
    assert p.evaluate('summary(build).done===1 && summary(build).percent===3')
    print('OK offline, tema, 39 casos, imagens, reteste e conclusão')
    tab(2)
    p.locator('summary').first.click()
    form=p.locator('form').first
    for area in form.locator('textarea').all(): area.fill('sintético')
    form.locator('[name=severity]').select_option('Alta')
    form.locator('[type=file]').set_input_files(site/'icon-192.png')
    form.locator('button').click()
    p.wait_for_function('state.issues.length===1')
    p.click('#add')
    p.wait_for_function("build==='Build B'")
    assert p.evaluate('summary(build).done===0')
    p.locator('summary').nth(1).click()
    p.locator('summary').nth(2).click()
    p.locator('form').last.locator('[name=status]').select_option('Resolvido')
    p.locator('form').last.locator('button').click()
    p.wait_for_function('state.issues.length===2')
    assert p.evaluate('state.issues[0].id===state.issues[1].id && summary(build).defects[2][1]===1')
    print('OK defeito, severidade, histórico e isolamento entre builds')
    tab(3)
    data=json.loads(download('#backup'))
    report=download('#report')
    assert 'Resolvido' in report and 'Build B' in report and 'Reprovado' in report
    upload({'records':{'1.1':[dict(date='ontem',status='Parcial',note='legado',img='')]},'defects':'antigo'})
    assert p.evaluate('state.legacy==="antigo" && state.runs.length===1')
    upload(dict(data,sha256='erro'))
    assert 'inválidos' in dialogs[-1] and p.evaluate('state.legacy==="antigo"')
    upload(data)
    load()
    tab(3)
    assert json.loads(download('#backup'))==data
    print('OK relatório, legado, backup adulterado recusado, restauração integral')
    p.evaluate("void (IDBObjectStore.prototype.put=function(){throw new DOMException('cota','QuotaExceededError')})")
    p.click('#theme')
    p.wait_for_function('!busy')
    assert 'cota' in dialogs[-1] and p.evaluate('state.light')
    ctx.set_offline(False)
    load()
    assert p.evaluate('state.light')
    p.select_option('#phase','F5')
    p.wait_for_function("archive.active==='F5'")
    assert p.evaluate("state.runs.length===0 && state.issues.length===0 && summary(build).counts[0][1]===39")
    tab(1)
    p.locator('summary').first.click()
    p.locator('select[name=status]').first.select_option('Bloqueado')
    p.locator('form button').first.click()
    p.wait_for_function("state.runs.length===1")
    tab(3)
    both=json.loads(download('#backup'))
    assert both['schema']==3 and both['data']['F4']==data['data']['F4']
    upload({'records':{},'defects':''})
    assert p.evaluate("archive.active==='F4' && archive.F5.runs[0].status==='Bloqueado'")
    upload(both)
    load()
    assert p.evaluate("archive.active==='F5' && state.runs[0].status==='Bloqueado'")
    tab(3)
    assert json.loads(download('#backup'))==both
    upload(data)
    print('OK isolamento e restauração entre fases')
    print('OK falha de escrita simulada')
    sw=site/'sw.js'
    sw.write_text(sw.read_text().replace('lab-v4','lab-v5'))
    p.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update()).then(()=>true)")
    p.wait_for_function('async()=>!!(await navigator.serviceWorker.getRegistration()).waiting')
    p.wait_for_selector('#update:visible')
    p.close()
    p=ctx.new_page()
    load()
    p.wait_for_function("async()=> (await caches.keys()).includes('coloros-lab-v5')")
    tab(3)
    assert json.loads(download('#backup'))==data
    assert not errors,errors
    print('OK troca de versão do cache e preservação de dados')
    other=ctx.new_page()
    other.goto(url)
    other.wait_for_selector('nav button')
    other.click('#theme')
    other.wait_for_function('!busy')
    p.on('dialog',dialog)
    p.click('#theme')
    p.wait_for_function('!busy')
    assert 'outra aba' in dialogs[-1]
    print('OK conflito de versões entre abas')
    fresh=browser.new_page()
    fresh.add_init_script("""localStorage.coloros17tests=JSON.stringify({'1.1':[{date:'antes',status:'Parcial',note:'migração',img:''}]});localStorage.labDefects='legado'""")
    fresh.goto(url)
    fresh.wait_for_selector('nav button')
    fresh.reload()
    fresh.wait_for_selector('nav button')
    assert fresh.evaluate("state.runs.length===1 && state.legacy==='legado' && !!localStorage.coloros17tests")
    print('OK migração inicial sem duplicar ou apagar o legado')
    browser.close()
server.shutdown()
