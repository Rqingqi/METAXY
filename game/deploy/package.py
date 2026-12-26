from pathlib import Path
import tarfile, re
root=Path(__file__).resolve().parents[2]
game=root/'game'
assets=['Demo-Art01','Arrival-Art02','Pixel-Home02','Pixel-Scenes01','Pixel-Walk01']
files=set()
for folder in assets:
 for f in (root/folder).rglob('*.png'):
  if folder=='Demo-Art01' and f.relative_to(root/folder).parts[0] in {'ArrivalQA','Guide02','Guide04','Guide05','Opening07','Panels02','Panels04','PhoneAct01','Play01'}:continue
  if re.fullmatch(r'[a-zA-Z0-9_/-]+\.png',f.relative_to(root).as_posix()): files.add(f)
for f in ['Demo-Art01/Guess100/Answers.json','Demo-Art01/Panels03/fusion-pixel-12px-proportional-zh_hans.ttf.woff2']:
 files.add(root/f)
for f in ['index.html','stars.html','stage.css','witch-intro.webm','memory-examples.json','soup.json','soup-schema.sql','package.json']:
 files.add(game/f)
for f in game.glob('*.js'):
 if f.name in {'app.js','arrivalbeats.js','admin.js','auth.js','backup.js','book-catalog.js','sticker-catalog.js','conversation.js','daily.js','delivery.js','play.js','sfx.js','registry.js','runtime.js','server.js','storage.js','storydata.js','world-memory.js','soup-bank.js','soup-session.js'} or f.name.startswith('memory-') or f.name=='memory.js':files.add(f)
for folder in ['modules','moderation','deploy']:
 for f in (game/folder).iterdir():
  if f.is_file() and (f.suffix in ['.js','.md','.json','.sh','.timer','.service','.conf'] or f.name=='LICENSE'):files.add(f)
if (game/'soup.json').is_file():files.add(game/'soup.json')
target=root/'metaxy-demo.tar.gz'
tmp=target.with_suffix('.tmp')
with tarfile.open(tmp,'w:gz',compresslevel=1) as tar:
 for f in sorted(files):
  if f.is_symlink() or not f.resolve().is_relative_to(root):raise ValueError(f)
  tar.add(f,arcname=f.relative_to(root).as_posix(),recursive=False)
with tarfile.open(tmp) as tar:
 names=[]
 for entry in tar:
  names.append(entry.name)
  if entry.name.startswith('game/'):assert tar.extractfile(entry).read()==(root/entry.name).read_bytes(),entry.name
 assert not any(re.search(r'accounts/|ds-test-data/|\.sqlite|\.local$|\.env$|node_modules/',n) for n in names)
 assert {'game/book-catalog.js','game/modules/books.json','game/soup.json'} <= set(names)

tmp.replace(target)
print(len(names),target.stat().st_size)




