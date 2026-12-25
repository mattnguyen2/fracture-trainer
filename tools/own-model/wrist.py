"""Wrist and hand. Stage 1: the eight right carpal bones from NLM's colour photographs, 0.33 mm in every direction, each moved as one rigid piece onto the CT."""
import subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd
from common import CACHE, CFG, sha_file, stage

Q, S = CFG["photo"], CFG["source"]
PX = S["photos"]["pixelMm"]
THIRD = 1 / 3  # mm between photographs a, b and c


def stack(steps):
    """The photographs around the hand as one colour block (slice, row, col, colour), front up, each slid back by its jump against its neighbours."""
    names = [n for n in steps["third-names"] if Q["slices"][0] <= int(n[:4]) <= Q["slices"][1]]
    at = list(steps["third-names"])
    path = np.r_[np.zeros((1, 2)), np.cumsum(steps["third-body-1"][:, :2], 0)]
    slide = path - nd.gaussian_filter1d(path, Q["shiftSmooth"], axis=0, mode="nearest")  # the slow part is anatomy, the quick part is the frame
    (r0, r1), (c0, c1) = Q["rows"], Q["cols"]
    def read(n):
        b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/photo/avf{n}.raw.Z"], capture_output=True, check=True).stdout
        v = np.frombuffer(b, np.uint8).reshape(3, 1216, 2048)[:, r0 - 8:r1 + 8, c0 - 8:c1 + 8].astype(np.float32)
        s = slide[at.index(n)]
        return np.stack([nd.shift(x, -s, order=1, mode="nearest")[8:-8, 8:-8][::-1] for x in v], -1)
    with ThreadPoolExecutor(8) as ex:
        v = np.stack(list(ex.map(read, names)))
    return {"v": np.clip(v + 0.5, 0, 255).astype(np.uint8), "names": np.array(names), "slide": np.array([slide[at.index(n)] for n in names])}


def photos():
    import importlib
    W = importlib.import_module("wrist-check")
    F, k = stage("wrist-hand-frames", W.frames, [W.WIN], sha_file(f"{CACHE}/raw/{W.H['pin']}"))
    st, k = stage("wrist-hand-steps", W.steps, ["v1"], k, args=(F,))
    return stage("wrist-hand-stack", stack, [Q["slices"], Q["rows"], Q["cols"], Q["shiftSmooth"]], k, args=(st,))


CARPALS = ["scaphoid", "lunate", "triquetrum", "pisiform", "trapezium", "trapezoid", "capitate", "hamate"]


def dark_sheet(g):
    """How strongly each voxel lies in a thin dark sheet: a joint line."""
    with ThreadPoolExecutor(6) as ex:
        a, e, f, p, q, r = ex.map(lambda o: nd.gaussian_filter(g, 1.0, order=o), ((2, 0, 0), (0, 2, 0), (0, 0, 2), (1, 1, 0), (1, 0, 1), (0, 1, 1)))
    m = (a + e + f) / 3  # largest eigenvalue of the symmetric 3 by 3 matrix, in closed form
    s = np.sqrt(((a - m) ** 2 + (e - m) ** 2 + (f - m) ** 2 + 2 * (p * p + q * q + r * r)) / 6) + 1e-6
    A, E, F = (a - m) / s, (e - m) / s, (f - m) / s
    det = A * (E * F - (r / s) ** 2) - p / s * (p / s * F - r / s * q / s) + q / s * (p / s * r / s - E * q / s)
    return np.maximum(m + 2 * s * np.cos(np.arccos(np.clip(det / 2, -1, 1)) / 3), 0)


def edges(v):
    """How fast brightness changes, plus the dark sheet of a joint line, inside the working box."""
    b = tuple(slice(*x) for x in Q["box"])
    g = nd.gaussian_filter(v[b][..., 1].astype(np.float32), Q["smoothPx"])
    sheet = dark_sheet(g)
    return {"g": g, "level": ((nd.gaussian_gradient_magnitude(g, 0.6) + Q["valleyWeight"] * sheet) * 50).clip(0, 60000).astype(np.uint16)}


