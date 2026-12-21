from pathlib import Path
import base64,hashlib
game=Path('Opici-ostrov-4.2.0.html')
data=game.read_bytes()
assert b'__inspect' not in data and data.count(b'4.2.0')>=3
out=Path('../../output')
public=out/'game'
for folder in [out,public]:
 (folder/game.name).write_bytes(data)
wrapper=Path('../download411/save.template').read_text().replace('4.1.1','4.2.0').replace('2,04 MB',f'{len(data)/1e6:.2f} MB'.replace('.',',')).replace('PAYLOAD',base64.b64encode(data).decode())
for page in ['ulozit-420.html','stahnout-420.html']:
 (public/page).write_text(wrapper)
print(len(data),hashlib.sha256(data).hexdigest())

