import os, sys, pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from core import build
from playwright.sync_api import sync_playwright
import tempfile,threading
from pathlib import Path
with tempfile.TemporaryDirectory() as t, sync_playwright() as p:
 s=build('127.0.0.1',0,t+'/db')
 threading.Thread(target=s.serve_forever,daemon=True).start()
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 url='http://127.0.0.1:'+str(s.server_port)+'/'
 a=b.new_page(viewport={'width':1440,'height':960})
 m=b.new_page(viewport={'width':375,'height':812})
 a.goto(url+'#'+s.key)
 m.goto(url)
 m.fill('input',s.key)
 m.click('form button')
 m.click('[data-a=away]')
 a.get_by_text('客厅窗未关，请离家前确认。',exact=True).wait_for(timeout=6500)
 a.click('[data-a=window]')
 m.get_by_text('客厅窗已关。',exact=True).wait_for(timeout=6500)
 assert m.evaluate('document.documentElement.scrollWidth')==375
 m.goto(Path('index.html').resolve().as_uri())
 m.click('[data-a=away]')
 m.locator('#notice').get_by_text('客厅窗未关，请离家前确认。').wait_for()
 print('PASS pair, mobile->desktop, desktop->mobile, 375px, offline')
 b.close();s.shutdown()
