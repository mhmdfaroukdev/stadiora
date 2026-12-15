import xml.etree.ElementTree as ET,json,math
root=ET.parse('get4').getroot()
nodes={n.get('id'):(float(n.get('lon'))*96400,float(n.get('lat'))*111000) for n in root.findall('node')}
def points(w):
 return [(.921*y-.39*x,.921*x+.39*y) for x,y in [nodes[n.get('ref')] for n in w.findall('nd')]]
cx,cy=[(max(l)+min(l))/2 for l in zip(*points(root.find("way[@id='24959847']")))]
features=[]
for w in root.findall('way'):
 tags={t.get('k'):t.get('v') for t in w.findall('tag')}
 kind='grass' if tags.get('leisure')=='garden' or tags.get('landuse')=='grass' else 'building' if tags.get('building')=='yes' else tags.get('highway')
 if not kind:continue
 try:p=[[round(x-cx,2),round(y-cy,2)] for x,y in points(w)]
 except KeyError:continue
 if len(p)<2 or min(math.hypot(*v) for v in p)>390:continue
 features.append(dict(id=w.get('id'),kind=kind,p=p))
json.dump(features,open('grounds.json','w'),separators=(',',':'))
from collections import Counter
print(Counter(f['kind'] for f in features))
