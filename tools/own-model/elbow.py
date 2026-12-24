"""Elbow and forearm: right radius and ulna. The CT cuts off the outer side of the upper forearm, so both upper ends come from NLM's colour photographs of
the same donor, each bone moved as one rigid piece onto the edges the CT does show. Never opens another model."""
import inspect, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
import arm, mesh, qa, segment
from common import CACHE, CFG, sha_file, stage
from forefoot import read_frozen
from pelvis import frozen_femur
from pose import signed
from segment import C, S, SP, dist_in
from thigh import tidy

Q, N = CFG["photo"], CFG["upsample"]
A0, B0 = Q["blocks"][0]
PX = S["photos"]["pixelMm"]
STEP, MM = np.array([1.0, PX, PX]), np.array([S["sliceMm"], S["pixelMm"], S["pixelMm"]])
BONES = ["radius", "ulna"]


def load_ct():
    a, k = stage("elbow-forearm-ct", arm.ct, [C, N, {x: S[x] for x in ("pixelMm", "huOffset", "headerBytes")}], sha_file(f"{CACHE}/raw/{S['pin']}"))
    return a["hu"], k


def humerus_photo():
    """The frozen humerus as it was outlined on these same photographs, and the rigid move that put them on the CT."""
    H, out = CFG["humerus"], []
    for k in ("mask", "fit"):
        p = os.path.join(CACHE, "work", H[k])
        if not os.path.exists(p):
            sys.exit(f"the arm's cached {k} is missing: run arm.py for shoulder-arm first")
        if sha_file(p) != H[k + "Sha256"]:
            sys.exit(f"the arm's cached {k} changed: check it against the frozen humerus")
        out.append(dict(np.load(p)))
    a = H["firstPhoto"]
    return out[0]["mask"], a, out[1][f"x{a}"], out[1][f"mid{a}"]


