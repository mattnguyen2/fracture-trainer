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
The source files are not in the repo; see section 2 of the spec.
