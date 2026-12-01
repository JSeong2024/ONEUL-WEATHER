from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
import numpy as np, io, sys, os
p=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/stage6-visual').resolve()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':440,'height':248},device_scale_factor=1)
 for base in sorted(p.glob('*-base.svg')):
  name=base.name.removesuffix('-base.svg'); imgs={}
  for mode in ['base','behind','front']:
   page.set_content('<html><body style="margin:0">'+(p/f'{name}-{mode}.svg').read_text()+'</body></html>',wait_until='load');imgs[mode]=np.array(Image.open(io.BytesIO(page.screenshot())).convert('RGB')).astype(int)
  alpha=np.array(Image.open(p/f'{name}-landscape.webp').convert('RGBA').resize((440,248),Image.Resampling.BILINEAR))[:,:,3]; opaque=alpha>=253; clear=alpha==0
  # Erode mask to avoid resampling at boundaries. Compare composited foreground to baseline.
  from scipy.ndimage import binary_erosion
  opaque=binary_erosion(opaque,iterations=2);clear=binary_erosion(clear,iterations=2)
  assert opaque.sum()>100 and clear.sum()>100,(name,opaque.sum(),clear.sum())
  diff=np.max(abs(imgs['behind']-imgs['base']),axis=2); magenta=np.array([255,0,255]);
  assert np.quantile(diff[opaque],.99)<=4,(name,np.quantile(diff[opaque],.99))
  assert np.mean(np.max(abs(imgs['behind'][clear]-magenta),axis=1)<=2)>.99,name
  assert np.all(imgs['front']==magenta),name
  print(name,'PASS',int(opaque.sum()),int(clear.sum()))
 browser.close()