def carpals(shape, g, level):
    """Labels 1 to 8 for the carpals, more for their neighbours. Marker balls set by hand flood outward and stop where brightness changes fastest;
    dark joint lines hold two bones apart. What is darker than bone, or far from every marker, is marked as outside."""
    import SimpleITK as sitk
    from scipy.interpolate import RBFInterpolator
    names, o = CARPALS + list(Q["neighbours"]), np.array(Q["box"])[:, 0]
    out = len(names) + 1
    marks = np.zeros(g.shape, np.uint8)
    def ball(p, q):
        lo = [max(0, int(x - y - q - 1)) for x, y in zip(p, o)]
        at = tuple(slice(a, max(a, int(x - y + q + 2))) for a, x, y in zip(lo, p, o))
        w = np.ogrid[tuple(slice(s.start, min(s.stop, n)) for s, n in zip(at, g.shape))]
        return at, sum((w[i] - (p[i] - o[i])) ** 2 for i in range(3)) <= q * q
    for i, n in enumerate(names, 1):
        for *p, q in (Q["marks"] | Q["neighbours"])[n]:
            at, b = ball(p, q)
            if ((marks[at] > 0) & (marks[at] != i) & b).any():
                raise SystemExit(f"{n} {p}: runs into another marker")
            marks[at][b] = i
    away = nd.distance_transform_edt(marks == 0)
    dark = g < Q["darkG"]
    pc, _ = nd.label(dark)
    dark &= (np.bincount(pc.ravel()) >= Q["darkPx"])[pc]  # a small dark spot inside a bone is a vessel, not an edge
    marks[(marks == 0) & (dark | (away > Q["reachPx"]))] = out
    for *p, q in Q["outside"]:
        at, b = ball(p, q)
        marks[at][b & ((marks[at] == 0) | (marks[at] == out))] = out
    lab = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(sitk.GetImageFromArray(level), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False))
    for D in Q["drawn"]:  # where no line shows between two bones: a smooth surface, slice as a function of row and column
        a, b = (names.index(n) + 1 for n in D["between"])
        P = np.array(D["seen"] + D["byEye"], float)
        r, c = np.mgrid[slice(*D["rows"]), slice(*D["cols"])]
        k = RBFInterpolator(P[:, 1:], P[:, 0], smoothing=5)(np.stack([r.ravel(), c.ravel()], 1).astype(float)).reshape(r.shape)
        w = lab[:, D["rows"][0] - o[1]:D["rows"][1] - o[1], D["cols"][0] - o[2]:D["cols"][1] - o[2]]
        two = (w == a) | (w == b)
        w[two] = np.where(np.arange(len(lab))[:, None, None] + o[0] < k[None], a, b)[two]
    lab[(lab == out) | (g < Q["solidG"]) & (marks == 0)] = 0
    full = np.zeros(shape, np.uint8)
    done = full[tuple(slice(*x) for x in Q["box"])]
    for i, at in enumerate(nd.find_objects(lab, out - 1), 1):
        if at is None:
            continue
        at = tuple(slice(max(0, s.start - 3), s.stop + 3) for s in at)
        w = lab[at] == i
        m = (nd.distance_transform_edt(nd.distance_transform_edt(w) <= Q["openPx"]) <= Q["openPx"]) & w
        pc, n = nd.label(m)
        if n:
            m = pc == np.bincount(pc.ravel())[1:].argmax() + 1
        done[at][nd.binary_fill_holes(m) & (done[at] == 0)] = i
    return {"lab": full}


def photo_labels():
    a, k = photos()
    e, k = stage("wrist-hand-edges", edges, [Q[x] for x in ("box", "smoothPx", "valleyWeight")], k, args=(a["v"],))
    b, k = stage("wrist-hand-carpals", carpals, [Q, CARPALS], k, args=(a["v"].shape[:3], e["g"], e["level"]))
    return a["v"], b["lab"], k


from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation

B = CFG["ctBox"]
MM = np.array([S["sliceMm"], S["pixelMm"], S["pixelMm"]])
O = np.array([B["slices"][0], B["rows"][0], B["cols"][0]])
PS = np.array([THIRD, PX, PX])  # photograph voxel, mm


def ct_box():
    def read(i):
        b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/ct/c_vf{i}.fre.Z"], capture_output=True, check=True).stdout
        return np.frombuffer(b[S["headerBytes"]:], ">i2").reshape(512, 512).astype(np.float32) + S["huOffset"]
    with ThreadPoolExecutor(8) as ex:
        v = np.stack(list(ex.map(read, range(*B["slices"]))))
    r = np.hypot(*((np.indices((512, 512)) + 0.5) * S["pixelMm"] - 240))
    v -= np.interp(r, CFG["rim"]["radiusMm"], CFG["rim"]["hu"]).astype(np.float32)
    return {"hu": v[:, slice(*B["rows"]), slice(*B["cols"])]}