def photo_bones(hum, first):
    """Radius (1) and ulna (2) in one unbroken run of photographs. A line of markers down each bone, markers in the humerus and in the skin, then a
    watershed that parts what touches at its narrowest place. Rows are flipped so the front is up, as in the CT."""
    def read(i):
        r = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/photo/avf{i}a.raw.Z"], capture_output=True, check=True).stdout
        return np.frombuffer(r, np.uint8).reshape(3, 1216, 2048)[:, Q["rows"][0]:Q["rows"][1], Q["cols"][0]:Q["cols"][1]][:, ::-1]
    with ThreadPoolExecutor(8) as ex:
        v = np.stack(list(ex.map(read, range(A0, B0 + 1)))).astype(np.float32)  # slice, colour, row, col
    v = nd.gaussian_filter(v, (0, 0, 1, 1))
    at = np.arange(A0, B0 + 1)
    H = np.zeros(v[:, 0].shape, bool)
    s = max(A0 - first, 0)
    H[first + s - A0:first + len(hum) - A0] = hum[s:]
    limb = np.stack([nd.binary_fill_holes(nd.binary_opening(x, iterations=4)) for x in v[:, 0] > v[:, 2]])  # everything redder than the blue ice
    limb = np.stack([(lambda pc: pc == np.bincount(pc[pc > 0]).argmax())(nd.label(x)[0]) for x in limb])
    skin = np.stack([nd.distance_transform_edt(x) for x in limb]) < np.interp(at, *zip(*Q["skinPx"]))[:, None, None]
    def fill(x, h):
        pc, n = nd.label(~x)
        size, bad = np.bincount(pc.ravel(), minlength=n + 1), np.bincount(pc.ravel(), h.ravel(), minlength=n + 1) > 0
        return x | ((size < Q["marrowPx"]) & ~bad)[pc]
    marks = np.zeros(H.shape, np.uint8)
    marks[H | ~limb | skin] = 3
    g = np.ogrid[:H.shape[1], :H.shape[2]]
    near = np.full((2,) + H.shape, 1e3, np.float32)  # fat is as bright as bone, so nothing further from its marker line than a set reach counts
    for i, b in enumerate(BONES, 1):
        for line in Q["inside"][b]:  # runs of [photograph, row, col], joined by straight lines
            z, r, c = np.array(line, float).T
            for q in range(int(max(z[0], A0)) - 4, int(min(z[-1], B0)) + 1):
                d = np.hypot(g[0] - np.interp(q, z, r), g[1] - np.interp(q, z, c))
                near[i - 1, q - A0] = np.minimum(near[i - 1, q - A0], d / np.interp(q, *zip(*Q["reachPx"][b])))
                if q >= z[0]:
                    marks[q - A0][(d <= Q["markPx"]) & (marks[q - A0] == 0)] = i
    far = near.min(0) > 1
    marks[far] = 3
    limit = [np.interp(at, *zip(*Q["edge"][b]))[:, None, None] for b in BONES]  # brightness halfway between each bone and what lies beside it
    solid = (v[:, 1] > np.where(near[0] < near[1], *limit)) | (v[:, 0] > Q["redMarrow"])  # red marrow is dark in green, but redder than anything beside the bone
    solid &= (v[:, 0] > v[:, 2]) & ~nd.binary_dilation(H, np.ones((1, 3, 3))) & ~skin & ~far
    Z = Q["ligament"]
    for (z, *a), (w, *b) in zip(Z["lines"][:-1], Z["lines"][1:]):  # [photograph, [row, col], [row, col]]: a line across the strip, blended from one photograph to the next
        for q in range(z, w + 1):
            for r, c in np.linspace(*(np.array(a, float) + (np.array(b, float) - a) * (q - z) / (w - z)), 40):
                solid[q - A0] &= (g[0] - r) ** 2 + (g[1] - c) ** 2 > Z["halfPx"] ** 2
    solid = np.stack([fill(x, h) for x, h in zip(solid, H)])
    for z, r, c in Q["outside"]:
        marks[z - A0][(g[0] - r) ** 2 + (g[1] - c) ** 2 <= Q["markPx"] ** 2] = 3
    deep = np.stack([nd.distance_transform_edt(x) for x in solid])
    lab = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(sitk.GetImageFromArray((1000 - 10 * np.minimum(deep, 90)).astype(np.uint16)), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False))
    disk = np.hypot(*np.mgrid[-Q["openPx"]:Q["openPx"] + 1, -Q["openPx"]:Q["openPx"] + 1]) <= Q["openPx"]
    out = np.zeros(solid.shape, np.uint8)
    for i in (1, 2):
        m = np.stack([nd.binary_opening(x, disk) for x in (lab == i) & solid])
        pc, _ = nd.label(m)
        m = pc == np.bincount(pc.ravel())[1:].argmax() + 1
        out[np.stack([fill(nd.binary_closing(x, disk), h) for x, h in zip(m, H)]) & (out == 0) & ~H] = i
    return {"lab": out}


def photo():
    hum, first, y, mid = humerus_photo()
    k = [sha_file(f"{CACHE}/raw/{S['photos']['pin']}"), CFG["humerus"]["maskSha256"]]
    a, k = stage("elbow-forearm-photo", photo_bones, [Q, BONES], *k, args=(hum, first))
    return a["lab"], k, y, mid


def far_field(m, sm=(0, 0, 0)):
    im = sitk.GetImageFromArray(m.astype(np.uint8))
    im.SetSpacing([PX, PX, 1.0])
    f = sitk.GetArrayFromImage(sitk.SignedMaurerDistanceMap(im, insideIsPositive=True, squaredDistance=False, useImageSpacing=True))
    return nd.gaussian_filter(f, [sm[0], sm[1] / PX, sm[2] / PX], mode="nearest") if any(sm) else f


def to_photo(p, y, mid, first):
    """CT position (slice, row, col in mm) to photograph index, by the frozen humerus's own move."""
    return (Rotation.from_rotvec(-y[:3]).apply(p - mid - y[3:]) + mid - [first, 0, 0]) / STEP + [first - A0, 0, 0]


