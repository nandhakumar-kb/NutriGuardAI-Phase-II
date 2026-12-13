"""Run against dist/ with an ephemeral loopback port and a disposable team database.

Requires Playwright for Python and Chromium. Set CHROMIUM for custom executable.
"""
from pathlib import Path
import json
import os
import secrets
import sys
import tempfile
import threading

from playwright.sync_api import sync_playwright


def button(page, text):
    return page.get_by_role('button', name=text, exact=True)


def fill(page, values):
    for label, value in values.items():
        page.locator("fieldset > div:first-of-type").get_by_label(label, exact=True).fill(str(value))


def run(browser, base):
    errors = []
    passwords = {role: secrets.token_urlsafe(18) for role in
                 ('manager', 'student', 'cook', 'farmer', 'driver', 'store', 'processor')}

    def sign_in(role, width):
        page = browser.new_page(viewport={'width': width, 'height': 875})
        page.set_default_timeout(7000)
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(base + '/chain')
        button(page, 'Team sign in').click()
        page.locator('[name=name]').fill('fixture-' + role)
        page.locator('[name=password]').fill(passwords[role])
        button(page, 'Set up team' if role == 'manager' else 'Sign in').click()
        page.get_by_text(f'fixture-{role} · {role}', exact=True).wait_for()
        return page

    def state(page):
        r = page.request.get(base + '/api/chain/state?room=Lunch1')
        assert r.ok and r.headers['cache-control'] == 'no-store'
        return r.json()

    manager = sign_in('manager', 1366)
    manager.get_by_text('Service rooms & team', exact=True).click()
    for role, password in passwords.items():
        if role == 'manager':
            continue
        manager.locator('[name=name]').fill('fixture-' + role)
        manager.locator('[name=password]').fill(password)
        manager.locator('[name=role]').select_option(role)
        button(manager, 'Create account').click()
        manager.get_by_text(f'fixture-{role} ({role})').wait_for()
    assert len(state(manager)['users']) == 7
    print('PASS manager setup and six staff/student accounts', flush=True)

    student = sign_in('student', 390)
    assert state(student)['users'] == []
    assert student.request.post(base + '/api/chain/user', headers={'Origin': base},
                                data=dict(name='Other', password=passwords['student'], role='manager')).status == 403
    fill(student, {'Meal date': '2026-12-15', 'Dish request · optional': 'Rice'})
    button(student, 'Save attendance').click()
    student.get_by_text('Recorded · Eating here Rice').wait_for()
    button(manager, 'Refresh').click()
    manager.get_by_text('Service rooms & team', exact=True).click()
    fill(manager, {
        'Week starting Monday': '2026-12-14', 'Inputs dated': '2026-12-13',
        'Source of prices, recipes and nutrients': 'Synthetic test fixture',
        'Extra confirmations': 19, 'Service capacity': 20, 'Batch size': 10,
        'Dish': 'Test rice', 'Grams per plate': 100, 'Crop name': 'Rice',
        '₹ per kg': 50, 'Stock kg': 2, 'Yield %': 100,
        'Energy kcal': 360, 'Protein g': 7, 'Fibre g': 1,
    })
    manager.get_by_text('Dish requests · Rice').wait_for()
    button(manager, 'Publish service').click()
    manager.get_by_text('Published service. Check supply before cooking.').wait_for()
    button(student, 'Refresh').click()
    student.get_by_text('Published service. Check supply before cooking.').wait_for()
    voted, published = state(student)['events']
    assert voted['actor'] == 'fixture-student' and published['actor'] == 'fixture-manager'
    assert published['data']['servings'] == 20 and published['data']['needs'][0]['kg'] == 0
    print('PASS mobile vote and desktop publication with 20 servings covered by stock', flush=True)

    cook = sign_in('cook', 390)
    button(cook, 'Kitchen').click()
    for count in [10, 20]:
        button(cook, 'Record batch').click()
        cook.get_by_text(f'{count} of 20 cooked', exact=True).wait_for()
    button(cook, 'Review').click()
    for name, value in dict(served=19, short=0, pan=0.1, plate=0.05, redistributed=0, compost=0.1).items():
        cook.locator(f'[name={name}]').fill(str(value))
    cook.once('dialog', lambda dialog: dialog.accept())
    button(cook, 'Close service').click()
    button(cook, 'Close service').wait_for(state='detached')
    button(student, 'Refresh').click()
    button(student, 'Review').click()
    student.locator('[name=rating]').fill('4')
    student.locator('[name=comment]').fill('Fixture feedback')
    button(student, 'Send feedback').click()
    student.get_by_text('4/5 · Fixture feedback').wait_for()
    button(manager, 'Refresh').click()
    manager.get_by_text('6 records', exact=False).wait_for()
    button(manager, 'Trace').click()
    with manager.expect_download() as export:
        button(manager, 'Export records').click()
    records = json.loads(export.value.path().read_text())
    assert records['events'] == state(cook)['events']
    assert [r['kind'] for r in records['events']] == ['vote', 'plan', 'batch', 'batch', 'review', 'feedback']
    for page in (manager, student, cook):
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        button(page, 'Sign out').click()
        page.get_by_role('heading', name='Team sign in').wait_for()
        assert state(page)['events'] == [] and state(page)['actor'] is None
    assert not errors, errors
    print('PASS two batches, service closure, feedback, trace export and logout', flush=True)


def main():
    root = Path(__file__).resolve().parents[1]
    sys.path.insert(0, str(root))
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        # Isolate the database before the service reads its configuration.
        os.environ['CHAIN_DB'] = str(Path(tmp) / 'team.sqlite')
        from local import server
        server.chain.initialize()
        with server.ThreadingHTTPServer(('127.0.0.1', 0), server.Preview) as http:
            threading.Thread(target=http.serve_forever, daemon=True).start()
            try:
                browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
                try:
                    run(browser, f'http://127.0.0.1:{http.server_port}')
                finally:
                    browser.close()
            finally:
                http.shutdown()


if __name__ == '__main__':
    main()
