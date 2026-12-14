"""Exercise single-device records with fictional inputs and a stubbed price provider."""
from datetime import date, timedelta
import os
import threading
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

def run(browser, width):
    page=browser.new_page(viewport={'width':width,'height':850},service_workers='block')
    page.set_default_timeout(4500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('dialog',lambda d:d.accept())
    page.goto(f'http://127.0.0.1:{server.server_port}/chain')
    view=page.locator('.chain')
    def click(name):
        view.get_by_role('button',name=name,exact=True).first.click()
        page.wait_for_timeout(130)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
    def role(r):
        view.get_by_label('Act as').select_option(r)
    def fill(values,where=view):
        for name,value in values.items():
            where.locator(f'[name="{name}"]:visible').first.fill(str(value))
    monday=date.today()+timedelta(days=7-date.today().weekday())
    day=(monday+timedelta(days=1)).isoformat()
    click('Use this device')
    role('student')
    view.get_by_label('Meal date').fill(day)
    click('Save attendance')
    role('manager')
    for key,val in {
        'Week starting Monday': monday.isoformat(), 'Inputs dated': date.today().isoformat(),
        'Source of prices, recipes and nutrients': 'Synthetic test fixture',
        'Extra confirmations':19,'Service capacity':20,'Batch size':10,
        'Dish':'Test rice','Grams per plate':100,'Crop name':'Rice',
        '₹ per kg':50,'Stock kg':0,'Yield %':100,'Energy kcal':360,'Protein g':7,'Fibre g':1,
    }.items():
        view.locator('fieldset > div:first-of-type').get_by_label(key,exact=True).fill(str(val))
    click('Publish service')
    view.get_by_text('Published service. Check supply before cooking.').wait_for()
    role('farmer')
    view.get_by_text('Daily mandi prices · India',exact=True).click()
    data={'records':[dict(commodity='Rice',market='Test',arrival_date='01/01/2025',modal_price=5000)]}
    page.route('https://api.data.gov.in/**',lambda r:r.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*'}))
    fill({'key':'synthetic-key','commodity':'Rice'})
    click('Fetch up to 100 prices')
    click('Add observation')
    assert 'synthetic-key' not in page.evaluate('JSON.stringify(localStorage)')
    view.locator('input[type=file]').set_input_files({'name':'fixture.csv','mimeType':'text/csv','buffer':b'Commodity,Market,Arrival_Date,Modal_Price\nRice,Sample,02/01/2025,5100'})
    view.get_by_text('Rice · ₹51.00/kg',exact=True).wait_for()
    click('Add observation')
    view.get_by_text('Daily mandi prices · India',exact=True).click()
    fill(dict(crop='Rice',farm='Fixture',location='Sample',ready=day,expiry=day,qty=5,cost=10,freight=2,price=50))
    click('List farm lot')
    fill(dict(qty=2))
    click('Send hostel quote')
    role('manager')
    click('Market')
    click('Confirm booking')
    role('driver')
    fill(dict(sent=2))
    click('Record dispatch')
    role('store')
    fill(dict(accepted=2,rejected=0))
    click('Accept delivery')
    role('manager')
    click('Market')
    click('Report external payment')
    assert 'Awaiting farmer confirmation' in view.inner_text()
    page.reload()
    click('Use this device')
    role('farmer')
    click('Confirm farmer receipt')
    with page.expect_download() as file:
        click('Download order')
    order=json.loads(file.value.path().read_text())
    assert order['confirmedLocallyINR']==100 and order['bankVerified'] is False
    role('cook')
    click('Record batch')
    click('Record batch')
    click('Review')
    fill(dict(served=19,short=1,pan=0.1,plate=0.05,redistributed=0,compost=0.1))
    click('Close service')
    role('student')
    fill(dict(rating=4,comment='Fixture'))
    click('Send feedback')
    click('Trace')
    with page.expect_download() as file:
        click('Export records')
    events=json.loads(file.value.path().read_text())['events']
    assert [e['kind'] for e in events]==('vote plan price price lot quote order dispatch receipt sent payment batch batch review feedback').split()
    assert events[11]['data']['lots']==[events[8]['id']]
    assert not errors,errors
    print('PASS',width,'15 device events, two price formats, payment acknowledgement, reload, trace')
    page.close()

class Static(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        dest=Path(super().translate_path(path))
        return str(Path('dist/index.html') if path=='/chain' else Path('dist')/dest.relative_to(Path.cwd()))
    def log_message(self,*args):
        pass

with ThreadingHTTPServer(('127.0.0.1',0),Static) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width in (390,1366):
        run(browser,width)
    browser.close()
