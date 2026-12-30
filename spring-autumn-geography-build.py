import json, math, subprocess, base64, io, hashlib, os
from osgeo import ogr
from pyproj import CRS,Transformer
from PIL import Image,ImageOps
P='+proj=lcc +lat_1=28 +lat_2=40 +lat_0=34 +lon_0=113.5 +R=6371008.8 +units=m +no_defs'
T=Transformer.from_crs('EPSG:4326',CRS.from_proj4(P),always_xy=True)
W,H=1200,1047
X0,X1,Y1=-1050000,1150000,970000
S=W/(X1-X0);Y0=Y1-H/S
def project(lon,lat):
 x,y=T.transform(lon,lat);return [round((x-X0)*S,3),round((Y1-y)*S,3)]
def geom_project(g):
 typ=g['type']; c=g['coordinates']
 def p(x):return project(*x[:2])
 def nested(c,d):return p(c) if d==0 else [nested(x,d-1) for x in c]
 d={'Point':0,'MultiPoint':1,'LineString':1,'MultiLineString':2,'Polygon':2,'MultiPolygon':3}[typ]
 return ogr.CreateGeometryFromJson(json.dumps({'type':typ,'coordinates':nested(c,d)}))
def path(g,polygons=True):
 t=g.GetGeometryName()
 if t in ('POLYGON','MULTIPOLYGON','GEOMETRYCOLLECTION','MULTILINESTRING'):
  return ''.join(path(g.GetGeometryRef(i),polygons) for i in range(g.GetGeometryCount()))
 if t in ('LINESTRING','LINEARRING'):
  ps=g.GetPoints()
  if len(ps)<2:return ''
  return 'M'+'L'.join(f'{p[0]:.1f},{p[1]:.1f}' for p in ps)+('Z' if t=='LINEARRING' or polygons else '')
 return ''
def make_poly(pts):
 r=ogr.Geometry(ogr.wkbLinearRing)
 for x,y in pts:r.AddPoint_2D(x,y)
 r.AddPoint_2D(*pts[0]);g=ogr.Geometry(ogr.wkbPolygon);g.AddGeometry(r);return g
view=make_poly([(0,0),(W,0),(W,H),(0,H)])
def clip(poly,a,b,c):
 out=[]
 for i,u in enumerate(poly):
  v=poly[(i+1)%len(poly)]
  f=a*u[0]+b*u[1]-c;g=a*v[0]+b*v[1]-c
  if f<=1e-7:out.append(u)
  if (f<=1e-7)!=(g<=1e-7):
   t=f/(f-g);out.append([u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1])])
 return out
def polyring(g):return [[x,y] for x,y,*_ in g.GetGeometryRef(0).GetPoints()[:-1]]
A=json.load(open('anchors.json'))
# Correct several well-established modern locality proxies, retaining approximate ancient location language. 
# Not archaeological GPS points: rounded modern municipal/counties or historic-site vicinities.
overrides={'wanqiu':(114.88,33.73),'shangcai':(114.26,33.26),'xincai':(114.98,32.75),'zhoulai':(116.71,32.71),
'xinzheng':(113.74,34.40),'luoyang':(112.45,34.68),'qufu':(116.99,35.59),'linzi':(118.31,36.82),
'chaoge':(114.20,35.60),'gusu':(120.59,31.30),'kuaiji':(120.58,30.00),'ying':(112.19,30.41)}
points={}
for a in A:
 lon,lat=overrides.get(a['id'],(a['lon'],a['lat']))
 xy=project(lon,lat);points[a['id']]={'x':xy[0],'y':xy[1],'lon':lon,'lat':lat}
# Land shape: true modern Natural Earth polygons clipped to view; no modern borders.
land=ogr.Geometry(ogr.wkbMultiPolygon)
for f in json.load(open('ne_10m_land.json'))['features']:
 g=geom_project(f['geometry']).Intersection(view)
 for k in ([g] if g.GetGeometryName()=='POLYGON' else [g.GetGeometryRef(i) for i in range(g.GetGeometryCount())]):
  if k.GetGeometryName()=='POLYGON' and k.GetArea()>0.2:land.AddGeometry(k)
land=land.UnionCascaded().SimplifyPreserveTopology(.33)
# Compact influence footprint: a 95 km buffered hull limits claims outside the historical anchor region.
m=ogr.Geometry(ogr.wkbMultiPoint)
for v in points.values():
 p=ogr.Geometry(ogr.wkbPoint);p.AddPoint_2D(v['x'],v['y']);m.AddGeometry(p)
hull=m.ConvexHull().Buffer(95e3*S,10).Intersection(view)
poly=polyring(hull);cells={};edges=[]
for aid,a in points.items():
 cell=[p[:] for p in poly]
 for bid,b in points.items():
  if aid==bid:continue
  nx=b['x']-a['x'];ny=b['y']-a['y'];c=(b['x']**2+b['y']**2-a['x']**2-a['y']**2)/2
  cell=clip(cell,nx,ny,c)
 cells[aid]=[[round(x,3),round(y,3)] for x,y in cell]