def ct_edges(hu, y, mid, first, hum):
    """Points on every edge the CT shows of each bone (slice, row, col in mm), also where the scan circle cuts part of it off. Near the rim of the circle
    all tissue reads too bright, so the usual brightness of soft tissue at each distance from the rim is taken off first."""
    F, out = Q["fit"], []
    z0, z1 = (f(x[k] for x in F["slices"].values()) for k, f in ((0, min), (1, max)))
    h = hu[(z0 - C["slices"][0]) * N:(z1 - C["slices"][0]) * N + 1].copy()
    r = np.hypot(*((np.indices(h.shape[1:]) / N + np.array([C["rows"][0], C["cols"][0]])[:, None, None] + 0.5) * S["pixelMm"] - 240))
    ring, gone = np.clip(((240 - r) * 2).astype(int), 0, 80), r > 238
    for a in range(0, len(h), 20):
        x = h[a:a + 20]
        level = np.array([np.median(q[q > -300]) if (q > -300).any() else 0 for q in (x[:, (ring == k) & ~gone] for k in range(81))])
        h[a:a + 20] = x - np.maximum(level[ring] - 50, 0)
    h = nd.gaussian_filter(np.where(gone, 0, h), F["smoothMm"] / SP)
    bone = np.stack([nd.binary_opening(nd.binary_fill_holes(x | gone) & ~gone, iterations=2) for x in h > F["ctHu"]])
    e = np.argwhere(bone & ~nd.binary_erosion(bone, np.ones((1, 3, 3)))) / N + [z0, C["rows"][0], C["cols"][0]]
    e = e[np.hypot(*((e[:, 1:] + 0.5) * S["pixelMm"] - 240).T) < F["insideCircleMm"]]
    q = to_photo(e * MM, y, mid, first) + [A0 - first, 0, 0]
    e = e[nd.map_coordinates(far_field(hum), q.T, order=1, mode="constant", cval=-99) < -F["offHumerusMm"]]
    ulna = e[:, 1] > np.interp(e[:, 0], *zip(*F["between"]))  # the ulna lies behind this line, the radius in front
    for b, m in zip(BONES, (~ulna, ulna)):
        a, z = F["slices"][b]
        out.append(e[m & (e[:, 0] >= a) & (e[:, 0] <= z)] * MM)
    return out


def fit_bones(hu, ph, hum, y, mid, first):
    """One rigid move for each bone from the photographs to the CT. The humerus's move does not serve: the forearm lay a little turned and bent at the elbow
    between the scan and the freezing. Each move starts from the humerus's and is fitted to every edge the CT shows of that bone."""
    E, res, par = ct_edges(hu, y, mid, first, hum), {}, {}
    for i, b in enumerate(BONES):
        F = far_field(ph == i + 1)
        def look(m, p):
            q = to_photo(p, m, mid, first).T
            return nd.map_coordinates(F, q, order=1, mode="nearest"), (q[0] >= 0) & (q[0] <= len(ph) - 1)
        p = E[i][::5]
        gap = Q["fit"]["blurMm"]  # the CT blurs hard bone outward, so its outline stands this far outside the photograph's
        def wide(m):
            d, use = look(m, p)
            return np.where(use, d + gap, 0)
        def close(m):
            return 3 * np.tanh(wide(m) / 3)
        starts = [y + np.r_[t, s] for t in ([0, 0, 0], [-0.15, 0, 0], [0.15, 0, 0], [0, 0.1, 0], [0, -0.1, 0]) for s in ([0, 0, 0], [0, 0, -8], [5, 0, -5], [-5, 0, -5])]
        def run(x0):
            o = dict(x_scale=[0.01] * 3 + [1] * 3, max_nfev=60)
            return least_squares(close, least_squares(wide, x0, loss="soft_l1", f_scale=2, **o).x, loss="soft_l1", f_scale=0.5, **o)
        with ThreadPoolExecutor(8) as ex:
            R = sorted(ex.map(run, starts), key=lambda r: r.cost)
        res[b] = R[0].x
        res[b + "-spread"] = np.array([np.abs(r.x - R[0].x).max() for r in R if r.cost < 1.02 * R[0].cost])  # do other starts end in the same place?
        for w, m in (("humerus-move", y), ("own-move", R[0].x)):
            d, use = look(m, E[i])
            d = d[use]
            res[f"{b}-{w}"] = np.array([np.abs(d).mean(), np.median(np.abs(d)), np.percentile(np.abs(d), 95), d.mean(), len(d)])
            z = E[i][use, 0]
            par[w] = [np.abs(d[(z >= a) & (z < a + 10)]).mean().round(2) if ((z >= a) & (z < a + 10)).any() else -1 for a in range(1540, 1680, 10)]
        res[b + "-by10"] = np.array(par["own-move"])
        turn = Rotation.from_rotvec(R[0].x[:3]) * Rotation.from_rotvec(y[:3]).inv()
        res[b + "-turnDeg"] = np.degrees(turn.as_rotvec())
    return res