def move(m, p, mid):
    """Photograph position in mm to CT position in mm (slice, row, col): turn about the bone's own middle, then slide."""
    return Rotation.from_rotvec(m[:3]).apply(p - mid) + mid + m[3:]


def fit(lab, hu):
    """What a CT of the photographed bones would look like (hard shell, softer inside, dark joints, blurred), laid on the real CT. First all eight as one
    block from many starts, then each bone on its own in a few rounds, with the others held where they are."""
    F, n = CFG["fit"], len(CARPALS)
    at = tuple(slice(max(0, a.start - 9), a.stop + 9) for a in nd.find_objects(((lab > 0) & (lab <= n)).astype(np.uint8))[0])
    L, o = lab[at], np.array([a.start for a in at])
    bone, soft = np.zeros(L.shape, np.float32), nd.distance_transform_edt(L == 0, sampling=PS)
    for i in range(1, L.max() + 1):
        w = nd.find_objects((L == i).astype(np.uint8))
        if w:
            d = nd.distance_transform_edt(np.pad(L[w[0]] == i, 1), sampling=PS)[1:-1, 1:-1, 1:-1]
            bone[w[0]] += np.where(d > 0, np.where(d <= F["shellMm"], F["shellHu"], F["innerHu"]), 0)
    bone[(L == 0) & (soft <= F["rindMm"])] = F["shellHu"]  # dense bone just outside the outline, see rind
    fake = nd.gaussian_filter(np.where((L > 0) | (soft <= F["rindMm"]), bone, F["softHu"]), np.array(F["blurMm"]) / PS)
    own = np.stack([nd.distance_transform_edt(L != i, sampling=PS) for i in range(1, n + 1)])
    s = F["stride"]
    g = np.stack(np.meshgrid(*(np.arange(0, q, s) for q in L.shape), indexing="ij"), -1).reshape(-1, 3)
    t = tuple(g.T)
    who, dist, other = own[:, t[0], t[1], t[2]].argmin(0), own[:, t[0], t[1], t[2]].min(0), (L[t] > n)
    use = (dist <= F["outsideMm"]) & ~other
    P, who, f = (g[use] + o) * PS + [Q["slices"][0], 0, 0], who[use], fake[t][use]
    look = lambda q: nd.map_coordinates(hu, (q / MM - O).T, order=1, mode="nearest")
    def res(m, p, f, mid):
        h = np.clip(look(move(m, p, mid)), -100, 1200)
        a = np.polyfit(f, h, 1) if f.std() > 0 else (1, 0)
        return (h - np.polyval([max(a[0], 0.2), a[1]], f)) / 100
    like = lambda m, p, f, mid: np.corrcoef(np.clip(look(move(m, p, mid)), -100, 1200), f)[0, 1]
    mid = P.mean(0)
    k = np.random.default_rng(0).permutation(len(P))[:6000]
    mine = np.stack([P[(who == i) & (f > 200)].mean(0) for i in range(n)])  # start: the turn that best lays the bones' middles on the rough CT points
    goal = np.array([F["roughCt"][b] for b in CARPALS]) * MM
    turn, off = Rotation.align_vectors(goal - goal.mean(0), mine - mine.mean(0))
    print(f"rough points to photographed middles: {off / np.sqrt(n):.1f} mm rms, turn {np.degrees(turn.as_rotvec()).round(0)}")
    base = goal.mean(0) - turn.apply(mine.mean(0) - mid) - mid
    starts = [np.r_[(Rotation.from_rotvec(np.radians([z, y, x])) * turn).as_rotvec(), base + [u, 0, 0]] for z in (-12, 0, 12) for y in (-12, 0, 12) for x in (-12, 0, 12) for u in (-2, 0, 2)]
    with ThreadPoolExecutor(8) as ex:
        c = list(ex.map(lambda m: like(m, P[k], f[k], mid), starts))
        best = [starts[i] for i in np.argsort(c)[::-1][:16]]
        def go(m, p, f, mid):
            h = lambda x: res(x, p, f, mid)
            J = lambda x: np.stack([(h(x + e) - h(x - e)) / (2 * e.max()) for e in np.diag([0.01] * 3 + [0.25] * 3)], 1)
            return least_squares(h, m, jac=J, x_scale=[0.02] * 3 + [0.5] * 3, loss="soft_l1", f_scale=2, max_nfev=60).x
        R = list(ex.map(lambda m: go(m, P[k], f[k], mid), best))
        score = [like(m, P[k], f[k], mid) for m in R]
    k = np.random.default_rng(1).permutation(len(P))[:20000]
    block = go(R[int(np.argmax(score))], P[k], f[k], mid)
    out = {"block": block, "mid": mid, "blockLike": np.array(like(block, P, f, mid)), "blockSpread": np.sort(score)[::-1]}
    M = []
    for i in range(n):
        w = who == i
        c = P[w & (f > 200)].mean(0)
        turn = block[:3]
        M.append((np.r_[turn, move(block, c, mid) - c], c, w))
    def one(q):
        m, c, w = q
        return go(m, P[w], f[w], c), c, w
    half = np.floor(P[:, 0] / 2).astype(int) % 2 == 0  # 2 mm layers, every other one
    with ThreadPoolExecutor(8) as ex:
        M2 = list(ex.map(one, M))
        two = list(ex.map(one, [(m, c, w & h) for m, c, w in M for h in (half, ~half)]))
    gap = lambda a, b: np.degrees((Rotation.from_rotvec(a[:3]) * Rotation.from_rotvec(b[:3]).inv()).magnitude())
    out["halvesMm"] = np.array([np.linalg.norm(two[2 * i][0][3:] - two[2 * i + 1][0][3:]) for i in range(n)])
    out["halvesDeg"] = np.array([gap(two[2 * i][0], two[2 * i + 1][0]) for i in range(n)])
    rows = []
    for names in F["rows"]:
        w = np.isin(who, [CARPALS.index(b) for b in names])
        c = P[w & (f > 200)].mean(0)
        rows.append((np.r_[block[:3], move(block, c, mid) - c], c, w))
    with ThreadPoolExecutor(6) as ex:
        three = list(ex.map(one, [(m, c, w & h) for m, c, w in rows for h in (half | True, half, ~half)]))
    out["rowMoves"], out["rowMids"] = np.stack([three[3 * j][0] for j in (0, 1)]), np.stack([r[1] for r in rows])
    out["rowHalves"] = np.array([[np.linalg.norm(three[3 * j + 1][0][3:] - three[3 * j + 2][0][3:]), gap(three[3 * j + 1][0], three[3 * j + 2][0])] for j in (0, 1)])
    out["rowAgainstBlock"] = np.array([[np.linalg.norm(three[3 * j][0][3:] - rows[j][0][3:]), gap(three[3 * j][0], block)] for j in (0, 1)])
    out["moves"], out["mids"] = np.stack([m for m, _, _ in M2]), np.stack([c for _, c, _ in M2])
    out["like"] = np.array([like(m, P[w], f[w], c) for m, c, w in M2])
    out["likeBlock"] = np.array([like(m, P[w], f[w], c) for m, c, w in M])
    out["slipMm"] = np.array([np.linalg.norm(a[0][3:] - b[0][3:]) for a, b in zip(M2, M)])
    out["slipDeg"] = np.array([gap(a[0], b[0]) for a, b in zip(M2, M)])
    return out


