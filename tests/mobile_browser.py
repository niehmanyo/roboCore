"""Run from the repo root with Playwright and Chromium. No real models or devices."""
import os
import sys
import tempfile
import threading
from pathlib import Path
from unittest.mock import Mock
from playwright.sync_api import sync_playwright, expect

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from core import build

with tempfile.TemporaryDirectory() as t, sync_playwright() as p:
    server=build('127.0.0.1',0,t+'/db')
    server.agent.model.classify=Mock(side_effect=TimeoutError)
    server.host_status.client.request=Mock(side_effect=TimeoutError)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
    url=f'http://127.0.0.1:{server.server_port}/mobile'
    phone=browser.new_page(viewport={'width':375,'height':812})
    mac=browser.new_page(viewport={'width':1280,'height':840})
    errors=[]
    for page in (mac,phone):
        page.on('pageerror',lambda error:errors.append(error))
        page.set_default_timeout(5000)
    mac.goto(url+'#owner='+server.key)
    code=server.pairing.code
    phone.goto(url+'#'+code)
    expect(phone.locator('#link')).to_have_text('已连接')
    expect(phone.locator('#model')).to_contain_text('不可达',timeout=8000)
    assert phone.url==url
    phone.reload()
    phone.get_by_text('离家模式',exact=True).click()
    phone.locator('#cancel').click()
    expect(phone.locator('#feed')).to_contain_text('已取消')
    assert server.core.run()[1]['lamp']
    phone.locator('#text').fill('关闭书房灯')
    phone.locator('#text').press('Enter')
    phone.locator('#approve').click()
    expect(mac.locator('#home')).to_contain_text('书房灯灭',timeout=6500)
    expect(phone.locator('#feed')).to_contain_text('规则回退')
    assert phone.evaluate('document.documentElement.scrollWidth')==375
    if os.getenv('PREVIEW'):
        phone.screenshot(path='/tmp/ultron-phone.png',full_page=True)
    phone.on('dialog',lambda d:d.accept())
    phone.locator('#logout').click()
    expect(phone.locator('#pair')).to_be_visible()
    phone.goto(url+'#'+code)
    if phone.url.endswith('#'+code):
        phone.reload()
    expect(phone.locator('#error')).to_contain_text('无效')
    assert not errors,errors
    print('PASS mobile pairing, reload, cancel, confirm, cross-screen sync, logout and replay')
    browser.close()
    server.shutdown()
    server.server_close()
