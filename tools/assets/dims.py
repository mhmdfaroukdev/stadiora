import xml.etree.ElementTree as ET
root=ET.parse('get4').getroot()
nodes={n.get('id'):(float(n.get('lon'))*96400,float(n.get('lat'))*111000) for n in root.findall('node')}
def points(w):return [nodes[n.get('ref')] for n in w.findall('nd')]
import math
for id in ['44637021','24959847','763170942']:
 p=points(root.find("way[@id='%s']"%id))
 if id=='44637021':print([(round(x-p[0][0]),round(y-p[0][1])) for x,y in p])
 for a in [0.4,0.45,-.4,-.45]:
  print(id,a,[round(max(l)-min(l)) for l in zip(*[(math.cos(a)*x-math.sin(a)*y,math.sin(a)*x+math.cos(a)*y) for x,y in p])])
import json
p=points(root.find("way[@id='24959847']"))[:-1]
q=[(.921*y-.39*x,.921*x+.39*y) for x,y in p]
cx,cy=[(max(l)+min(l))/2 for l in zip(*q)]
outline=[[round(x-cx,2),round(y-cy,2)] for x,y in q]
print(outline[::5])
json.dump(outline,open('outline.json','w'))
