# Cairo stadium reference register

- Camera and seating reference: Cairo_International_Stadium_2019.jpg and Cairo_Stadium_Afcon_u23_2019.jpg, both downloaded for review from Wikimedia Commons. Links and the on-site photograph credits are in output/credits.html. Photo files for study are not redistributed.
- Source checksums (SHA-256) for the above photographs, in order:
  d194869d42fdb09416763f76c79a258acebaaf342314b6c3c5042feab0373bbe
  a2a4b47dad350ca198cd9c1eb557b9039a2bda2357bdf12aaaa5deaab0df48d6
- Work/outline.json: 62 vertices, about 267 × 220 m across in local axes. Origin is the bounding box centre of OSM way 24959847. Work/grounds.json: 233 local features including 85 paths, 42 service roads, 18 stairways, 38 building outlines, 50 green areas. These two derived databases and the OSM XML extract get4 are © OpenStreetMap contributors under ODbL 1.0, https://www.openstreetmap.org/copyright . To regenerate the local-coordinate data run python dims.py and python landscape.py from work. The circulation strip uses an outward offset to fit around the existing model. Heights, vegetation and facade detailing are illustrative. No official access routes are represented.
- Blender 4.3.2: open work/pavilion.blend. Running blender -b -t 2 --python pavilion.py from work rebuilds the structure and writes output/cairo/pavilion.glb. Width of 88 m, projection of 24 m and 14 lighting banks are design estimates guided by the night photograph. The roof is hidden in selection modes so it cannot intercept seat picking.
- No official seat numbering, sightline survey or calibrated elevations were available. The base model retains its previous coordinates and two seating levels. Additional geometry is loaded in LIVE only. No spectator or weather simulation.