def fitted():
    v, lab, k = photo_labels()
    h, kh = stage("wrist-hand-ct", ct_box, [B, CFG["rim"]], sha_file(f"{CACHE}/raw/{S['pin']}"))
    f, k = stage("wrist-hand-fit", fit, [CFG["fit"], PX, B], k, kh, args=(lab, h["hu"]))
    return v, lab, h["hu"], f, k


def to_body(p):
    """CT mm (slice, row, col) to the scan's body axes: x the donor's left, y up, z front."""
    return np.c_[S["originLeftMm"] + p[:, 2], -p[:, 0], -(S["originPosteriorMm"] + p[:, 1])]


def clear(lab):
    """Where two bones' labels touch, both step back one voxel (0.33 mm), so the finished surfaces cannot cross. Counts the touching voxels of each pair."""
    out, n = lab.copy(), lab.max()
    b = tuple(slice(*x) for x in Q["box"])
    L, touch = lab[b], np.zeros((n + 1, n + 1), int)
    big = np.stack([nd.binary_dilation(L == i, np.ones((3, 3, 3))) if i else np.zeros(L.shape, bool) for i in range(n + 1)])
    for i in range(1, n + 1):
        for j in range(1, n + 1):
            if i != j:
                hit = (L == i) & big[j]
                touch[i, j] = hit.sum()
                out[b][hit] = 0
    return {"lab": out, "touch": touch}


