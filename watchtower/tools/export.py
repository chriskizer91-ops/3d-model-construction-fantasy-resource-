import sys, time, base64
from playwright.sync_api import sync_playwright
out = sys.argv[1]; stage = int(sys.argv[2]) if len(sys.argv) > 2 else 6
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 800, 'height': 600})
    pg.goto('file:///home/claude/tower/out/index.html')
    pg.wait_for_function('window.__twReady === true || window.__twError', timeout=300000)
    pg.evaluate(f"() => window.__tw.setStage({stage})")
    b64 = pg.evaluate("""() => new Promise((res) => window.__tw.exportGLB((buf) => {
        const u8 = new Uint8Array(buf); let s = ''; const CH = 0x8000;
        for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
        res(btoa(s)); }))""")
    open(out, 'wb').write(base64.b64decode(b64))
    b.close()
print('wrote', out)
