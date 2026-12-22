"""Bone label -> closed surface in mm. Axes: x = the donor's left, y = up, z = front (right-handed). Every repair is logged."""
import inspect, warnings
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk, vtk
from vtk.util.numpy_support import numpy_to_vtk, vtk_to_numpy, numpy_to_vtkIdTypeArray
from common import CFG, stage
warnings.filterwarnings("ignore", category=DeprecationWarning)
from segment import C, S, SP, dist_in, labels

ML = SP.prod() / 1000


def poly(v, f):
    p, pts, ca = vtk.vtkPolyData(), vtk.vtkPoints(), vtk.vtkCellArray()
    pts.SetData(numpy_to_vtk(np.asarray(v, np.float64), deep=1))
    ca.SetCells(len(f), numpy_to_vtkIdTypeArray(np.c_[np.full(len(f), 3), f].astype(np.int64).ravel(), deep=1))
    p.SetPoints(pts)
    p.SetPolys(ca)
    return p


def arrays(p):
    return vtk_to_numpy(p.GetPoints().GetData()).astype(float), vtk_to_numpy(p.GetPolys().GetData()).reshape(-1, 4)[:, 1:].astype(np.int64)


def run(cls, src, **kw):
    f = cls()
    f.SetInputData(src)
    for k, v in kw.items():
        getattr(f, "Set" + k)(v) if v is not None else getattr(f, k)()
    f.Update()
    return f.GetOutput()


def deviation(a, b):
    """Distance from each vertex of a to the surface b, mm."""
    d = vtk.vtkImplicitPolyDataDistance()
    d.SetInput(b)
    v = arrays(a)[0]
    return np.abs([d.EvaluateFunction(p) for p in v])


def volume(p):
    m = vtk.vtkMassProperties()
    m.SetInputData(p)
    return m.GetVolume() / 1000


def solid(hu, lab, i, fillHu):
    """Filled bone. Returns (mask, repair log)."""
    T, log = CFG["thresholdHu"], []
    m = (lab == i) & (hu > T)
    pc, n = nd.label(m)
    size = np.bincount(pc.ravel())
    size[0] = 0
    keep = pc == size.argmax()
    lost = np.sort(size[1:])[::-1][1:] * ML
    log.append(f"dropped {n - 1} loose pieces, {lost.sum():.2f} ml in all, largest {lost.max(initial=0):.2f} ml")
    m = keep
    rim = 4  # the shaft is cut at the top of the crop: close the marrow canal there so it can be filled
    top = m[:rim].any()
    grown = dist_in(~m) < CFG["closeMm"]
    closed = (dist_in(grown) > CFG["closeMm"]) | m
    closed &= ~((lab > 0) & (lab != i))
    if top:
        closed[:rim] |= nd.binary_fill_holes(closed[:rim].any(0))
        log.append("marrow canal capped flat at the top of the crop")
    log.append(f"closing {CFG['closeMm']} mm added {(closed & ~m).sum() * ML:.2f} ml")
    full = nd.binary_fill_holes(closed)
    log.append(f"filled {(full & ~closed).sum() * ML:.2f} ml of enclosed marrow space")
    # Cortex thinner than a voxel reads below the threshold and leaves holes. Close them from a lower-threshold copy, set in
    # slightly so it never moves the surface where the cortex is well seen.
    low, _ = nd.label((lab == i) & (hu > fillHu) | full)
    low = low == np.bincount(low[full]).argmax()
    low = dist_in(dist_in(~low) < CFG["closeMm"]) > CFG["closeMm"]
    low &= ~((lab > 0) & (lab != i))
    if top:
        low[:rim] |= full[:rim]
    low = nd.binary_fill_holes(low | full)
    inner = dist_in(nd.binary_opening(low, iterations=2)) > CFG["fillInsetMm"]
    log.append(f"thin cortex: {(inner & ~full).sum() * ML:.2f} ml filled from the {fillHu} HU copy, set in {CFG['fillInsetMm']} mm")
    full |= inner
    op = nd.binary_opening(np.pad(full, ((3, 0), (0, 0), (0, 0)), mode="edge"), iterations=3)[3:]
    log.append(f"thin flaps under about 2 mm removed: {(full & ~op).sum() * ML:.3f} ml")
    return op, log


