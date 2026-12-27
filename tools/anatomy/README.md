# Anatomy model builder

Turns an Open3DModel file into a small region pack for the 3D viewer (specs/anatomy-3d.md).
Kept apart from the app so its packages never ship.

```
cd tools/anatomy && npm install
node build.mjs ../../content/anatomy/ankle.json /path/to/lower-limb.glb
```

It keeps only the meshes named in the region JSON (`structures[].nodes` and `context`), strips
**every texture and material** (required: some come from a non-commercial source), clips above
`build.clipAboveY`, simplifies to `build.maxTriangles`, compresses with meshopt, writes
`public/models/<region>.<hash>.glb`, and updates `model.src` and `model.bytes` in the JSON.
Two optional settings in `build`: `split` turns one mesh that holds several bones into one mesh each, named
`<source mesh>#<name>` in order of rising x (used for the sesamoids); `keepDetail` is a pattern for meshes too small to simplify.

It also removes the region's older files and refuses a source file whose SHA-256 does not
match `build.sourceSha256`.

After a rebuild, update the file path in ATTRIBUTION.md. Tests fail until they agree.

## Our own bones
```
node tools/anatomy/own.mjs
```
Reads the frozen files in the own-model cache, checks each against its provenance hash, and writes `content/anatomy/own-*.json` and
`public/models/own-*.glb`. It needs no packages and changes no frozen file. Do not edit those JSON files by hand: change the script or the
provenance and run it again. The regions are released: each is the `hero` or a row in one of the `groups` in `content/anatomy/index.json`. `own-body-next` and `own-lumbar` are released through `phoneGate` in the same file, which holds their phone pass (`specs/full-skeleton-view.md` section 17). To take one out, delete its row and the matching `opens` in the skeleton.
Each needs a still picture in `public/images/anatomy`, shown without WebGL: the viewer's canvas on opening, 390 x 430 px at 2x.
The source files are not in the repo; see section 2 of the spec.
