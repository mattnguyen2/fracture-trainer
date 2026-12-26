"""Metacarpals of the wrist-hand region. The CT leads; at the bases the photographs' joint lines, moved with the far carpal row, tell neighbours apart.
Same frame as wrist.py: CT mm as (slice, row, col). Never opens another model."""
import subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
import wrist
from common import CACHE, CFG, stage
from wrist import CARPALS, MM, PS, Q, S, move, to_body

H = CFG["hand"]
METACARPALS = [f"metacarpal-{i}" for i in range(1, 6)]
OTHERS = [n for n in H["beyond"] if n != "why"]
NAMES = CARPALS + METACARPALS + OTHERS  # labels 1 up
LO = np.array([b[0] for b in H["box"]]) * MM
STEP = H["stepMm"]
SHAPE = tuple(int((b[1] - 1 - b[0]) * m / STEP) + 1 for b, m in zip(H["box"], MM))


def grid():
    return np.stack(np.meshgrid(*[np.arange(n) * STEP + o for n, o in zip(SHAPE, LO)], indexing="ij"), -1).reshape(-1, 3)


def ct_fine():
    """The hand's CT with the rim error taken off, on an even grid."""
    def read(i):
        b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/ct/c_vf{i}.fre.Z"], capture_output=True, check=True).stdout
        return np.frombuffer(b[S["headerBytes"]:], ">i2").reshape(512, 512).astype(np.float32) + S["huOffset"]
    (a, b), rows, cols = H["box"]
    with ThreadPoolExecutor(8) as ex:
        v = np.stack(list(ex.map(read, range(a, b))))
    r = np.hypot(*((np.indices((512, 512)) + 0.5) * S["pixelMm"] - 240))
    v = (v - np.interp(r, CFG["rim"]["radiusMm"], CFG["rim"]["hu"]).astype(np.float32))[:, slice(*rows), slice(*cols)]
    c = nd.spline_filter(v, order=3, output=np.float32)
    out = np.empty(SHAPE, np.float32)
    ix = [np.arange(n) * STEP / m for n, m in zip(SHAPE, MM)]
    def lay(i):
        g = np.meshgrid([ix[0][i]], ix[1], ix[2], indexing="ij")
        out[i] = nd.map_coordinates(c, [x.ravel() for x in g], order=3, prefilter=False, mode="nearest").reshape(SHAPE[1:])
    with ThreadPoolExecutor(8) as ex:
        list(ex.map(lay, range(SHAPE[0])))
    return {"hu": out}


def owners(lab, moves, mids):
    """The photographs' labels brought onto the CT grid: each carpal by its row's move, the metacarpal bases with the far row. Photo label -> NAMES label."""
    g, out = grid(), np.zeros(np.prod(SHAPE), np.uint8)
    photo = CARPALS + list(Q["neighbours"])
    for row in range(2):
        m, mid = moves[row], mids[row]
        p = (g - mid - m[3:]) @ Rotation.from_rotvec(m[:3]).as_matrix() + mid - [Q["slices"][0], 0, 0]
        i = np.rint(p / PS).astype(int)
        ok = ((i >= 0) & (i < lab.shape)).all(1)
        L = np.zeros(len(g), np.uint8)
        L[ok] = lab[tuple(i[ok].T)]
        for n in CFG["fit"]["rows"][row] + (METACARPALS if row else []):
            if n in photo:
                out[(L == photo.index(n) + 1) & (out == 0)] = NAMES.index(n) + 1
    return {"own": out.reshape(SHAPE)}


def separate(hu, own):
    """Markers: the carpals as they stand, the photographs' metacarpal bases set in a little, and a line down each marrow. They flood through bone and meet at the darkest sheet between two bones."""
    import SimpleITK as sitk
    g = nd.gaussian_filter(hu, H["smoothMm"] / STEP)
    level = (wrist.dark_sheet(g) * 4).clip(0, 50000).astype(np.uint16)
    marks = np.zeros(SHAPE, np.uint8)
    for n in METACARPALS + OTHERS:
        line = (H["seeds"] | H["beyond"])[n]
        p = np.array(line, float) * MM
        q = np.vstack([a + (b - a) * np.linspace(0, 1, 2 + int(np.linalg.norm(b - a) / 0.3))[:, None] for a, b in zip(p[:-1], p[1:])])
        lo = np.maximum(((q.min(0) - 2 - LO) / STEP).astype(int), 0)
        hi = np.minimum(((q.max(0) + 2 - LO) / STEP).astype(int) + 1, SHAPE)
        w = np.argwhere(np.ones(hi - lo, bool)) + lo
        w = w[cKDTree(q).query(w * STEP + LO)[0] <= H["tubeMm"]]
        w = w[marks[tuple(w.T)] == 0]
        marks[tuple(w.T)] = NAMES.index(n) + 1
    for i in np.unique(own[own > 0]):
        m = own == i
        if NAMES[i - 1] in METACARPALS:
            m = nd.distance_transform_edt(m, sampling=STEP) > H["photoInsetMm"]
        marks[m] = i
    low = g < H["outsideHu"]
    wide = nd.label(nd.distance_transform_edt(low, sampling=STEP) > H["neckMm"])[0]  # marrow leaks out through pinholes in thin bone: only what a real opening joins is outside
    wide = wide == np.bincount(wide.ravel())[1:].argmax() + 1
    out = low & (marks == 0) & (nd.distance_transform_edt(~wide, sampling=STEP) <= H["neckMm"])
    level[out] = 60000  # soft tissue is flooded last, so it never carries one bone into another; the threshold, not the flood, says where bone ends
    lab = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(sitk.GetImageFromArray(level), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False))
    lab[out] = 0
    for D in H["leftover"]:  # a carpal's surface is already set by the photographs: bone it leaves out beside a metacarpal is the metacarpal's
        a, b = NAMES.index(D["from"]) + 1, NAMES.index(D["to"]) + 1
        w = (lab == a) & (nd.distance_transform_edt(own != a, sampling=STEP) > D["beyondMm"]) & (nd.distance_transform_edt(own != b, sampling=STEP) < D["reachMm"])
        w[:int(np.ceil((D["firstSlice"] - LO[0]) / STEP))] = False
        lab[w] = b
    return {"lab": lab.astype(np.uint8)}