for i,(aid,a) in enumerate(points.items()):
 for bid,b in list(points.items())[i+1:]:
  nx=b['x']-a['x'];ny=b['y']-a['y'];c=(b['x']**2+b['y']**2-a['x']**2-a['y']**2)/2;nn=math.hypot(nx,ny)
  v=[p for p in cells[aid] if abs(nx*p[0]+ny*p[1]-c)/nn<.005]
  if len(v)<2:continue
  pair=max(((p,q) for p in v for q in v),key=lambda pq:math.dist(*pq))
  if math.dist(*pair)<.8:continue
  line=ogr.Geometry(ogr.wkbLineString)
  for p in pair:line.AddPoint_2D(*p)
  if line.Intersection(land).Length()>.5:edges.append({'a':aid,'b':bid,'z':pair})
rivers=[]
for f in json.load(open('ne_10m_rivers_lake_centerlines.json'))['features']:
 p=f['properties'];g=geom_project(f['geometry']).Intersection(view).Simplify(.22)
 if g.IsEmpty() or g.Length()<1:continue
 n=p.get('name_en') or p.get('name') or 'River'
 rivers.append({'name':n,'rank':p.get('scalerank',6),'d':path(g,False),'length':round(g.Length(),2)})
lakes=[]
for f in json.load(open('ne_10m_lakes.json'))['features']:
 p=f['properties'];g=geom_project(f['geometry']).Intersection(view).SimplifyPreserveTopology(.25)
 if g.IsEmpty() or g.GetArea()<.12:continue
 name=p.get('name_en') or p.get('name') or 'Lake'
 cls=p.get('featurecla') or ''
 # No reservoir or modern dam basin is shown as ancient water; omit classified artificial reservoirs.
 if 'reservoir' in cls.lower() or p.get('dam_name') not in (None,''):continue
 lakes.append({'name':name,'d':path(g),'class':cls})
def line(coords):return 'M'+'L'.join(','.join(f'{v:.1f}' for v in project(*p)) for p in coords)
grid=[]
for lon in range(104,125,2):grid.append({'name':str(lon)+'°E','d':line([(lon,lat/10) for lat in range(245,435)])})
for lat in range(26,43,2):grid.append({'name':str(lat)+'°N','d':line([(lon/10,lat) for lon in range(1010,1260)])})
# This is an explanatory corridor informed by sedimentary evidence, not digitized palaeo river centerline.
# Use a broad translucent historical corridor rather than a precise replacement route.
paleo=line([(113.7,35.0),(114.2,35.7),(114.55,36.55),(114.75,37.35),(115.15,38.1),(116.15,38.85),(117.1,39.1)])
subprocess.run(['gdalwarp','-overwrite','-q','-t_srs',P,'-te',str(X0),str(Y0),str(X1),str(Y1),'-ts','1200','1047','-r','bilinear','relief/SR_50M.tif','relief-crop.tif'],check=True)
im=Image.open('relief-crop.tif').convert('L'); # topographic signal applied as translucent terrain texture
bio=io.BytesIO();im.save(bio,format='JPEG',quality=78,optimize=True);b64=base64.b64encode(bio.getvalue()).decode()
landpath=path(land)
obj={'W':W,'H':H,'metresPerUnit':1/S,'projection':P,'extent':[X0,Y0,X1,Y1],'points':points,'shape':cells,'edges':edges,'land':landpath,'rivers':rivers,'lakes':lakes,'grid':grid,'paleo':paleo,'hillshade':'data:image/jpeg;base64,'+b64,'sources':{'land':'Natural Earth ne_10m_land','rivers':'Natural Earth ne_10m_rivers_lake_centerlines','lakes':'Natural Earth ne_10m_lakes (reservoirs excluded where identified)','relief':'Natural Earth SR_50M; SRTM Plus-derived modern hillshade','paleo':'https://doi.org/10.1016/j.palaeo.2023.111909','license':'Public domain Natural Earth','hashes':{f:hashlib.sha256(open(f,'rb').read()).hexdigest() for f in ['ne_10m_land.zip','ne_10m_rivers_lake_centerlines.zip','ne_10m_lakes.zip','relief.zip']}}}
out='window.SpringAutumnGeography='+json.dumps(obj,separators=(',',':'),ensure_ascii=False)+';\n'
open('spring-autumn-geography.js','w').write(out)
print('points',len(points),'shapes',len(cells),'edges',len(edges),'river lines',len(rivers),'lakes',len(lakes),'relief JPEG',len(bio.getvalue()),'asset bytes',len(out.encode()))
print('rivers:',[x['name'] for x in rivers]);print('chen-cai center distance km',math.dist([points['wanqiu']['x'],points['wanqiu']['y']],[points['shangcai']['x'],points['shangcai']['y']])/S/1000)
print('chen-cai edges',[(e['a'],e['b']) for e in edges if {next(a['base'] for a in A if a['id']==e['a']),next(a['base'] for a in A if a['id']==e['b'])}=={'chen','cai'}])
assert all(len(c)>2 for c in cells.values())
