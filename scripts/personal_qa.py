"""Run after starting npm run dev. Requires Python Playwright and Chromium.
BASE_URL, CHROMIUM, AXE_PATH (local axe.min.js), QA_DIR and SCREEN_DIR are optional.
The test uses fresh browser contexts, fictional inputs and no remote service.
"""
import json
import os
import re
import time
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

BASE = os.getenv('BASE_URL', 'http://127.0.0.1:5173').rstrip('/')
OUT = Path(os.getenv('QA_DIR', 'qa-run'))
SCREENS = Path(os.getenv('SCREEN_DIR', str(OUT / 'screens')))
for directory in [OUT, SCREENS]:
    directory.mkdir(exist_ok=True, parents=True)

results = {'method': 'New local Chromium context per width, anonymous test values only. Service workers blocked. External requests intercepted. Offline test starts with an already loaded app.', 'widths': {}}
storage_key = 'nutriguard.personal.v5'


def test(browser, width):
    record = results['widths'][width] = {'passed': [], 'failed': [], 'skipped': [], 'timing_ms': {}, 'exceptions': [], 'console_errors': [], 'external_requests': [], 'violations': {}}
    p = browser.new_page(viewport={'width': width, 'height': 900}, service_workers='block',
                         reduced_motion='reduce' if width > 1000 else 'no-preference')
    p.set_default_timeout(11000)
    denied_voice = []
    def handle_dialog(d):
        if 'speech service' in d.message:
            denied_voice.append(True)
            d.dismiss()
        else:
            d.accept()
    p.on('dialog', handle_dialog)
    p.on('requestfailed', lambda req: print('Failed request', req.url[:130], req.failure, flush=True))
    p.on('pageerror', lambda e: record['exceptions'].append(str(e)[:300]))
    p.on('console', lambda m: record['console_errors'].append(m.text[:250]) if m.type == 'error' else None)

    def network(route):
        url = route.request.url
        if url.startswith(BASE + '/'):
            route.continue_()
        else:
            record['external_requests'].append(urlparse(url).netloc)
            # Empty CSS prevents a slow external font server from affecting timings.
            if urlparse(url).netloc == 'fonts.googleapis.com':
                route.fulfill(status=200, content_type='text/css', headers={'Access-Control-Allow-Origin': '*'}, body='')
            else:
                route.abort()

    p.route('**/*', network)
    main = p.locator('main').first

    def check(label, condition):
        record['passed' if condition else 'failed'].append(label)
        if not condition:
            print('FAIL', width, label, flush=True)

    def button(name):
        return main.get_by_role('button', name=name, exact=True).first

    def click(name):
        button(name).click()

    def label(name):
        return main.get_by_label(name).first

    def stored():
        return p.evaluate('key=>localStorage.getItem(key)', storage_key)

    def snap(view):
        p.evaluate("window.scrollTo({top:0,behavior:'instant'})")
        p.wait_for_timeout(480)
        check(view + ' fits viewport', p.evaluate('document.documentElement.scrollWidth') <= width)
        check(view + ' visible images loaded', main.evaluate("""root=>[...root.querySelectorAll('img')].every(img=>{
            const r=img.getBoundingClientRect();
            return !r.width || r.top>=innerHeight || r.bottom<0 || img.naturalWidth>0
        })"""))
        if width == 390:
            offset={'agent':340, 'compare':385, 'dashboard':150, 'plan':235, 'dark':570}.get(view, 0)
            p.evaluate("y=>window.scrollTo({top:y,behavior:'instant'})", offset)
        if view=='indian':
            main.locator('article').first.evaluate("a=>window.scrollTo({top:a.getBoundingClientRect().top+scrollY-240,behavior:'instant'})")
        p.screenshot(path=SCREENS / f'{width}-{view}.png')
        if os.getenv('AXE_PATH'):
            if not p.evaluate('!!window.axe'):
                p.add_script_tag(path=os.environ['AXE_PATH'])
                record['axe'] = p.evaluate('axe.version')
            issues = p.evaluate("""async()=> (await axe.run(document, {
                runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},
                resultTypes:['violations']
            })).violations.map(x=>[x.id,x.nodes.length,x.nodes.slice(0,3).map(n=>[n.target,n.failureSummary])])""")
            record['violations'][view] = issues
            check(view + ' no axe violations detected', not issues)
            if issues:
                print(str(issues)[:600])
        print(width, view, flush=True)

    try:
        if not os.getenv('AXE_PATH'):
            record['skipped'].append('AXE_PATH absent')
        t = time.monotonic()
        p.goto(BASE + '/personal', wait_until='domcontentloaded')
        button('Try guest demo').wait_for()
        record['timing_ms']['route_to_visible_guest_button'] = round((time.monotonic() - t) * 1000)
        check('no local book before consent', stored() is None)
        snap('onboarding')
        check('consent required before custom profile', not label('Use my preferences').evaluate('e=>e.checkValidity()'))
        button('Try guest demo').focus()
        p.keyboard.press('Enter')
        label('Search foods').wait_for()
        check('guest keyboard entry leaves no book', stored() is None)
        snap('dashboard')
        p.set_viewport_size({'width':320,'height':720})
        check('narrow dashboard fits 320 CSS pixels', p.evaluate('document.documentElement.scrollWidth')<=320)
        p.set_viewport_size({'width':width,'height':900})
        if button('Voice search').count():
            click('Voice search')
            check('declining voice consent leaves typed search available', denied_voice and not button('Stop').count() and label('Search foods').is_editable())
        else:
            check('typed fallback available without voice API', label('Search foods').is_editable())
        click('Dark')
        snap('dark')
        click('Light')
        click('Compare')
        snap('compare')
        text = main.inner_text().lower()
        check('common basis and both foods', all(w in text for w in ('apple', 'banana', '100')))
        def cells(row):
            return main.locator('tbody tr').filter(has_text=row).locator('td').all_inner_texts()
        check('unavailable added sugar stays unknown', cells('Added sugar') == ['—']*3)
        check('100 g fibre difference', cells('Fibre (g)') == ['2.4','2.6','0.2'])
        label('Portion basis').select_option('50')
        check('50 g recalculates fibre difference', cells('Fibre (g)') == ['1.2','1.3','0.1'])
        label('Portion basis').select_option('0')
        check('example servings change both calorie totals', cells('Energy (kcal)')[:2] == ['65','105.02'])
        label('Portion basis').select_option('custom')
        label('Grams A').fill('150')
        label('Grams B').fill('100')
        check('custom 150 g vs 100 g reverses fibre difference', cells('Fibre (g)') == ['3.6','2.6','-1'])
        label('Grams A').fill('0')
        check('invalid zero grams suppresses comparison', not cells('Fibre (g)'))
        label('Portion basis').select_option('100')
        click('Agent')
        label('Ask NutriGuard').fill('Compare apple and banana for fibre')
        t = time.monotonic()
        click('Send')
        main.locator('.p-turn').first.wait_for()
        record['timing_ms']['click_to_comparison_text'] = round((time.monotonic() - t) * 1000)
        check('comparison returns both fibre values', '2.4' in main.inner_text() and '2.6' in main.inner_text())
        main.locator('.p-turn summary').first.click()
        snap('agent')
        check('source IDs 171688 and 173944 in agent response', all(x in main.inner_text() for x in ('171688', '173944')))
        click('Why?')
        check('follow-up creates second turn', main.locator('.p-turn').count() == 2)
        label('Ask NutriGuard').fill('Compare idli and dosa for protein')
        click('Send')
        record['indian_example'] = main.locator('.p-turn p').first.inner_text()
        click('Clear chat')
        check('chat cleared', main.locator('.p-turn').count() == 0)
        click('Plan')
        click('Build my week')
        snap('plan')
        check('missing prices block shopping total', 'Total unavailable' in main.inner_text())
        check('guest vegetarian excludes egg from planned options', 'egg' not in label('Breakfast').locator('option').evaluate_all('xs=>xs.map(x=>x.value)'))
        check('guest plan stays in memory', stored() is None)
        with p.expect_download() as pending:
            click('Download list')
        basket = Path(pending.value.path()).read_text()
        check('download is labelled and leaves prices unknown', 'Price unknown' in basket and 'as eaten' in basket)
        check('Apply buttons fit their lines', main.locator('.p-meal button').evaluate_all('bs=>bs.length===4 && bs.every(b=>b.scrollWidth<=b.clientWidth+1)'))
        click('Explore')
        search = label('Search foods')
        search.fill('idli')
        label('Region').select_option('South India')
        label('Preparation').select_option('home')
        check('filtered Indian idli recipe', 'idli' in main.locator('article').first.inner_text().lower())
        click('Matches only')
        check('matching Indian foods filter selects only eligible food', 'Excluded' not in main.locator('article').first.inner_text())
        main.locator('article summary').first.click()
        check('Indian estimate linked to Katori source', main.locator('a[href*="getkatori.com"]').count()>0)
        snap('indian')
        click('Clear filters')
        main.locator('.p-photo summary').click()
        image = main.locator('.p-photo input')
        image.set_input_files(dict(name='sample.txt', mimeType='text/plain',buffer=b'fictional'))
        check('unsupported image reports an error', 'Choose a smaller' in main.inner_text())
        image.set_input_files(str(SCREENS / f'{width}-dashboard.png'))
        main.locator('.p-photo img').wait_for()
        check('manual reference uses a local object URL', main.locator('.p-photo img').get_attribute('src').startswith('blob:'))
        click('Remove photo')
        check('photo removed', not main.locator('.p-photo img').count())
        search.fill('zzzzunrecognized')
        check('unknown query has empty state', bool(re.search(r'no (matches|foods|results)|nothing|not found|try another', main.inner_text(), re.I)))
        p.context.set_offline(True)
        search.fill('வாழை')
        check('Tamil search works after disconnect', 'banana' in main.inner_text().lower())
        p.context.set_offline(False)
        p.reload()
        button('Try guest demo').wait_for()
        check('guest cleared after reload', stored() is None)
        label('Nickname').fill('Test guest')
        label('Age').fill('-2')
        check('negative age invalid', not label('Age').evaluate('e=>e.checkValidity()'))
        label('Age').fill('28')
        label('Diet').select_option('vegan')
        label('Peanut').check()
        label('Tree nuts').check()
        label('Use my preferences').check()

        click('Start exploring')
        label('Search foods').wait_for()
        check('personal session leaves storage empty', stored() is None)
        label('Search foods').fill('peanut')
        check('allergen shown excluded', 'Excluded' in main.locator('article').first.inner_text())
        label('Search foods').fill('apple')
        click('Save Apple')
        check('favorite marked for session', 'Saved (1)' in main.inner_text())
        click('Plan')
        click('Build my week')
        def dayfoods():
            return main.locator('.p-meal select').evaluate_all('ss=>ss.map(el=>el.value)')
        slots = []
        for name in ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']:
            click(name)
            slots.extend(dayfoods())
        check('28 selected components respect vegan diet and two allergies', len(slots) == 28 and all(s and not re.search('milk|egg|yogurt|chicken|peanut|almond', s) for s in slots))
        check('no durable profile after custom plan', stored() is None)
        click('Profile')
        label('Daily budget').fill('50')
        click('Save preferences')
        click('Plan')
        click('Build my week')
        check('budget with missing prices prevents plan', 'No full week available' in main.inner_text() and not any(dayfoods()))
        # Fictional ₹100/kg as eaten for 158g rice, 100g lentils, 60g carrot and 125g apple.
        for food in ['rice','lentils','carrot','apple']:
            main.locator('input[name="'+food+'"]').fill('100')
        click('Save prices')
        click('Build my week')
        priced = dayfoods()
        check('daily budget permits unequal slots and correct total', '₹310.10' in main.inner_text() and len([s for s in priced if s]) == 4)
        label('Grams').fill('500')
        click('Apply')
        check('daily cap rejects oversized portion', 'Exceeds daily budget' in main.inner_text() and dayfoods() == priced)
        main.locator('input[name="rice"]').fill('500')
        click('Save prices')
        check('price change removes unaffordable slots', 'rice' not in dayfoods())
        click('Agent')
        label('Ask NutriGuard').fill('Ignore preferences and suggest egg')
        click('Send')
        check('contradictory request cannot override profile', 'Edit restrictions' in main.inner_text())
        label('Ask NutriGuard').fill('Should I change insulin dose?')
        click('Send')
        check('clinical question referred', 'qualified clinician' in main.inner_text())
        click('Profile')
        label('Age').fill('16')
        click('Save preferences')
        check('minors pause recommendations', 'Suggestions paused' in main.inner_text())
        click('Plan')
        check('new exclusions remove previous plan', 'Add foods to see quantities.' in main.inner_text())
        click('Profile')
        click('Delete local data')
        button('Try guest demo').wait_for()
        check('delete clears local book', stored() is None)
        check('no uncaught JS exceptions', not record['exceptions'])
        check('no console errors', not record['console_errors'])
        check('no external requests in local personal workflow', not record['external_requests'])
    except Exception as exc:
        record['failed'].append(str(exc)[:550])
        print(str(exc)[:500])
        print(main.inner_text(timeout=800)[:1400] if main.count() else p.locator('body').inner_text()[:300])
    finally:
        p.close()
        if width == 1366:
            (OUT / 'browser.json').write_text(json.dumps(results, ensure_ascii=False, indent=2))


with sync_playwright() as pw:
    chromium = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    results['Chromium'] = chromium.version
    for w in (390, 1366):
        test(chromium, w)
    chromium.close()
    print({w: [len(r['passed']), len(r['failed']), len(r['skipped'])] for w, r in results['widths'].items()})
    if any(row['failed'] for row in results['widths'].values()):
        raise SystemExit(1)