def surface(hu, lab, i, triangles, fillHu, gap=0):
    """Threshold surface of the CT itself, with the inside filled and the neighbours removed."""
    T = CFG["thresholdHu"]
    m, log = solid(hu, lab, i, fillHu)
    w = np.argwhere(m)
    lo, hi = np.maximum(w.min(0) - 6, 0), np.minimum(w.max(0) + 7, m.shape)
    s = tuple(slice(a, b) for a, b in zip(lo, hi))
    m, h, l = m[s], hu[s], lab[s]
    f = np.where(m, np.maximum(h, T + 150), np.minimum(h, T - 5))
    other = (l > 0) & (l != i)
    if gap:  # where two labels touch, step back so the finished surfaces never cross; a real joint gap is already wider
        other = nd.binary_dilation(other, iterations=gap)
        log.append(f"clearance beside touching neighbours: {(m & other).sum() * ML:.2f} ml taken off")
    f[other] = T - 300
    f = np.clip(f, T - 400, T + 400)
    f = np.pad(nd.gaussian_filter(np.pad(f, 3, mode="edge"), CFG["fieldSigmaMm"] / SP), ((1, 1),) * 3, constant_values=T - 400)
    lo = lo - 4
    im = vtk.vtkImageData()
    im.SetDimensions(*f.shape[::-1])
    im.GetPointData().SetScalars(numpy_to_vtk(f.ravel().astype(np.float32), deep=1))
    fe = vtk.vtkFlyingEdges3D()
    fe.SetInputData(im)
    fe.SetValue(0, T)
    fe.Update()
    big = run(vtk.vtkPolyDataConnectivityFilter, fe.GetOutput(), SetExtractionModeToLargestRegion=None)
    big = run(vtk.vtkCleanPolyData, big)
    v, t = arrays(big)
    v = v[:, ::-1] + lo  # slice, row, col on the upsampled grid
    n = CFG["upsample"]
    sl, ro, co = (v[:, k] / n + (C["slices"], C["rows"], C["cols"])[k][0] for k in range(3))
    xyz = np.c_[S["originLeftMm"] + co * S["pixelMm"], -(sl * S["sliceMm"]), -(S["originPosteriorMm"] + ro * S["pixelMm"])]
    raw = poly(xyz, t)
    if volume_sign(xyz, t) < 0:
        raw = poly(xyz, t[:, ::-1])
    sm = run(vtk.vtkWindowedSincPolyDataFilter, raw, NumberOfIterations=CFG["smooth"]["iterations"], PassBand=CFG["smooth"]["passBand"],
             FeatureEdgeSmoothing=0, BoundarySmoothing=0, NonManifoldSmoothing=1, NormalizeCoordinates=1)
    d = deviation(sm, raw)
    log.append(f"smoothing moved the surface by {d.mean():.3f} mm on average, {np.percentile(d, 99):.2f} mm at the 99th percentile, {d.max():.2f} mm at most; volume {volume(raw):.2f} -> {volume(sm):.2f} ml")
    nt = sm.GetNumberOfCells()
    lite = run(vtk.vtkQuadricDecimation, sm, TargetReduction=1 - triangles / nt, VolumePreservation=1)
    lite = run(vtk.vtkCleanPolyData, lite)
    e = deviation(sm, lite)
    log.append(f"simplified {nt} -> {lite.GetNumberOfCells()} triangles; error {e.mean():.3f} mm mean, {e.max():.2f} mm max")
    a, b = arrays(sm), arrays(lite)
    return {"v": b[0], "f": b[1], "vFull": a[0], "fFull": a[1], "log": np.array(log), "simplifyMax": np.array(e.max())}


def volume_sign(v, f):
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    return np.einsum("ij,ij->i", a, np.cross(b, c)).sum() / 6


def meshes():
    hu, lab, names, k = labels()
    out, keys = {}, {}
    src = [inspect.getsource(f) for f in (solid, volume_sign, deviation)]
    gap = CFG.get("contactGapVoxels", 0)
    for b, spec in CFG["bones"].items():
        fill = spec.get("fillHu", CFG["fillHu"])  # lower for a bone whose cortex is too thin to reach the usual value
        p = [CFG[x] for x in ("thresholdHu", "closeMm", "fillInsetMm", "fieldSigmaMm", "smooth")] + [fill, spec["triangles"], b, gap] + src
        out[b], keys[b] = stage(f"mesh-{b}", surface, p, k, args=(hu, lab, names.index(b) + 1, spec["triangles"], fill, gap))
    return out, keys


if __name__ == "__main__":
    for b, m in meshes()[0].items():
        print(b, *m["log"], sep="\n   ")
