from pathlib import Path
import subprocess,json,re
def file(x):return Path(x).read_text()
s=file('prev.js').replace('4.1.1','4.2.0')
def rep(a,b,n=1):
 global s
 assert s.count(a)==n,(a,s.count(a))
 s=s.replace(a,b)
def cut(a,b,c=''):
 global s
 i=s.index(a);j=s.index(b,i);s=s[:i]+c+s[j:]
def before(a,b):rep(a,b+'\n'+a)
def after(a,b):rep(a,a+'\n'+b)
for f in ['base','animal','climate','camera','quests','arena']:
 if Path(f+'.py').exists():exec(file(f+'.py'))
Path('main.js').write_text(s)
subprocess.run(['../v4/node_modules/.bin/esbuild','main.js','--bundle','--format=iife','--target=es2020','--minify-whitespace','--minify-syntax','--legal-comments=inline','--outfile=compiled.js'],check=True)
code=file('compiled.js')
v=file('../v411/Opici-ostrov-4.1.1.html')
header=v.split('<script>')[0].replace('4.1.1','4.2.0')
header=header.replace('</style>','\n'.join(file(k) for k in sorted(Path('.').glob('*.css')))+'</style>')
end=v.split('</script>')[-1]
def emit(code):return header+'<script>\n'+code+'\n</script>'+end
assert code.endswith('})();\n') and '</script' not in code.lower()
Path('Opici-ostrov-4.2.0.html').write_text(emit(code))
Path('test.html').write_text(emit(code[:-6]+'''\nwindow.__inspect=(source,arg)=>{let x=eval(source);return typeof x==="function"?x(arg):x};\n})();\n'''))
