import fs from 'fs'; import path from 'path'
const H={'User-Agent':'asset-fetch/1.0'}
const tex='aerial_beach_01 leafy_grass aerial_grass_rock painted_plaster_wall clay_roof_tiles_02 roof_tiles_14 weathered_planks corrugated_iron_02 asphalt_04 floor_pavement concrete_wall_008 palm_tree_bark reed_roof_04 cobblestone_floor_08'.split(' ')
const mod='jacaranda_tree island_tree_02 pachira_aquatica_01 namaqualand_boulder_04 namaqualand_boulder_05 boulder_01 coast_land_rocks_02 dutch_ship_medium lifebuoy fern_02 shrub_04'.split(' ')
const hdr='kloofendal_48d_partly_cloudy_puresky belfast_sunset_puresky qwantani_sunset_puresky'.split(' ')
const jobs=[]
const info=async id=>(await fetch('https://api.polyhaven.com/files/'+id,{headers:H})).json()
await Promise.all([...tex.map(async id=>{const f=await info(id);for(const [k,n] of [['Diffuse','diff'],['nor_gl','nor']]){const u=f[k]?.['1k']?.jpg?.url;if(u)jobs.push([u,`src/tex/${id}_${n}.jpg`]);else console.log('miss',id,k,Object.keys(f))}}),
...mod.map(async id=>{const f=await info(id);const b=f.gltf?.['1k']?.gltf;if(!b){console.log('miss',id);return}jobs.push([b.url,`src/mod/${id}/${id}.gltf`]);for(const [p,v] of Object.entries(b.include))jobs.push([v.url,`src/mod/${id}/${p}`])}),
...hdr.map(async id=>{const f=await info(id);jobs.push([f.hdri['1k'].hdr.url,`src/hdr/${id}.hdr`])})])
let i=0,total=0
await Promise.all(Array.from({length:12},async()=>{while(i<jobs.length){const [u,p]=jobs[i++];if(fs.existsSync(p))continue;fs.mkdirSync(path.dirname(p),{recursive:true});const b=Buffer.from(await (await fetch(u,{headers:H})).arrayBuffer());total+=b.length;fs.writeFileSync(p,b)}}))
console.log(jobs.length,(total/1e6).toFixed(1)+'MB')