def vote(lab, v, hu, moves, mids):
    """The CT's second vote on each carpal: adds dense bone the brightness cut-off dropped, takes off pale soft tissue that is dark on the CT and open to the outside."""
    V, out, moved = CFG["vote"], lab.copy(), np.zeros((len(CARPALS), 2), int)
    pad = int(np.ceil((V["addReachMm"] + 1) / PX))
    def one(i):
        s = nd.find_objects((lab == i + 1).astype(np.uint8))[0]
        s = tuple(slice(max(0, a.start - pad), min(n, a.stop + pad)) for a, n in zip(s, lab.shape))
        L, g = lab[s], nd.gaussian_filter(v[s][..., 1].astype(np.float32), Q["smoothPx"])
        at = np.stack(np.meshgrid(*[np.arange(a.start, a.stop) for a in s], indexing="ij"), -1).reshape(-1, 3) * PS + [Q["slices"][0], 0, 0]
        h = nd.map_coordinates(hu, (move(moves[i], at, mids[i]) / MM - O).T, order=1).reshape(L.shape)
        own = L == i + 1
        mine = nd.distance_transform_edt(~own, sampling=PS)
        rest = nd.distance_transform_edt(~((L > 0) & ~own), sampling=PS) if ((L > 0) & ~own).any() else np.full(L.shape, 99.0)
        red = nd.gaussian_filter(v[s][..., 0].astype(np.float32), Q["smoothPx"])
        m = own | (h >= V["addHu"]) & (red <= V["redToGreen"] * g) & (g >= V["addG"]) & (mine <= V["addReachMm"]) & (rest > V["clearOfOthersMm"]) & (mine < rest)
        pc, _ = nd.label(m)
        m = pc == np.bincount(pc[own]).argmax()
        fat = nd.distance_transform_edt(h < V["fatHu"], sampling=PS) > V["neckMm"]  # reaches in only through openings wider than twice this
        pc, _ = nd.label(fat)
        fat = np.isin(pc, np.setdiff1d(np.unique(pc[~nd.binary_dilation(m, iterations=2)]), 0))
        fat = nd.distance_transform_edt(~fat, sampling=PS) <= V["neckMm"]
        thick = nd.distance_transform_edt(~(nd.distance_transform_edt(m, sampling=PS) > V["flapMm"]), sampling=PS) <= V["flapMm"]
        w = m & (~fat | thick)  # only thin flaps come off: marrow deep in a bone is dark on the CT too
        w = (nd.distance_transform_edt(nd.distance_transform_edt(w) <= Q["openPx"]) <= Q["openPx"]) & w
        pc, _ = nd.label(w)
        w = nd.binary_fill_holes(pc == np.bincount(pc.ravel())[1:].argmax() + 1)
        big = np.pad(w, 4)  # what was added has a ragged rim: close pinholes there, nowhere else
        shut = nd.distance_transform_edt(nd.distance_transform_edt(~big, sampling=PS) <= V["closeMm"], sampling=PS)[4:-4, 4:-4, 4:-4] > V["closeMm"]
        w |= shut & (nd.distance_transform_edt(~(w & ~own), sampling=PS) <= 2 * V["closeMm"])
        return s, w & ((L == 0) | own), own
    with ThreadPoolExecutor(4) as ex:
        for i, (s, w, own) in enumerate(ex.map(one, range(len(CARPALS)))):
            q = out[s]
            q[own] = 0
            q[w & (q == 0)] = i + 1
            moved[i] = (w & ~own).sum(), (own & ~w).sum()
    return {"lab": out, "changedMl": moved * PS.prod() / 1000}


