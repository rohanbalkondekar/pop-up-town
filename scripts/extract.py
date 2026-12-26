"""Run from the project root with blender -b -t 3 -P scripts/extract.py.
Read each original in memory. No render, save or external textures."""
import bpy as b, bmesh, json, gzip, os, math
from mathutils import Matrix
root = os.getcwd()
def load(name,frame):
    global objects, meshes, palette, deps
    b.ops.wm.open_mainfile(filepath=os.path.join(root,'source-scenes',name+'-wide.blend'),load_ui=False)
    b.context.scene.frame_set(frame)
    objects=b.data.objects
    meshes={}
    palette=[]
    deps=b.context.evaluated_depsgraph_get()

def swizzle(v):
    return [v.x,v.z,-v.y]

def export(name,pivot,exclude=(),space=None,score=0):
    pivot=objects[pivot] if isinstance(pivot,str) else pivot
    inv=(space if space is not None else pivot.matrix_world).inverted()
    verts=[]; indices=[]
    def visit(o):
        if o.name.startswith(exclude):return
        for c in o.children:visit(c)
        if o.type not in ('MESH','CURVE') or o.hide_render:return
        mat=o.active_material
        if not mat:return
        rgb=mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value
        entry=[mat.name]+[round(c*4096) for c in rgb[:3]]
        if entry not in palette:palette.append(entry)
        color=palette.index(entry)
        ev=o.evaluated_get(deps)
        me=ev.to_mesh()
        transform=inv@o.matrix_world
        if score:
            lo,hi=map(lambda f:f((transform@v.co).z for v in me.vertices),(min,max))
            if lo<score<hi:
                bm=bmesh.new()
                bm.from_mesh(me)
                bm.transform(transform)
                bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),
                    plane_co=(0,0,score),plane_no=(0,0,1),dist=1e-6)
                bm.to_mesh(me)
                bm.free()
                transform=Matrix.Identity(4)
        normal=transform.to_3x3().inverted_safe().transposed()
        lut={}
        def index(i,n=None):
            v=me.vertices[i]
            key=(i,tuple(n) if n else None)
            if key not in lut:
                lut[key]=len(verts)//7
                verts.extend([round(a*10000) for a in swizzle(transform@v.co)])
                verts.extend([round(a*127) for a in swizzle((normal@(n or v.normal)).normalized())]+[color])
            return lut[key]
        # Original rounded boxes have ten rings of twenty vertices. Keep the
        # long straight portions and the middle of each bevel.
        if len(me.vertices)==200 and len(me.polygons)==182 and me.polygons[0].use_smooth:
            rows=[[index(y*20+5*x+j) for x in range(4) for j in (0,2,4)] for y in (0,2,4,5,7,9)]
            for low,high in zip(rows,rows[1:]):
                for i in range(12):
                    indices.extend([low[i-1],low[i],high[i],high[i],high[i-1],low[i-1]])
            for row in (rows[0][::-1],rows[-1]):
                for i in range(1,11):indices.extend([row[0],row[i],row[i+1]])
        else:
            me.calc_loop_triangles()
            for t in me.loop_triangles:
                for i in t.vertices:indices.append(index(i,None if t.use_smooth else t.normal))
        ev.to_mesh_clear()
    visit(pivot)
    meshes[name]=[verts,indices]
def save(name):
    print(name,[(k,len(v[1])//3) for k,v in meshes.items()])
    with gzip.GzipFile(os.path.join(root,'public',name+'.mesh'),'wb',mtime=0) as f:
        f.write(json.dumps([palette,meshes],separators=(',',':')).encode())
load('Paper-Town',188)
export('room','THE READING ROOM',('Dust','Shadow leaves','Twisted cable','Socket','Lamp','Desk','Brass desk lamp','Mail for','Pen','Reference books'))
for n,p in [('lamp','Brass desk lamp'),('stack','Reference books'),('pen','Pen'),('letter','Mail for the bindery'),('plane','A paper message'),('eyes','Glance')]:export(n,p)
export('bot','02  The librarian',('Eye','Zero','Two'))
for o in objects['A LITTLE CITY'].children:
    if o.name[0].isdigit():export('house'+o.name[1],o,score=[0,2.91,1.54,1.27,.97,1.03,1][int(o.name[1])])
    elif o.name.startswith('Evergreen'):export(o.name,o)
save('town')
load('Tree',212)
tree=objects['01 | words taking root']
export('trunk',tree,('Crease 1','Falling scrap'),score=1.28)
for i,o in enumerate(o for o in objects if o.name.startswith('Crease 1')):
    export('branch'+str(i),o,space=tree.matrix_world,score=2.25)
save('tree')
load('Hours',155)
for i in range(11):
    foot=objects['Clock '+str(i)]
    export('clock'+str(i),foot,('Second','Hour','Pendulum'),score=.24)
    for child in objects['Dial '+str(i)].children:
        if child.name.startswith(('Hour','Second','Pendulum')):
            export(child.name.split('.')[0]+str(i),child)
for i,o in enumerate(o for o in objects if o.name.startswith('Ratchet')):
    export('gear'+str(i),o)
save('clocks')