def separate(hu, L):
    """The shafts are marked by their hard bone. Near the wrist, small balls of bright bone mark each bone's own end and its neighbours. The watershed
    floods from bright to dark, so two walls that blur together part at their weakest point."""
    P, names = CFG["separation"], list(CFG["seeds"])
    marks = np.zeros(hu.shape, np.uint8)
    pc, _ = nd.label(hu > P["shaftHu"])
    wall = (hu > P["coreHu"]) & (L < P["valleyMax"])
    for i, n in enumerate(names, 1):
        for s in CFG["seeds"][n]:
            if len(s) == 3:
                near = segment.ball(hu.shape, segment.to_index(s), 5)
                c = pc[near][np.argmax(hu[near])]  # the hardest bone near the middle of the shaft
                if not c or (marks[pc == c] > 0).any() and marks[pc == c].max() != i:
                    raise SystemExit(f"{n}: seed {s} is not in hard bone, or its piece is already taken")
                marks[pc == c] = i
            else:  # slice, row, col, reach in mm
                b = segment.ball(hu.shape, segment.to_index(s[:3]), s[3]) & wall
                if not b.any() or ((marks[b] > 0) & (marks[b] != i)).any():
                    raise SystemExit(f"{n} {s}: {'runs into another marker' if b.any() else 'no bright bone here'}")
                marks[b] = i
    level = np.clip(1000 - hu, 0, 1100) + P["valleyWeight"] * np.clip(L, 0, 500)
    lab = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(sitk.GetImageFromArray(level.astype(np.uint16)), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False))
    lab[hu < P["domainHu"]] = 0
    return {"lab": lab.astype(np.uint8)}


def join(hu, lab, ph, moves, mid, first):
    """The photographed outlines laid into the CT grid as signed distances. Each bone fades into the CT where the CT first shows it whole."""
    J, T = CFG["join"], CFG["thresholdHu"]
    zz = np.arange(len(hu)) / N + C["slices"][0]
    end = int((max(b for _, b in J["fade"].values()) - C["slices"][0]) * N) + 1
    g = np.indices((end,) + hu.shape[1:], np.float32).reshape(3, -1).T / N + [C["slices"][0], C["rows"][0], C["cols"][0]]
    sm = (J["smoothSliceMm"], J["smoothMm"], J["smoothMm"])
    fields = [far_field(ph == i, sm) for i in (1, 2)]
    def part(p):
        p = p * MM
        return [nd.map_coordinates(f, to_photo(p, m, mid, first).T, order=1, mode="nearest") for f, m in zip(fields, moves)]
    with ThreadPoolExecutor(8) as ex:
        R = list(ex.map(part, np.array_split(g, 32)))
    F = [np.concatenate([r[i] for r in R]).reshape((end,) + hu.shape[1:]).astype(np.float32) for i in (0, 1)]
    near = F[1] > F[0]  # the ulna is the nearer bone here
    out, new = hu.copy(), lab.copy()
    for i, b in enumerate(BONES):
        z0, z1 = J["fade"][b]
        w = np.clip((zz[:end] - z0) / (z1 - z0), 0, 1)[:, None, None].astype(np.float32)
        mine = (near == bool(i)) & (w < 1)
        blend = (1 - w) * np.clip(T + J["huPerMm"] * F[i], T - 400, T + 400) + w * np.clip(hu[:end], T - 400, T + 400)
        out[:end][mine] = blend[mine]
        new[:end][mine] = np.where(F[i] > -J["reachMm"], i + 1, 0)[mine]
        new[:end][(new[:end] == i + 1) & (F[i] < -J["strayMm"])] = 0  # noise near the rim of the scan circle, well away from the photographed bone
    return {"hu": out, "lab": new}


