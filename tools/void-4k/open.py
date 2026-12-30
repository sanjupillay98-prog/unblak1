from pathlib import Path
root=Path(__file__).resolve().parent
code=(root/'can.py').read_text()
exec(code[:code.index('N=256;')])
profile=profile[:10]+[(.839,1.552,0),(.837,1.565,1),(.83,1.57,1),(.818,1.57,1),(.812,1.561,1),(.811,1.54,1),(.81,.08,1),(0,.08,1)]
exec(code[code.index('N=256;'):code.index('bpy.ops.object.camera_add')])
from math import sin,cos,pi
cloth=mat('Black cotton knit',(.007,.007,.008),0,.90,.014)
bs=cloth.node_tree.nodes.get('Principled BSDF')
bs.inputs['Sheen Weight'].default_value=.125
bs.inputs['Specular IOR Level'].default_value=.18
# A continuous folded, rolled textile with a soft top edge and subtle creases.
verts=[];faces=[]
sections=1150;cross=36
for i in range(sections+1):
 t=i/sections;a=t*10.7*pi+.7
 r=.064+.652*t
 r+=.013*sin(a*3+t*5)+.014*cos(2*a)+.006*sin(6*a+7*t)
 w=.059*(1-.90*max(0,(t-.977)/.023)**2)
 z=1.59+.030*sin(a*2+4*t)+.014*sin(7*a+t*11)+.004*cos(14*a)+.012*sin(a*1.31)+.04*t
 for j in range(cross):
  b=j*2*pi/cross
  rr=r+w*cos(b)
  zz=z+(.056*sin(b)+.0035*sin(18*b+sin(a*3))+.0025*sin(27*a+2*b) if j<=cross//2 else .86*sin(b))
  verts.append((rr*cos(a),rr*sin(a),zz))
  if i:
   k=i*cross+j;l=i*cross+(j+1)%cross
   faces.append((k-cross,k,l,l-cross))
faces.extend([tuple(range(cross)),tuple(range(sections*cross,(sections+1)*cross))])
mesh=bpy.data.meshes.new('Rolled tee');mesh.from_pydata(verts,[],faces);mesh.update()
roll=bpy.data.objects.new('Cotton roll',mesh);bpy.context.collection.objects.link(roll)
roll.data.materials.append(cloth)
for p in mesh.polygons:p.use_smooth=True
bpy.ops.object.camera_add(location=(0,-2.8,9.5))
camera=bpy.context.object;camera.rotation_euler=(Vector((0,0,.93))-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.type='ORTHO';camera.data.ortho_scale=2.64;scene.camera=camera
scene.render.resolution_x=scene.render.resolution_y=1600;scene.render.resolution_percentage=100;scene.cycles.samples=9
scene.render.filepath=str(root/'opened.png');bpy.ops.render.render(write_still=True)