def solid(hu, lab, own, i, lo):
    """One filled metacarpal: its share of the CT above the bone threshold, marrow filled."""
    T, log, ml = CFG["thresholdHu"], [], STEP ** 3 / 1000
    mine, other = lab == i, (lab > 0) & (lab != i)
    big = lambda m: (lambda pc: pc == np.bincount(pc.ravel())[1:].argmax() + 1)(nd.label(m)[0])
    ball = lambda m, r: nd.distance_transform_edt(~m, sampling=STEP) <= r
    m = big(mine & (hu > T))
    log.append(f"loose bits dropped: {((mine & (hu > T)).sum() - m.sum()) * ml:.3f} ml")
    c = np.pad(m, 6)
    c = ((nd.distance_transform_edt(ball(c, H["closeMm"]), sampling=STEP) > H["closeMm"])[6:-6, 6:-6, 6:-6] | m) & ~other
    full = nd.binary_fill_holes(c)
    for ax in range(3):  # marrow walled in on one slice in any direction is inside
        full |= np.moveaxis(np.stack([nd.binary_fill_holes(x) for x in np.moveaxis(c, ax, 0)]), 0, ax) & ~other
    log.append(f"closing added {(c & ~m).sum() * ml:.3f} ml, marrow filled {(full & ~c).sum() * ml:.2f} ml")
    deep = nd.distance_transform_edt(own == i, sampling=STEP) > H["photoInsetMm"]  # inside the photographed base by a margin: bone, however thin the CT shows its wall
    log.append(f"spongy base filled from the photographs: {(deep & ~full & ~other).sum() * ml:.3f} ml")
    full = nd.binary_fill_holes((full | deep) & ~other)
    # the wall of a metacarpal's head can be too thin for the CT to show: fill deep spongy bone from a lower-threshold copy, set in so it never moves the surface where the wall is seen
    P = H["spongy"]
    low = np.pad(big((nd.gaussian_filter(hu, P["smoothMm"] / STEP) > P["hu"]) & mine | full), 8)
    low = nd.binary_fill_holes(nd.distance_transform_edt(ball(low, H["closeMm"]), sampling=STEP) > H["closeMm"])[8:-8, 8:-8, 8:-8] & ~other
    low = ball(nd.distance_transform_edt(low, sampling=STEP) > P["openMm"], P["openMm"] - P["insetMm"])
    log.append(f"thin-walled spongy bone, more than {P['insetMm']} mm inside the {P['hu']} HU copy: {(low & ~full & ~other).sum() * ml:.3f} ml filled")
    full = np.pad(full | low & ~other, 8)
    full = nd.binary_fill_holes(nd.distance_transform_edt(ball(full, 0.8), sampling=STEP) > 0.8)[8:-8, 8:-8, 8:-8] & ~other | full[8:-8, 8:-8, 8:-8]
    for B in H["bridges"]:
        if B["bone"] != NAMES[i - 1]:
            continue
        g = np.ogrid[tuple(slice(n) for n in full.shape)]
        near = sum(((x + a) * STEP + o - c * u) ** 2 for x, a, o, c, u in zip(g, lo, LO, B["at"], MM)) <= B["reachMm"] ** 2
        w = np.pad(full, 14)
        w = (nd.distance_transform_edt(ball(w, B["closeMm"]), sampling=STEP) > B["closeMm"])[14:-14, 14:-14, 14:-14] & near & ~other & ~full
        log.append(f"DRAWN near slice {B['at'][0]}: {w.sum() * ml:.3f} ml. {B['why']}")
        full = nd.binary_fill_holes(full | w)
    o = ball(nd.distance_transform_edt(full, sampling=STEP) > 0.8, 0.8) & full
    log.append(f"thin flaps taken off: {(full.sum() - big(o).sum()) * ml:.3f} ml")
    return big(o), log