def surface(m, at, triangles):
    """The outline of one bone as a closed surface, in photograph mm (slice, row, col)."""
    import mesh, vtk
    from vtk.util.numpy_support import numpy_to_vtk
    from thigh import tidy
    m = np.pad(m, 8)
    d = nd.distance_transform_edt(m, sampling=PS) - nd.distance_transform_edt(~m, sampling=PS)
    d = nd.gaussian_filter(np.clip(d, -2, 2), CFG["fieldSigmaMm"] / PS).astype(np.float32)
    im = vtk.vtkImageData()
    im.SetDimensions(*d.shape[::-1])
    im.GetPointData().SetScalars(numpy_to_vtk(d.ravel(), deep=1))
    fe = vtk.vtkFlyingEdges3D()
    fe.SetInputData(im)
    fe.SetValue(0, 0)
    fe.Update()
    v, t = mesh.arrays(mesh.run(vtk.vtkCleanPolyData, mesh.run(vtk.vtkPolyDataConnectivityFilter, fe.GetOutput(), SetExtractionModeToLargestRegion=None)))
    v = (v[:, ::-1] - 8 + at) * PS + [Q["slices"][0], 0, 0]
    w = to_body(v)  # smoothed in true shape; the body axes mirror nothing, they only swap and flip two axes
    raw = mesh.poly(w, t if mesh.volume_sign(w, t) > 0 else t[:, ::-1])
    sm = mesh.run(vtk.vtkWindowedSincPolyDataFilter, raw, NumberOfIterations=CFG["smooth"]["iterations"], PassBand=CFG["smooth"]["passBand"], FeatureEdgeSmoothing=0, BoundarySmoothing=0, NonManifoldSmoothing=1, NormalizeCoordinates=1)
    lite = mesh.run(vtk.vtkCleanPolyData, mesh.run(vtk.vtkQuadricDecimation, sm, TargetReduction=1 - triangles / sm.GetNumberOfCells(), VolumePreservation=1))
    a, e = mesh.deviation(sm, raw), mesh.deviation(sm, lite)
    back = lambda x: np.c_[-x[:, 1], -x[:, 2] - S["originPosteriorMm"], x[:, 0] - S["originLeftMm"]]
    (vf, ff), (v, f) = mesh.arrays(sm), mesh.arrays(lite)
    v, f, n = tidy(v, f)
    log = [f"smoothing moved the surface by {a.mean():.3f} mm on average, {a.max():.2f} mm at most; volume {mesh.volume(raw):.2f} -> {mesh.volume(sm):.2f} ml",
           f"simplified {sm.GetNumberOfCells()} -> {len(f)} triangles; error {e.mean():.3f} mm mean, {e.max():.2f} mm max"]
    return {"v": back(v), "f": f, "vFull": back(vf), "fFull": ff, "log": np.array(log), "simplifyMax": np.array(e.max())}


def meshes():
    v, lab, hu, f, k = fitted()
    j = np.array([[b in r for r in CFG["fit"]["rows"]].index(True) for b in CARPALS])
    f["use"], f["useMid"] = f["rowMoves"][j], f["rowMids"][j]
    if CFG["vote"]:
        a, k = stage("wrist-hand-vote", vote, [CFG["vote"], Q["smoothPx"], Q["openPx"]], k, args=(lab, v, hu, f["use"], f["useMid"]))
        lab, f["changedMl"] = a["lab"], a["changedMl"]
    lab, k = stage("wrist-hand-clear", clear, [], k, args=(lab,))
    touch, lab = lab["touch"], lab["lab"]
    f["touch"] = touch
    def one(i):
        b = CARPALS[i]
        s = nd.find_objects((lab == i + 1).astype(np.uint8))[0]
        a, key_ = stage(f"wrist-hand-mesh-{b}", surface, [b, CFG["fieldSigmaMm"], CFG["smooth"]], k, args=(lab[s] == i + 1, np.array([q.start for q in s]), CFG["bones"][b]["triangles"]))
        return b, a, key_
    with ThreadPoolExecutor(8) as ex:
        R = list(ex.map(one, range(len(CARPALS))))
    return {b: a for b, a, _ in R}, {b: q for b, _, q in R}, f, hu, lab


def pose():
    """Everything in the frozen place: the carpals by their row's move and then the frozen femur's, beside the frozen radius and ulna."""
    from forefoot import read_frozen
    from pelvis import frozen_femur
    M, keys, f, hu, lab = meshes()
    _, _, R, t, man, _ = frozen_femur()
    P = {}
    for i, b in enumerate(CARPALS):
        put = lambda v: to_body(move(f["use"][i], v, f["useMid"][i])) @ R.T + t
        P[b] = {"v": put(M[b]["v"]), "vFull": put(M[b]["vFull"]), "f": M[b]["f"], "fFull": M[b]["fFull"]}
    import hand
    import fingers
    A, more, *_ = hand.meshes()
    F, last, *_ = fingers.meshes()
    A, keys = A | F, keys | more | last
    for b, a in A.items():
        P[b] = {k: a[k] @ R.T + t if k[0] == "v" else a[k] for k in ("v", "vFull", "f", "fFull")}
    M = M | A
    near = {n: read_frozen(r)[0][n] for r, n in CFG["frozenNeighbours"]}
    log = [f"carpals: each row moved as one rigid block onto the CT, then with the frozen femur of {man['file']}, as the frozen radius and ulna were, so the wrist stays as scanned", "metacarpals, finger bones and thumb sesamoids: built in the CT's own place, then the same move of the frozen femur"]
    return P, near, log, M, keys, (f, hu, lab, R, t)