def labels():
    hu, k = load_ct()
    L, kv = stage("elbow-forearm-valley", lambda: {"L": segment.valley(hu)}, [CFG["separation"]["valleySigmaMm"], inspect.getsource(segment.valley)], k)
    a, ks = stage("elbow-forearm-separate", separate, [CFG["separation"], CFG["seeds"]], kv, args=(hu, L["L"]))
    ph, kp, y, mid = photo()
    first = CFG["humerus"]["firstPhoto"]
    f, kf = stage("elbow-forearm-fit", fit_bones, [Q["fit"], *map(inspect.getsource, (ct_edges, to_photo))], k, kp, CFG["humerus"]["fitSha256"], args=(hu, ph, humerus_photo()[0], y, mid, first))
    j, kj = stage("elbow-forearm-join", join, [CFG["join"], CFG["thresholdHu"], *map(inspect.getsource, (to_photo, far_field))], ks, kp, kf, args=(hu, a["lab"], ph, [f[b] for b in BONES], mid, first))
    return j["hu"], j["lab"], list(CFG["seeds"]), kj, {"raw": hu, "ct": a["lab"], "photo": ph, "fit": f, "y": y, "mid": mid, "first": first}


def solid_of(b, hu, lab, names, k):
    spec = CFG["bones"][b]
    def run():
        i = names.index(b) + 1
        pc, _ = nd.label((lab == i) & (hu > CFG["thresholdHu"]))
        box = nd.find_objects(pc)[np.bincount(pc.ravel())[1:].argmax()]
        at = tuple(slice(max(0, s.start - 14), s.stop + 14) for s in box)
        m, log = arm.filled(hu[at], lab[at], i, spec, at[0].start)
        for *box, r in spec.get("seal", []):  # a wall too thin for the scan: close small gaps, in a hand-set box only
            w = tuple(slice(max(0, int((lo - C[q][0]) * N) - o.start), int((hi - C[q][0]) * N) - o.start) for (lo, hi), q, o in zip(box, ("slices", "rows", "cols"), at))
            pad = np.pad(m, 12)
            c = nd.binary_fill_holes((dist_in(dist_in(~pad) < r) > r)[12:-12, 12:-12, 12:-12] | m) & ((lab[at] == i) | (lab[at] == 0))
            log.append(f"sealed {(c[w] & ~m[w]).sum() * SP.prod() / 1000:.2f} ml of gaps by a {r} mm closing in the box {box}")
            m[w] |= c[w]
        out = np.zeros(hu.shape, bool)
        out[at] = m
        return {"m": out, "log": np.array(log)}
    p = [CFG["thresholdHu"], CFG["closeMm"], CFG["marrow"], b, {x: spec[x] for x in spec if x not in ("node", "triangles")}, inspect.getsource(arm.filled)]
    a, key_ = stage(f"elbow-forearm-solid-{b}", run, p, k)
    return {**a, "key": key_}


