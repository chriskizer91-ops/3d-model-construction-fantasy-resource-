import subprocess, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
subprocess.run(['npx','esbuild','src/main.js','--bundle','--format=iife','--minify','--legal-comments=none','--outfile=out/app.js'], cwd=root, check=True)
js = (root/'out/app.js').read_text()
page = (root/'tools/page.html').read_text()
out = page.replace('/*APP*/', js.replace('</script', '<\\/script'))
(root/'out/broken-watchtower.html').write_text(out)
print('built', len(out)//1024, 'KB')
