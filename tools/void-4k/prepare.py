from pathlib import Path
from PIL import Image, ImageFilter
root=Path(__file__).resolve().parent
refs=root.parent
for src,name in [('front.webp','front.gray'),('pair.webp','pair.gray')]:
 im=Image.open(refs/src).convert('L');assert im.size==(1254,1254);(root/name).write_bytes(im.tobytes())
# Physical base rendered at master resolution; the second pass provides a smooth
# irradiance map, rendered for the same body, from which the artwork is shaded.
base=Image.open(root/'base.png').convert('RGB')
assert base.size==(3840,2160),base.size
# modest fixed-radius noise filter on the static render. Preserve geometry edges
# and the print, which is separately sampled from the references.
base=base.filter(ImageFilter.MedianFilter(3))
(root/'base.rgb').write_bytes(base.tobytes())
ink=Image.open(root/'ink.png').convert('RGB').resize(base.size,Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.85))
(root/'ink.rgb').write_bytes(ink.tobytes())
