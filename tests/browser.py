"""Run from the repository root. Uses a private temporary SQLite database."""
from pathlib import Path
import os,subprocess,tempfile
from playwright.sync_api import sync_playwright
with tempfile.TemporaryDirectory() as d, sync_playwright() as w:
    env={**os.environ,'PORT':'18798','DATA_DIR':d,'MODE':'demo'}
    server=subprocess.Popen(['node','--import','./tests/clock.mjs','server.mjs'],env=env,stdout=subprocess.PIPE)
    try:
        assert server.stdout.readline()
        browser=w.chromium.launch()
        page=browser.new_page(viewport={'width':390,'height':844})
        page.expose_function('advanceTest',lambda at: Path(d,'test-time').write_text(str(at)))
        page.goto('http://127.0.0.1:18798/')
        print(page.evaluate(Path('tests/flow.js').read_text()))
        browser.close()
    finally:
        server.terminate()
        server.wait()
# Both screens also run together in the isolated, clock-controlled sample.
with sync_playwright() as w:
    browser=w.chromium.launch()
    page=browser.new_page(viewport={'width':390,'height':844})
    page.goto(Path('../Dawa-Saathi-Demo.html').resolve().as_uri())
    page.wait_for_selector('[data-a=switch]')
    print(page.evaluate(Path('tests/sandbox-flow.js').read_text()))
    browser.close()