def surface(hu, lab, own, i, triangles):
    import mesh, vtk
    from vtk.util.numpy_support import numpy_to_vtk
    from thigh import tidy
    T = CFG["thresholdHu"]
    s = nd.find_objects((lab == i).astype(np.uint8))[0]
    s = tuple(slice(max(0, a.start - 8), a.stop + 8) for a in s)
    hu, lab, own, lo = hu[s], lab[s], own[s], np.array([a.start for a in s])
    m, log = solid(hu, lab, own, i, lo)
    other = nd.distance_transform_edt(~((lab > 0) & (lab != i)), sampling=STEP) <= H["clearMm"]
    log.append(f"clearance beside touching neighbours: {(m & other).sum() * STEP ** 3 / 1000:.3f} ml taken off")
    m &= ~other
    m = (nd.distance_transform_edt(~(nd.distance_transform_edt(m, sampling=STEP) > 0.8), sampling=STEP) <= 0.8) & m  # slivers the step back left behind
    pc = nd.label(m)[0]
    m = nd.binary_fill_holes(pc == np.bincount(pc.ravel())[1:].argmax() + 1)
    f = np.where(m, np.maximum(hu, T + 150), np.where((lab == i) | (lab == 0), np.minimum(hu, T - 5), T - 300))
    f[other] = T - 300
    f = np.pad(nd.gaussian_filter(np.clip(f, T - 400, T + 400), H["fieldMm"] / STEP), 1, constant_values=T - 400).astype(np.float32)
    im = vtk.vtkImageData()
    im.SetDimensions(*f.shape[::-1])
    im.GetPointData().SetScalars(numpy_to_vtk(f.ravel(), deep=1))
    fe = vtk.vtkFlyingEdges3D()
    fe.SetInputData(im)
    fe.SetValue(0, T)
    fe.Update()
    v, t = mesh.arrays(mesh.run(vtk.vtkCleanPolyData, mesh.run(vtk.vtkPolyDataConnectivityFilter, fe.GetOutput(), SetExtractionModeToLargestRegion=None)))
    w = to_body((v[:, ::-1] - 1 + lo) * STEP + LO)
    raw = mesh.poly(w, t if mesh.volume_sign(w, t) > 0 else t[:, ::-1])
    sm = mesh.run(vtk.vtkWindowedSincPolyDataFilter, raw, NumberOfIterations=CFG["smooth"]["iterations"], PassBand=CFG["smooth"]["passBand"], FeatureEdgeSmoothing=0, BoundarySmoothing=0, NonManifoldSmoothing=1, NormalizeCoordinates=1)
    lite = mesh.run(vtk.vtkCleanPolyData, mesh.run(vtk.vtkQuadricDecimation, sm, TargetReduction=1 - triangles / sm.GetNumberOfCells(), VolumePreservation=1))
    a, e = mesh.deviation(sm, raw), mesh.deviation(sm, lite)
    (vf, ff), (v, f) = mesh.arrays(sm), mesh.arrays(lite)
    v, f, _ = tidy(v, f)
    log += [f"smoothing moved the surface by {a.mean():.3f} mm on average, {a.max():.2f} mm at most", f"simplified {sm.GetNumberOfCells()} -> {len(f)} triangles; error {e.mean():.3f} mm mean, {e.max():.2f} mm max"]
    return {"v": v, "f": f, "vFull": vf, "fFull": ff, "log": np.array(log), "simplifyMax": np.array(e.max())}  # body axes of the scan


def labels():
    M, _, f, _, lab = wrist.meshes()
    ks = list(wrist.meshes()[1].values())
    hu, kh = stage("hand-ct", ct_fine, [H["box"], STEP, CFG["rim"], CFG["source"]["slices"]])
    o, k = stage("hand-owners", owners, [H["box"], STEP, NAMES], *ks, args=(lab, f["rowMoves"], f["rowMids"]))
    L, k = stage("hand-separate", separate, [H, NAMES], kh, k, args=(hu["hu"], o["own"]))
    return hu["hu"], o["own"], L["lab"], k


def meshes():
    hu, own, lab, k = labels()
    def one(b):
        return b, *stage(f"hand-mesh-{b}", surface, [H, CFG["smooth"], CFG["thresholdHu"], b, CFG["bones"][b]], k, solid.__code__.co_code.hex(), args=(hu, lab, own, NAMES.index(b) + 1, CFG["bones"][b]["triangles"]))
    with ThreadPoolExecutor(5) as ex:
        R = list(ex.map(one, METACARPALS))
    return {b: a for b, a, _ in R}, {b: q for b, _, q in R}, hu, lab, own


if __name__ == "__main__":
    import qa
    M, *_ = meshes()
    for b, m in M.items():
        t = qa.topology(m["v"], m["f"])
        print(b, {x: t[x] for x in ("triangles", "openEdges", "pieces", "euler", "volumeMl")}, "length", round(float(np.linalg.norm(np.ptp(m["v"] @ np.linalg.svd(m["v"] - m["v"].mean(0), full_matrices=False)[2][0]))), 1), *m["log"], sep="\n   ")