def hand_axes(P):
    """Directions of the hand itself: distal, palmar and toward the thumb. Palmar comes from the pisiform, which lies in front of the triquetrum."""
    c = {b: p["vFull"].mean(0) for b, p in P.items()}
    distal = (c["capitate"] + c["hamate"] + c["trapezoid"]) / 3 - (c["scaphoid"] + c["lunate"] + c["triquetrum"]) / 3
    thumb = c["trapezium"] - c["hamate"]
    unit = lambda a: a / np.linalg.norm(a)
    distal = unit(distal - thumb * (distal @ thumb) / (thumb @ thumb))
    palm = c["pisiform"] - c["triquetrum"]
    palmar = np.cross(unit(thumb), distal)
    palmar *= np.sign(palmar @ palm)
    return distal, palmar, unit(thumb), c


def edge_error(P, near, f, hu, R, t, also=(), lo=0, step=MM):
    """Along each free surface point's normal: how far out the CT's 250 HU edge lies. Points within 2.5 mm of another bone are left out, because the CT blurs joints shut."""
    from scipy.spatial import cKDTree
    from pose import normals
    out, s = {}, np.arange(-2, 2.51, 0.1)
    ct = lambda v: (lambda b: np.c_[-b[:, 1], -b[:, 2] - S["originPosteriorMm"], b[:, 0] - S["originLeftMm"]])((v - t) @ R)
    for b, p in P.items():
        N = ct(p["vFull"] + normals(p["vFull"], p["fFull"])) - ct(p["vFull"])
        q = ct(p["vFull"])
        rest = np.vstack([x["vFull"] for c, x in P.items() if c != b] + [v for v, _ in near.values()] + list(also))
        free = cKDTree(rest).query(p["vFull"])[0] > 2.5
        q, N = q[free], N[free]
        H = nd.map_coordinates(hu, (((q[:, None] + N[:, None] * s[None, :, None]).reshape(-1, 3) - lo) / step).T, order=1).reshape(len(q), -1)
        d = np.where((H[:, :-1] >= 250) & (H[:, 1:] < 250), s[:-1] + 0.05, 99)
        d = d[np.arange(len(d)), np.abs(d).argmin(1)]
        ok = np.abs(d) < 9
        d, blur = d[ok], 0.45  # the CT blurs hard bone outward by this much, measured on the elbow
        out[b] = {k: round(float(x), 2) for k, x in {"medianOutMm": np.median(d), "meanMm": np.abs(d).mean(), "meanLessBlurMm": np.abs(d - blur).mean(), "p95LessBlurMm": np.percentile(np.abs(d - blur), 95), "shareWithEdge": ok.mean(), "freeShare": free.mean()}.items()}
    return out