def pose():
    """Every bone takes the frozen femur's rigid move, as the arm and pelvis did, so the elbow stays as scanned. F: the frozen humerus and hip bone."""
    hu, lab, names, k, _ = labels()
    _, _, R, t, man, _ = frozen_femur()
    src = [inspect.getsource(f) for f in (arm.skin, mesh.volume_sign, mesh.deviation)]
    def one(b):
        n, a = CFG["bones"][b]["triangles"], solid_of(b, hu, lab, names, k)
        d, key_ = stage(f"elbow-forearm-mesh-{b}", arm.skin, [CFG[x] for x in ("thresholdHu", "contactGapVoxels", "fieldSigmaMm", "smooth")] + [b, n] + src, a["key"], args=(hu, lab, names.index(b) + 1, a["m"], n))
        return b, d, key_, a["log"]
    with ThreadPoolExecutor(2) as ex:
        done = list(ex.map(one, CFG["bones"]))
    M, P, keys = {}, {}, {}
    for b, m, key_, log in done:
        m["v"], m["f"], n = tidy(m["v"], m["f"])
        m["log"] = np.array([*log, *m["log"]] + ([f"removed {n} dangling triangle(s) left by the simplification"] if n else []))
        M[b], keys[b] = m, key_
        P[b] = {"v": m["v"] @ R.T + t, "vFull": m["vFull"] @ R.T + t, "f": m["f"], "fFull": m["fFull"]}
    near = {n: read_frozen(r)[0][n] for r, n in CFG["frozenNeighbours"]}
    log = [f"both bones: moved with the frozen femur of {man['file']} as one rigid block, as the frozen humerus was, so the elbow stays as scanned"]
    return P, {"humerus": near["humerus"]}, log, M, keys, near


def frame(P):
    """The ulna's own directions in the frozen pose: up the shaft, and front, from the back of the olecranon to the tip of the coronoid."""
    u = P["ulna"]["vFull"]
    c = u - u.mean(0)
    up = np.linalg.svd(c[::7], full_matrices=False)[2][0]
    up *= np.sign(up[1])
    h = c @ up
    return u, up, h


def measure(P):
    far = lambda v: (lambda q: max(np.linalg.norm(q - x, axis=1).max() for x in q))(v[np.unique(arm.ConvexHull(v).simplices)])
    r, u = P["radius"]["vFull"], P["ulna"]["vFull"]
    def ends(v):
        up = np.linalg.svd((v - v.mean(0))[::7], full_matrices=False)[2][0]
        up *= np.sign(up[1])
        a = np.cross(up, [0, 0, 1.0])
        a /= np.linalg.norm(a)
        h = v @ up
        def wide(lo, hi):
            q = v[(h >= lo) & (h <= hi)]
            w = [np.ptp(q @ (a * np.cos(x) + np.cross(up, a) * np.sin(x))) for x in np.radians(np.arange(0, 180, 2))]
            return max(w), min(w)
        return h, wide
    h, wide = ends(r)
    head = wide(h.max() - 7, h.max())
    low = wide(h.min(), h.min() + 25)
    hu, wu = ends(u)
    return {k: float(x) for k, x in {"radius greatest length": far(r), "radial head, widest": head[0], "radial head, narrowest": head[1], "radius lower end, widest": low[0],
            "ulna greatest length": far(u), "ulnar head and styloid, widest": wu(hu.min(), hu.min() + 15)[0]}.items()}


