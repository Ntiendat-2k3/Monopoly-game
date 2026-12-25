import bpy, sys
out = sys.argv[sys.argv.index('--') + 1]
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
    if o.type == 'MESH': o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_yup=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_apply=False, export_image_format='NONE')
print('XUAT', len(bpy.context.selected_objects))
