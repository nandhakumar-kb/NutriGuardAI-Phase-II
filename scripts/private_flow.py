"""Test a clean local production build. Start local/server.py first."""
import os, json, time
from playwright.sync_api import sync_playwright

BASE=os.getenv('BASE_URL','http://127.0.0.1:4190')
key='nutriguard.personal.v5'
def log(s):
    print('PASS',s,flush=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    c=b.new_context(viewport={'width':390,'height':860})
    p=c.new_page()
    p.set_default_timeout(10000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    remote=[]
    p.on('request',lambda r:remote.append(r.url.split('/')[2]) if r.url.startswith('http') and not r.url.startswith(BASE+'/') else None)
    def click(s):
        p.get_by_role('button',name=s,exact=True).first.click()
    def text(s):
        p.get_by_text(s,exact=True).first.wait_for()
    def stored():
        return p.evaluate('(k)=>localStorage.getItem(k)',key)
    def enter(s):
        p.locator('input[name=secret]').fill(s)
    phrase='demonstration seven mangoes'
    response=p.goto(BASE+'/personal')
    assert response.headers['x-frame-options']=='DENY' and 'frame-ancestors' in response.headers['content-security-policy']
    log('local headers')
    text('Try guest demo')
    p.evaluate('navigator.serviceWorker.ready.then(x=>x.scope)')
    p.get_by_label('Nickname').fill('TestSubjectV5')
    p.get_by_label('Use my preferences').check()
    p.locator('input[name=remember]').check()
    click('Start exploring')
    assert stored() is None
    enter(phrase)
    p.locator('input[name=repeat]').fill(phrase+'x')
    click('Encrypt and save')
    text('Passphrases do not match.')
    assert stored() is None
    p.locator('input[name=repeat]').fill(phrase)
    click('Encrypt and save')
    text('Encrypted on this device')
    raw=stored()
    assert 'TestSubjectV5' not in raw and phrase not in raw and set(json.loads(raw))=={'v','salt','data','iv'}
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    log('explicit save, mismatch, encrypted fields, 390 px')
    click('Lock')
    text('Unlock')
    enter(phrase+'z');click('Unlock')
    text('Unable to unlock. Check your passphrase and browser.')
    assert stored()==raw
    enter(phrase);click('Unlock')
    text('Encrypted on this device')
    click('Profile')
    assert p.get_by_label('Nickname').input_value()=='TestSubjectV5'
    log('manual lock, wrong passphrase, unlock and restore')
    c.set_offline(True)
    p.reload()
    text('Unlock')
    enter(phrase);click('Unlock')
    text('Encrypted on this device')
    p.get_by_label('Search foods').first.fill('idli')
    p.wait_for_function("document.querySelector('main').innerText.toLowerCase().includes('idli')")
    assert p.evaluate('Array.from(document.images).filter(i=>i.complete&&!i.naturalWidth).length')==0
    log('offline reload after installation, decrypt, Indian dish search')
    c.set_offline(False)
    p.on('dialog',lambda d:d.accept())
    # Accelerate just the inactivity timer in a separate test context using synthetic clock time.
    second=c.new_page()
    second.clock.install()
    second.goto(BASE+'/personal')
    second.locator('input[name=secret]').fill(phrase)
    second.get_by_role('button',name='Unlock',exact=True).click()
    second.get_by_text('Encrypted on this device',exact=True).wait_for()
    text('Unlock')  # second tab updated the record
    second.clock.fast_forward(601000)
    second.get_by_role('button',name='Unlock',exact=True).wait_for()
    second.close()
    log('cross-tab lock and simulated ten-minute timeout')
    enter(phrase);click('Unlock')
    text('Encrypted on this device')
    click('Profile');click('Delete local data')
    text('Try guest demo')
    assert stored() is None
    p.reload();text('Try guest demo')
    assert stored() is None
    log('delete and reload')
    assert not errors,errors
    assert not remote,remote
    log('no external requests or uncaught exceptions during personal test')
    b.close()
