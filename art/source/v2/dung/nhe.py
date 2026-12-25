# Bản ít tam giác của các mẫu nặng, đọc từ cay.blend. Chạy: blender -b out/cay.blend --python py/nhe.py
import bpy, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ra = []
for goc, ten, ti in (('da0', 'da0_nho', .2), ('da1', 'da1_nho', .2), ('tauco', 'tauco_nhe', .3), ('dua', 'dua_nhe', .55)):
    o = bpy.data.objects[goc]
    n = o.copy(); n.data = o.data.copy(); n.name = ten; bpy.context.scene.collection.objects.link(n)
    m = n.modifiers.new('bot', 'DECIMATE'); m.ratio = ti
    bpy.context.view_layer.objects.active = n
    bpy.ops.object.select_all(action='DESELECT'); n.select_set(True)
    bpy.ops.object.modifier_apply(modifier='bot'); ra.append(n)
bpy.ops.object.select_all(action='DESELECT')
for o in ra: o.select_set(True); print('NHE', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
bpy.ops.export_scene.gltf(filepath=os.path.join(R, 'web', 'a', 'nhe.glb'), use_selection=True, export_yup=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_apply=False, export_image_format='NONE')
