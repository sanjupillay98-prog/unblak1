import bpy, math, os, sys
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parent
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.use_denoising=False;scene.cycles.max_bounces=5
scene.render.threads_mode='FIXED';scene.render.threads=12
scene.world.color=(0.035,0.035,0.035)
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(0.11,0.115,0.12,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.22
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.resolution_x=3840;scene.render.resolution_y=2160
scene.render.resolution_percentage=100 if '--full' in sys.argv else 30
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8'
def mat(name,color,metal,rough,bump=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if bump:
  noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=370;noise.inputs['Detail'].default_value=2;noise.inputs['Roughness'].default_value=.65
  t=n.new('ShaderNodeTexCoord');l.new(t.outputs['Object'],noise.inputs['Vector'])
  b=n.new('ShaderNodeBump');b.inputs['Strength'].default_value=.24;b.inputs['Distance'].default_value=bump;l.new(noise.outputs['Fac'],b.inputs['Height']);l.new(b.outputs['Normal'],p.inputs['Normal'])
 return m
black=mat('Jet black powder finish',(.009,.009,.010),.54,.46,.002)
rim=mat('Black rolled lid',(.009,.009,.01),.55,.43,.0006)
silver=mat('Brushed raw aluminium',(.45,.47,.49),.92,.23,.0004)
ink=mat('Printed silver-white',(.68,.68,.65),.26,.42,.0008)
floor=mat('Studio sweep',(.00065,.0007,.0008),.0,.86)
# Wide straight-wall apparel tin with a full-diameter slip lid
profile=[(0,.016,1),(.79,.016,1),(.826,.019,1),(.84,.026,1),(.846,.038,1),(.846,.055,1),(.843,.061,1),(.839,.065,0),(.839,.072,0),(.839,1.525,0),(.837,1.53,1),(.822,1.533,1),(.822,1.544,1),(.845,1.544,1),(.853,1.548,1),(.858,1.555,1),(.858,1.565,1),(.855,1.57,1),(.855,1.762,1),(.854,1.774,1),(.849,1.782,1),(.838,1.788,1),(.823,1.79,1),(.802,1.79,1),(.792,1.786,1),(.785,1.781,1),(.778,1.78,1),(0,1.78,1)]
N=256;verts=[];faces=[];mats=[]
for r,z,k in profile:
 for i in range(N):
  a=2*math.pi*i/N;verts.append((r*math.sin(a),-r*math.cos(a),z))
for j in range(len(profile)-1):
 for i in range(N):
  faces.append((j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i));mats.append(profile[j][2])
mesh=bpy.data.meshes.new('Spun can body');mesh.from_pydata(verts,[],faces);mesh.update()
obj=bpy.data.objects.new('VOID can',mesh);bpy.context.collection.objects.link(obj)
for m in (black,rim,silver,ink):obj.data.materials.append(m)
for p,k in zip(mesh.polygons,mats):p.material_index=k;p.use_smooth=True
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,.015));bpy.context.object.data.materials.append(floor)
def area(name,pos,power,size,size_y,target=(0,0,1),color=(1,1,1)):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='RECTANGLE';d.size=size;d.size_y=size_y;d.color=color
 o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Key softbox',(-3.2,-4.0,4.0),420,2.2,4.5,color=(.99,.98,.97))
area('Vertical strip', (3.0,-2.0,1.9),280,.65,3.5,color=(.94,.97,1))
area('Left edge',(-2.0,2.0,2.9),430,1.15,3.7)
area('Topbox',(0,.4,5.0),120,3.4,2.3)
area('Backdrop wash',(0,4,3.5),160,4.0,3,(0,1,0))
bpy.ops.object.camera_add(location=(0,-8.0,2.39))
camera=bpy.context.object;camera.rotation_euler=(Vector((0,0,.90))-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.type='ORTHO';camera.data.ortho_scale=4.68;scene.camera=camera
# Transparent output is not needed. White pass retains same physical geometry and illumination.
scene.render.filepath=str(root/'base.png');bpy.ops.render.render(write_still=True)
for p in mesh.polygons:
 if p.material_index==0 and p.index//N==8:p.material_index=3
scene.render.resolution_percentage=35;scene.cycles.samples=4;scene.render.filepath=str(root/'ink.png');bpy.ops.render.render(write_still=True)
# camera parameters for exact orthographic ray projection
print('CAMERA',tuple(camera.location),tuple(camera.rotation_euler),camera.data.ortho_scale)