def report():
    import qa
    from pose import signed
    P, near, log, M, keys, (f, hu, lab, R, t) = pose()
    G = {b: (p["v"], p["f"]) for b, p in P.items()} | near
    with ThreadPoolExecutor(8) as ex:
        r = {"bones": dict(zip(P, ex.map(lambda b: {**qa.topology(*G[b]), "selfIntersections": qa.crossings(*G[b]), "simplifyMaxMm": round(float(M[b]["simplifyMax"]), 3)}, P)))}
        def pair(ab):
            a, b = ab
            va, vb = G[a][0], G[b][0]
            close = lambda v, w: v[((v > w.min(0) - 10) & (v < w.max(0) + 10)).all(1)]
            d = np.r_[signed(close(va, vb), *G[b]), signed(close(vb, va), *G[a]), 99.0]
            return "/".join(ab), {"closestMm": round(float(d.min()), 2), "verticesInside": int((d < 0).sum()), "trianglesCrossing": qa.crossings(*G[a], *G[b])}
        r["pairs"] = dict(ex.map(pair, [(a, b) for i, a in enumerate(P) for b in list(P)[i + 1:] + list(near)]))
    r["fit"] = edge_error({b: P[b] for b in CARPALS}, near, f, hu, R, t, [P[b]['vFull'] for b in P if b not in CARPALS], O * MM)
    import fingers
    F = fingers.FINGERS
    r["fit"] |= edge_error({b: P[b] for b in F}, near, f, fingers.labels()[0], R, t, [P[b]["vFull"] for b in P if b not in F], fingers.W.LO, fingers.STEP)
    r["voteMl"] = {b: {"added": round(float(x), 3), "takenOff": round(float(y), 3)} for b, (x, y) in zip(CARPALS, f["changedMl"])}
    r["fitRows"] = [{"bones": n, "halvesMm": round(float(h[0]), 2), "halvesDeg": round(float(h[1]), 1)} for n, h in zip(CFG["fit"]["rows"], f["rowHalves"])]
    distal, palmar, thumb, c = hand_axes(P)
    r["side"] = {"thumbSideFitsRightHand": bool(np.cross(distal, palmar) @ thumb > 0), "hookOfHamatePalmar": bool(((P["hamate"]["vFull"] - c["hamate"]) @ palmar).max() > 1.15 * -((P["hamate"]["vFull"] - c["hamate"]) @ palmar).min()),
                 "scaphoidOnThumbSide": bool((c["scaphoid"] - c["lunate"]) @ thumb > 0), "radiusBesideScaphoid": bool(r["pairs"]["scaphoid/radius"]["closestMm"] < r["pairs"]["scaphoid/ulna"]["closestMm"])}
    m = [P[f"metacarpal-{i}"]["vFull"] for i in range(1, 6)]
    base = [v[v @ distal < (v @ distal).min() + 8].mean(0) for v in m]
    r["side"]["metacarpalsInOrder"] = bool(all((a - b) @ thumb > 0 for a, b in zip(base, base[1:])))
    m = [P[b]["vFull"] for b in F if b.endswith("proximal-phalanx")]
    r["side"]["fingersInOrder"] = bool(all((a.mean(0) - b.mean(0)) @ thumb > 0 for a, b in zip(m[1:], m[2:])))
    for i in range(1, 6):  # each bone's nearest neighbours are the ones above and below it in its own finger
        w = [f"metacarpal-{i}"] + [b for b in F if b.startswith(f"finger-{i}" if i > 1 else "thumb") and "phalanx" in b]
        r["side"][f"finger{i}Chain"] = all(r["pairs"]["/".join(x)]["closestMm"] < 3 for x in zip(w, w[1:]))
    ct = lambda v: (lambda b: np.c_[-b[:, 1], -b[:, 2] - S["originPosteriorMm"], b[:, 0] - S["originLeftMm"]])((v - t) @ R) / MM
    box = np.array(fingers.H["box"])
    r["margins"] = {b: {"boxMm": round(float((np.minimum(q - box[:, 0], box[:, 1] - 1 - q) * MM).min()), 1), "scanCircleMm": round(float(240 - np.linalg.norm((q[:, 1:] - 255.5) * MM[1:], axis=1).max()), 1)} for b in F for q in [ct(P[b]["vFull"])]}
    r["lengthsMm"] = {b: round(float(np.ptp(P[b]["v"] @ np.linalg.svd(P[b]["v"] - P[b]["v"].mean(0), full_matrices=False)[2][0])), 1) for b in P}
    r["size"] = {f"{b} greatest length": {"mm": x, "published": None, "sd": None, "verdict": None, "source": "no reference used"} for b, x in r["lengthsMm"].items()}
    r["sizeNeedsDisposition"] = []
    r["pairsNote"] = "also tested against the frozen radius, ulna, hip bone and proximal femur; 99 means further apart than 10 mm"
    bad = [b for b, q in r["bones"].items() if any(q[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")) or q["pieces"] != 1 or q["euler"] != 2]
    r["fails"] = bad + [k for k, q in r["pairs"].items() if q["verticesInside"] or q["trianglesCrossing"]] + [k for k, q in r["side"].items() if not q] + [b for b, q in r["margins"].items() if q["boxMm"] < 1 or q["scanCircleMm"] < 5]
    return r, P, log, M, keys


if __name__ == "__main__":
    r, P, log, M, _ = report()
    for k in ("bones", "pairs", "fit", "voteMl"):
        print(k, *(f"  {b}: {q}" for b, q in r[k].items() if k != "pairs" or q["closestMm"] < 99), sep="\n")
    print(r["margins"], r["lengthsMm"], r["fitRows"], r["side"], "FAILS", r["fails"], sep="\n")