def side(P, near):
    """Right side, tested on the bones' own shape: seen from the front (the way the elbow hollow of the ulna faces) with the elbow up, the radius lies to
    the outer side, which for a right arm is front x up. The mirror image would fail."""
    u, up, h = frame(P)
    top = u[h > h.max() - 45]
    r = P["radius"]["vFull"]
    hum = near["humerus"][0]
    ht = (top - u.mean(0)) @ up
    beak = top[ht > ht.max() - 6].mean(0)  # olecranon
    shaft = u[np.abs(h - (h.max() - 70)) < 5].mean(0)
    rh = r[r @ up > (r @ up).max() - 8].mean(0)
    trochlea = hum[hum[:, 1] < hum[:, 1].min() + 12].mean(0)
    front = trochlea - (beak + shaft) / 2  # the hollow faces the trochlea
    front -= up * (front @ up)
    out = np.cross(front, up)
    low = lambda v: v[v @ up < (v @ up).min() + 12].mean(0)
    d = lambda a, b: np.linalg.norm(a[:, None] - b[None], axis=2).min()
    return {"radialHeadOnOuterSideOfUlna": bool((rh - shaft) @ out > 0), "olecranonAboveRadialHead": bool(((beak - rh) @ up) > 5), "olecranonBehindHumerus": bool((beak - trochlea) @ front < 0),
            "radiusReachesLowerThanUlna": bool(low(r) @ up < low(u) @ up), "radialHeadFacesHumerus": bool(signed(r[r @ up > (r @ up).max() - 3][::20], *near["humerus"]).min() < 6),
            "wristEndsSideBySide": bool(d(r[r @ up < (r @ up).min() + 25][::15], u[u @ up < (u @ up).min() + 25][::15]) < 6)}


def report():
    P, _, log, M, keys, near = pose()
    G = {b: (p["v"], p["f"]) for b, p in P.items()} | near
    r = {"bones": {b: {**qa.topology(*G[b]), "selfIntersections": qa.crossings(*G[b]), "simplifyMaxMm": round(float(M[b]["simplifyMax"]), 3)} for b in P}}
    def pair(ab):
        a, b = ab
        va, vb = G[a][0], G[b][0]
        close = lambda v, w: v[((v > w.min(0) - 10) & (v < w.max(0) + 10)).all(1)]
        d = np.r_[signed(close(va, vb), *G[b]), signed(close(vb, va), *G[a]), 99.0]
        return "/".join(ab), {"closestMm": round(float(d.min()), 2), "verticesInside": int((d < 0).sum()), "trianglesCrossing": qa.crossings(*G[a], *G[b])}
    with ThreadPoolExecutor(4) as ex:
        r["pairs"] = dict(ex.map(pair, [("radius", "ulna")] + [(b, n) for b in P for n in near]))
    r["pairsNote"] = "also tested against the frozen humerus and hip bone; 99 means further apart than 10 mm. Ribs, sternum and spine are built in the other lane, so overlap with them is still to be checked after the merge"
    r["side"] = side(P, near)
    r["size"] = {k: {"mm": round(x, 1), "published": None, "sd": None, "verdict": None, "source": "no reference used"} for k, x in measure(P).items()}
    r["sizeNeedsDisposition"] = []
    bad = [b for b, q in r["bones"].items() if any(q[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")) or q["pieces"] != 1 or q["euler"] != 2]
    bad += [k for k, q in r["pairs"].items() if q["verticesInside"] or q["trianglesCrossing"]] + [k for k, q in r["side"].items() if not q]
    r["fails"] = bad
    return r, P, log, M, keys


def fit_check():
    _, _, _, _, X = labels()
    f = X["fit"]
    for b in BONES:
        print(f"{b}: photographs to CT edge, mean, median, 95th, signed mm, points: by the humerus's move {f[b + '-humerus-move'].round(2)}, by its own {f[b + '-own-move'].round(2)}")
        print(f"   mean by 10 slices from 1540 {f[b + '-by10'].tolist()}; turned {f[b + '-turnDeg'].round(1)} deg against the humerus (slice, row, col axes); {len(f[b + '-spread'])} starts agree to {f[b + '-spread'].max():.2f}; move {f[b].round(3)}")


if __name__ == "__main__":
    fit_check()
    if sys.argv[1:] == ["fit"]:
        sys.exit()
    r, _, log, M, _ = report()
    print(*log, sep="\n")
    for b in M:
        print(b, *M[b]["log"], sep="\n   ")
    for k in ("bones", "pairs", "size"):
        print(k, *(f"  {b}: {q}" for b, q in r[k].items()), sep="\n")
    print(r["side"], "\nFAILS", r["fails"])
    sys.exit(1 if r["fails"] else 0)
