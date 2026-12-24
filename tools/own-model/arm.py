"""Shoulder and arm: right clavicle, scapula and humerus. The CT cuts off the outer side of the lower humerus, so that end comes from NLM's colour
photographs of the same donor, fitted to the part the CT does show. Never opens another model."""
import inspect, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk, vtk
from scipy.optimize import least_squares
from scipy.spatial import ConvexHull
from scipy.spatial.transform import Rotation
from vtk.util.numpy_support import numpy_to_vtk
import mesh, qa, segment
from common import CACHE, CFG, sha_file, stage
from pelvis import frozen_femur
from pose import signed
from segment import C, S, SP, dist_in
from thigh import tidy

Q = CFG["photo"]


def ct():
    """Upsampled HU (slice, row, col) on the 0.94 mm grid. Slices above 1250 have finer pixels: each is resampled by its own header. Outside the scan circle: -2000."""
    n = CFG["upsample"]
    row, col = (np.arange((C[k][1] - C[k][0] - 1) * n + 1) / n + C[k][0] for k in ("rows", "cols"))
    x, y = np.meshgrid((col + 0.5) * S["pixelMm"] - 240, (row + 0.5) * S["pixelMm"] - 240)
    def read(i):
        b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/ct/c_vf{i}.fre.Z"], capture_output=True, check=True).stdout
        head = lambda o: float(np.frombuffer(b[o:o + 4], ">f4")[0])
        fov, px = head(2428), head(2444)
        v = np.frombuffer(b[S["headerBytes"]:], ">i2").reshape(512, 512).astype(np.float32) + S["huOffset"]
        o = nd.map_coordinates(v, [(y + fov / 2) / px - 0.5, (x + fov / 2) / px - 0.5], order=3, mode="nearest", output=np.float32)
        o[np.hypot(x, y) > fov / 2 - 1.5] = -2000
        return o
    with ThreadPoolExecutor(8) as ex:
        v = np.stack(list(ex.map(read, range(*C["slices"]))))
    out = np.empty(((len(v) - 1) * n + 1,) + v.shape[1:], np.float32)
    co = nd.spline_filter1d(v, 3, axis=0, output=np.float32, mode="mirror")
    for k in range(len(out)):
        i, t = divmod(k, n)
        t = t / n
        w = ((1 - t) ** 3 / 6, (3 * t**3 - 6 * t**2 + 4) / 6, (-3 * t**3 + 3 * t**2 + 3 * t + 1) / 6, t**3 / 6)
        at = [abs(j) if j < len(v) else 2 * (len(v) - 1) - j for j in range(i - 1, i + 3)]
        out[k] = sum(np.float32(a) * co[j] for a, j in zip(w, at))
    return {"hu": out}


def load_ct():
    a, k = stage("arm-ct", ct, [C, CFG["upsample"], {x: S[x] for x in ("pixelMm", "huOffset", "headerBytes")}], sha_file(f"{CACHE}/raw/{S['pin']}"))
    return a["hu"], k


def photo_block(a, b):
    """The humerus in one unbroken run of photographs. Markers inside the bone and in its neighbours, all dark tissue joined to the outside, then a
    watershed on the colour edges. Rows are flipped so the front is up, as in the CT."""
    def read(i):
        r = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/photo/avf{i}a.raw.Z"], capture_output=True, check=True).stdout
        return np.frombuffer(r, np.uint8).reshape(3, 1216, 2048)[:, Q["rows"][0]:Q["rows"][1], Q["cols"][0]:Q["cols"][1]][:, ::-1]
    with ThreadPoolExecutor(8) as ex:
        v = np.stack(list(ex.map(read, range(a, b + 1)))).astype(np.float32)  # slice, colour, row, col
    v = nd.gaussian_filter(v, (0, 0, 1, 1))
    green = v[:, 1]
    edge = np.interp(np.arange(a, b + 1), *zip(*Q["edge"]))[:, None, None]  # brightness halfway between bone and what lies beside it
    bright = (green > edge) & (v[:, 0] > v[:, 2])
    marks = np.zeros(bright.shape, np.uint8)
    marks[:, :3] = marks[:, -3:] = marks[:, :, :3] = marks[:, :, -3:] = 2
    g = np.ogrid[:bright.shape[1], :bright.shape[2]]
    for v_, key in ((2, "outside"), (1, "inside")):
        for line in Q[key]:
            s = line[0][0] - a
            if not 0 <= s < len(bright):
                continue
            p = np.array([q[1:] for q in line], float)
            p = np.vstack([p[:1]] + [u + (w - u) * np.linspace(0, 1, 40)[:, None] for u, w in zip(p[:-1], p[1:])])
            for r, c in p:
                m = (g[0] - r) ** 2 + (g[1] - c) ** 2 <= Q["markPx"] ** 2
                marks[s][m & ((marks[s] != 2) | (v_ == 2))] = v_
    left, right = (np.interp(np.arange(a, b + 1), *zip(*Q[k]))[:, None, None] for k in ("leftOf", "rightOf"))  # skin fat is as bright as bone
    bright &= (g[0] > Q["window"][0]) & (g[0] < Q["window"][1]) & (g[1] < right) & (g[1] > left)
    def fill(x):  # red marrow is dark, and lies only in the shaft
        h, _ = nd.label(~x)
        return x | (np.bincount(h.ravel()) < Q["marrowPx"])[h]
    solid = np.stack([fill(x) if i + a <= Q["fillTo"] else x for i, x in enumerate(bright)])
    for s, r, c, rad in Q["add"]:  # bone the brightness edge misses, seen by eye
        if a <= s <= b:
            solid[s - a] |= (g[0] - r) ** 2 + (g[1] - c) ** 2 <= rad**2
    deep = np.stack([nd.distance_transform_edt(x) for x in solid])  # two bones that touch part at the narrowest place between their markers
    lab = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(sitk.GetImageFromArray((1000 - 10 * np.minimum(deep, 90)).astype(np.uint16)), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False))
    disk = np.hypot(*np.mgrid[-Q["openPx"]:Q["openPx"] + 1, -Q["openPx"]:Q["openPx"] + 1]) <= Q["openPx"]
    m = np.stack([nd.binary_opening(x, disk) for x in (lab == 1) & solid])  # drops threads of fascia
    pc, _ = nd.label(m)
    m = pc == np.bincount(pc.ravel())[1:].argmax() + 1
    for s, *line in Q["plate"]["lines"]:
        if a <= s <= b:
            for u, w in zip(line[:-1], line[1:]):
                for r, c in np.linspace(u, w, 40):
                    m[s - a] |= (g[0] - r) ** 2 + (g[1] - c) ** 2 <= Q["plate"]["halfPx"] ** 2
    m = np.stack([nd.binary_closing(x, disk) for x in m])
    return {"mask": np.stack([fill(x) for x in m])}


def photo():
    k = sha_file(f"{CACHE}/raw/{S['photos']['pin']}")
    return [(a, *stage(f"arm-photo-{a}", photo_block, [a, b, {x: Q[x] for x in ("rows", "cols", "edge", "fillTo", "openPx", "leftOf", "rightOf", "window", "marrowPx", "add", "plate", "markPx", "inside", "outside")}], k, args=(a, b))) for a, b in Q["blocks"]]


MM = np.array([S["sliceMm"], S["pixelMm"], S["pixelMm"]])


def outline(hu):
    """Points on the CT's edge of the lower humerus (slice, row, col in mm). Near the rim of the scan circle all tissue reads too bright, so the
    usual brightness of soft tissue at each distance from the rim is taken off first."""
    F, n = Q["fit"], CFG["upsample"]
    z0 = (Q["blocks"][0][0] - C["slices"][0]) * n
    h = hu[z0:, 200:, :200]  # rows from 290 on, columns up to 64: the right arm only
    r = np.hypot(*((np.indices(h.shape[1:]) / n + np.array([C["rows"][0] + 100, C["cols"][0]])[:, None, None] + 0.5) * S["pixelMm"] - 240))
    ring = np.clip(((240 - r) * 2).astype(int), 0, 120)
    inside = r < 239
    soft = np.array([np.median(h[::4, (ring == k) & inside]) if ((ring == k) & inside).any() else 0 for k in range(121)])
    gone = r > 238
    h = nd.gaussian_filter(np.where(gone, 0, h - soft[ring]), F["smoothMm"] / SP)
    bone = np.stack([nd.binary_opening(nd.binary_fill_holes(x | gone) & ~gone, iterations=3) for x in h > np.interp(np.arange(len(h)) / n + Q["blocks"][0][0], *zip(*F["ctHu"]))[:, None, None]])
    pc, _ = nd.label(bone)
    bone = pc == np.bincount(pc.ravel())[1:].argmax() + 1
    rim = np.argwhere(bone & ~nd.binary_erosion(bone, np.ones((1, 3, 3)))) / n + [Q["blocks"][0][0], C["rows"][0] + 100, C["cols"][0]]
    p = rim * MM
    return p[np.hypot(*(p[:, 1:] + MM[1:] / 2 - 240).T) < F["insideCircleMm"]]


def fit_blocks(hu, *blocks):
    """The rigid move from each photo block to the CT, found by laying the CT's bone edge on the photographed outline. Turn and in-plane shift are
    free for each block. The shift along the arm is shared: NLM's slice numbers run on across the lost slices, and a straight shaft cannot fix it,
    but the elbow can. Below the joint line the CT's edge is the ulna, so slices after lastCtSlice are not used."""
    F, px = Q["fit"], S["photos"]["pixelMm"]
    P, step, D = outline(hu), np.array([1.0, px, px]), []
    P = P[P[:, 0] <= F["lastCtSlice"]]
    for a, b, m in blocks:
        im = sitk.GetImageFromArray(m.astype(np.uint8))
        im.SetSpacing([px, px, 1.0])
        far = sitk.GetArrayFromImage(sitk.SignedMaurerDistanceMap(im, insideIsPositive=True, squaredDistance=False, useImageSpacing=True))
        D.append((a, b, far, np.argwhere(m).mean(0) * step + [a, 0, 0]))
    part = lambda x, j: np.r_[x[1 + 5 * j:4 + 5 * j], x[0], x[4 + 5 * j:6 + 5 * j]]  # turn (3), shift (slice, row, col)
    def look(y, j, p):  # CT to photograph
        a, b, far, mid = D[j]
        i = ((Rotation.from_rotvec(-y[:3]).apply(p - mid - y[3:]) + mid - [a, 0, 0]) / step).T
        return nd.map_coordinates(far, i, order=1, mode="nearest"), (i[0] >= 0) & (i[0] <= b - a)
    def cost(x):
        out = []
        for j in range(len(D)):
            y = part(x, j)
            d, use = look(y, j, P[::5])
            out += [np.where(use, 3 * np.tanh(d / 3), 0), 30 * np.maximum(np.abs(y[:3]) - F["maxTiltRad"], 0) * 50]
        return np.concatenate(out)
    starts = [np.r_[dz, 0, 0, 0, 175 + u, -44 + w, 0, 0, 0, 175 + u, -44 + w] for dz in (-12, -9, -6, 0, 6) for u, w in ((0, 0), (3, 3), (-3, -3))]
    with ThreadPoolExecutor(8) as ex:
        r = min(ex.map(lambda x0: least_squares(cost, x0, loss="soft_l1", f_scale=0.5, x_scale=[1] + ([0.01] * 3 + [1, 1]) * 2), starts), key=lambda r: r.cost)
    res = {}
    for j, (a, b, far, mid) in enumerate(D):
        y = part(r.x, j)
        d, use = look(y, j, P)
        e = np.abs(d[use])
        print(f"  photographs from {a}: turned {np.degrees(y[:3]).round(2)} deg, moved {y[3:].round(2)} mm (slice, row, col); {use.sum()} CT edge points: mean {e.mean():.2f} mm, median {np.median(e):.2f}, 95th {np.percentile(e, 95):.2f}, signed {d[use].mean():.2f}")
        res |= {f"x{a}": y, f"mid{a}": mid, f"err{a}": np.array([e.mean(), np.median(e), np.percentile(e, 95), d[use].mean()])}
    return res


def separate(hu, L):
    """Each marker is the whole piece of hard bone, above markHu, that holds the seed point: at that level nothing touches. The watershed then
    floods from bright to dark, so two walls that blur together part at their weakest point."""
    P, names = CFG["separation"], list(CFG["seeds"])
    pc, _ = nd.label(hu > P["markHu"])
    marks = np.zeros(hu.shape, np.uint8)
    for i, n in enumerate(names, 1):
        for s in CFG["seeds"][n]:
            c = pc[segment.to_index(s)]
            if not c or (marks[pc == c] > 0).any() and marks[pc == c].max() != i:
                raise SystemExit(f"{n}: seed {s} is not in hard bone, or its piece is already taken")
            marks[pc == c] = i
    level = np.clip(1000 - hu, 0, 1100) + P["valleyWeight"] * np.clip(L, 0, 500)
    lab = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(sitk.GetImageFromArray(level.astype(np.uint16)), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False))
    lab[hu < P["domainHu"]] = 0
    return {"lab": lab.astype(np.uint8), "ml": np.array([(marks == i).sum() * SP.prod() / 1000 for i in range(1, len(names) + 1)])}


def join(hu, lab, R, *blocks):
    """The lower humerus from the photographs, laid into the CT grid. Inside each block: signed distance to the photographed outline. Between
    the blocks, where NLM lost slices: a straight blend of the two end outlines. Above: the CT, faded over a few slices."""
    J, n, px = CFG["join"], CFG["upsample"], S["photos"]["pixelMm"]
    i = list(CFG["seeds"]).index("humerus") + 1
    z0 = (J["fade"][0] - C["slices"][0]) * n
    cols = slice(0, (J["colsTo"] - C["cols"][0]) * n)
    g = np.indices((hu.shape[0] - z0, hu.shape[1], cols.stop), np.float32).reshape(3, -1).T / n + [J["fade"][0], C["rows"][0], C["cols"][0]]
    p, D, at = g * MM, [], []
    for a, b, m in blocks:
        im = sitk.GetImageFromArray(m.astype(np.uint8))
        im.SetSpacing([px, px, 1.0])
        far = nd.gaussian_filter(sitk.GetArrayFromImage(sitk.SignedMaurerDistanceMap(im, insideIsPositive=True, squaredDistance=False, useImageSpacing=True)), [J["smoothSliceMm"], J["smoothMm"] / px, J["smoothMm"] / px], mode="nearest")
        y, mid = R[f"x{a}"], R[f"mid{a}"]
        q = ((Rotation.from_rotvec(-y[:3]).apply(p - mid - y[3:]) + mid - [a, 0, 0]) / [1.0, px, px]).T
        with ThreadPoolExecutor(8) as ex:
            D.append(np.concatenate(list(ex.map(lambda s: nd.map_coordinates(far, s, order=1, mode="nearest"), np.array_split(q, 8, 1)))))
        at.append(q[0])
    over, under = np.maximum(at[0] - (blocks[0][1] - blocks[0][0]), 0), np.maximum(-at[1], 0)
    t = np.where(under == 0, 1, over / np.maximum(over + under, 1e-6))
    F = ((1 - t) * D[0] + t * D[1]).reshape(hu.shape[0] - z0, hu.shape[1], -1)
    gap = ((over > 0) & (under > 0)).reshape(F.shape)
    T = CFG["thresholdHu"]
    u, v = ((q - C["slices"][0]) * n for q in J["shaft"])
    v += 1
    # near the rim of the scan circle all tissue reads too bright: take off the usual soft tissue level at each distance from the rim
    cc = (J["colsTo"] - C["cols"][0]) * n
    arm_ = hu[u:v, :, :cc]
    r = np.hypot(*((np.indices(arm_.shape[1:]) / n + np.array([C["rows"][0], C["cols"][0]])[:, None, None] + 0.5) * S["pixelMm"] - 240))
    ring, inside = np.clip(((240 - r) * 2).astype(int), 0, J["rings"]), r < 238
    level = lambda x: np.median(x[x > -300]) if (x > -300).any() else 0  # muscle, not air
    med = np.array([[level(x[(ring == q) & inside]) for q in range(J["rings"] + 1)] for x in arm_[::4]])
    med = nd.gaussian_filter(med, (J["ringSliceMm"] / SP[0] / 4, 1.5), mode="nearest").repeat(4, 0)[:len(arm_)]
    hu = hu.copy()
    flat = arm_ - np.maximum(med[:, ring] - J["softHu"], 0)
    hu[u:v, :, :cc] = np.where(inside, nd.gaussian_filter(flat, J["shaftSmoothMm"] / SP), -2000)
    z = np.arange(len(F)) / n + J["fade"][0]
    w = np.clip((z - J["fade"][0]) / (J["fade"][1] - J["fade"][0]), 0, 1)[:, None, None].astype(np.float32)
    old, l = hu[z0:, :, cols], lab[z0:, :, cols]
    out, new = hu.copy(), lab.copy()
    out[z0:, :, cols] = (1 - w) * np.clip(old, T - 400, T + 400) + w * np.clip(T + J["huPerMm"] * F, T - 400, T + 400)
    keep = (F > -J["reachMm"]) | (l == i) & (w < 1)
    new[z0:, :, cols] = np.where(keep, i, np.where(l == i, 0, l))
    new[z0:, :, cols.stop:][lab[z0:, :, cols.stop:] == i] = 0
    s = new[u:v]  # what is left of the noise beside the shaft: keep only what lies on the hard shaft
    pc, _ = nd.label((s == i) & (out[u:v] > J["shaftHu"]))
    core = np.stack([nd.binary_fill_holes(x) for x in pc == np.bincount(pc.ravel())[1:].argmax() + 1])
    s[(s == i) & (dist_in(~core) > J["shaftMm"])] = 0
    return {"hu": out, "lab": new, "far": F.astype(np.float16), "gapSlices": z[gap.any((1, 2))]}


def labels():
    hu, k = load_ct()
    L, kv = stage("arm-valley", lambda: {"L": segment.valley(hu)}, [CFG["separation"]["valleySigmaMm"], inspect.getsource(segment.valley)], k)
    a, ks = stage("arm-separate", separate, [CFG["separation"], CFG["seeds"]], kv, args=(hu, L["L"]))
    B = photo()
    blocks = [(a_, a_ + len(m["mask"]) - 1, m["mask"]) for a_, m, _ in B]
    kb = [b[2] for b in B]
    R, kf = stage("arm-fit", fit_blocks, [Q["fit"], Q["blocks"], inspect.getsource(outline)], k, *kb, args=(hu, *blocks))
    j, kj = stage("arm-join", join, [CFG["join"], CFG["thresholdHu"]], ks, kf, *kb, args=(hu, a["lab"], R, *blocks))
    return j["hu"], j["lab"], list(CFG["seeds"]), kj, {"raw": hu, "fit": R, "far": j["far"], "gap": j["gapSlices"]}


def filled(hu, lab, i, spec, z0):
    """Solid bone. Returns (mask, repair log). mesh.solid drops everything thinner than about 3 mm at this pixel size, which would eat the blade of the
    scapula, so this keeps thin sheets: a bright ridge under the threshold still counts as bone."""
    T, A, log, ml = CFG["thresholdHu"], CFG["marrow"], [], SP.prod() / 1000
    mine, other = lab == i, (lab > 0) & (lab != i)
    def biggest(m):
        pc, n = nd.label(m)
        s = np.bincount(pc.ravel())
        s[0] = 0
        return pc == s.argmax(), n - 1, (s.sum() - s.max()) * ml
    m = mine & (hu > T)
    if "sheet" in spec:
        W = spec["sheet"]
        q = nd.gaussian_filter(hu, np.array([W["sliceSmoothMm"], 0.3, 0.3]) / SP)  # streaks change from slice to slice, the blade does not
        s = mine & (segment.valley(700 - np.clip(q, 0, 700)) > W["ridge"]) & (q > W["hu"])
        add = nd.binary_dilation(s) & mine & (q > W["edgeHu"]) & ~m
        m |= add
        z = int((W["steepBelow"] - C["slices"][0]) * CFG["upsample"]) - z0  # from here down the blade stands nearly upright, so anything a slice or two tall is a streak
        tall = nd.binary_opening(m, np.ones((W["steepVoxels"], 1, 1)))[z:]
        flat = m[z:] & (dist_in(~tall) > W["steepSkinMm"])  # the skin of a slanting blade is short too, so only what stands off it goes
        m[z:] &= ~flat
        log.append(f"streaks beside the lower blade: {flat.sum() * ml:.2f} ml taken off")
        thin = m & ~(dist_in(dist_in(m) <= W["whiskerMm"]) < W["whiskerMm"])
        pc, _ = nd.label(thin)
        off = (pc > 0) & (np.bincount(pc.ravel()) * ml * 1000 < W["whiskerMm3"])[pc]
        m &= ~off
        log.append(f"thin sheets: {add.sum() * ml:.2f} ml added where a bright ridge stays under {T} HU; {off.sum() * ml:.2f} ml of whiskers, thin bits under {W['whiskerMm3']} mm3, taken off")
    m, n, lost = biggest(m)
    log.append(f"dropped {n} loose pieces, {lost:.2f} ml in all")
    close = lambda x, r: dist_in(dist_in(~x) < r) > r
    c = (close(m, CFG["closeMm"]) | m) & ~other
    log.append(f"closing {CFG['closeMm']} mm added {(c & ~m).sum() * ml:.2f} ml")
    def slices(c):  # a tube-shaped bone: marrow walled in on one slice in any direction is inside, even if the canal leaks out further along
        out = nd.binary_fill_holes(c)
        for ax in range(3) if spec.get("fillSlices") else ():
            out |= np.moveaxis(np.stack([nd.binary_fill_holes(x) for x in np.moveaxis(c, ax, 0)]), 0, ax) & ~other
        return out
    full = slices(c)
    log.append(f"filled {(full & ~c).sum() * ml:.2f} ml of enclosed marrow space")
    low = mine & (nd.gaussian_filter(hu, spec.get("marrowSmoothMm", A["smoothMm"]) / SP) > spec.get("marrowHu", A["hu"]))
    if "marrowAbove" in spec:  # lower down, brightening near the rim of the scan circle lifts muscle over this level, and the thick shaft needs no help
        low[int((spec["marrowAbove"] - C["slices"][0]) * CFG["upsample"]) - z0:] = False
    low = biggest(low | full)[0]
    low = slices((close(low, CFG["closeMm"]) | low) & ~other)
    d = dist_in(low)
    r, inset = spec["marrowOpenMm"], spec.get("marrowInsetMm", A["insetMm"])
    deep = dist_in(d <= r) < r - inset  # opening drops ligament and cartilage stuck to the bone
    log.append(f"deep marrow, more than {inset} mm inside the {spec.get('marrowHu', A['hu'])} HU copy: {(deep & ~full).sum() * ml:.2f} ml made solid")
    full = nd.binary_fill_holes(full | deep)
    return full, log


def solids():
    """All bones as one label volume, for looking at."""
    hu, lab, names, k, _ = labels()
    out = np.zeros(lab.shape, np.uint8)
    for b, a in each(hu, lab, names, k).items():
        out[a["m"]] = names.index(b) + 1
    return out


def each(hu, lab, names, k):
    with ThreadPoolExecutor(3) as ex:
        return dict(zip(CFG["bones"], ex.map(lambda b: solid_of(b, hu, lab, names, k), CFG["bones"])))


def solid_of(b, hu, lab, names, k):
    spec = CFG["bones"][b]
    def run():
        i = names.index(b) + 1
        pc, _ = nd.label((lab == i) & (hu > CFG["thresholdHu"]))
        box = nd.find_objects(pc)[np.bincount(pc.ravel())[1:].argmax()]
        at = tuple(slice(max(0, s.start - 14), s.stop + 14) for s in box)  # work on the bone's own box only
        m, log = filled(hu[at], lab[at], i, spec, at[0].start)
        out = np.zeros(hu.shape, bool)
        out[at] = m
        return {"m": out, "log": np.array(log)}
    p = [CFG["thresholdHu"], CFG["closeMm"], CFG["marrow"], b, {x: spec[x] for x in spec if x not in ("node", "triangles")}, inspect.getsource(filled), inspect.getsource(segment.valley)]
    a, key_ = stage(f"arm-solid-{b}", run, p, k)
    return {**a, "key": key_}


def skin(hu, lab, i, m, triangles):
    """mesh.surface for a solid that is already made: the CT's own 250 HU surface, filled inside, stepped back one voxel beside a touching neighbour."""
    T, log = CFG["thresholdHu"], []
    w = np.argwhere(m)
    lo, hi = np.maximum(w.min(0) - 6, 0), np.minimum(w.max(0) + 7, m.shape)
    s = tuple(slice(a, b) for a, b in zip(lo, hi))
    m, h, l = m[s], hu[s], lab[s]
    f = np.where(m, np.maximum(h, T + 150), np.minimum(h, T - 5))
    other = nd.binary_dilation((l > 0) & (l != i), iterations=CFG["contactGapVoxels"])
    log.append(f"clearance beside touching neighbours: {(m & other).sum() * SP.prod() / 1000:.2f} ml taken off")
    f[other] = T - 300
    f = np.pad(nd.gaussian_filter(np.clip(f, T - 400, T + 400), CFG["fieldSigmaMm"] / SP), 1, constant_values=T - 400)
    im = vtk.vtkImageData()
    im.SetDimensions(*f.shape[::-1])
    im.GetPointData().SetScalars(numpy_to_vtk(f.ravel().astype(np.float32), deep=1))
    fe = vtk.vtkFlyingEdges3D()
    fe.SetInputData(im)
    fe.SetValue(0, T)
    fe.Update()
    v, t = mesh.arrays(mesh.run(vtk.vtkCleanPolyData, mesh.run(vtk.vtkPolyDataConnectivityFilter, fe.GetOutput(), SetExtractionModeToLargestRegion=None)))
    sl, ro, co = ((v[:, 2 - k] + lo[k] - 1) / CFG["upsample"] + C[q][0] for k, q in enumerate(("slices", "rows", "cols")))
    xyz = np.c_[S["originLeftMm"] + co * S["pixelMm"], -(sl * S["sliceMm"]), -(S["originPosteriorMm"] + ro * S["pixelMm"])]
    raw = mesh.poly(xyz, t if mesh.volume_sign(xyz, t) > 0 else t[:, ::-1])
    sm = mesh.run(vtk.vtkWindowedSincPolyDataFilter, raw, NumberOfIterations=CFG["smooth"]["iterations"], PassBand=CFG["smooth"]["passBand"], FeatureEdgeSmoothing=0, BoundarySmoothing=0, NonManifoldSmoothing=1, NormalizeCoordinates=1)
    with ThreadPoolExecutor(2) as ex:
        a = ex.submit(mesh.deviation, sm, raw)
        lite = mesh.run(vtk.vtkCleanPolyData, mesh.run(vtk.vtkQuadricDecimation, sm, TargetReduction=1 - triangles / sm.GetNumberOfCells(), VolumePreservation=1))
        e, d = mesh.deviation(sm, lite), a.result()
    log.append(f"smoothing moved the surface by {d.mean():.3f} mm on average, {np.percentile(d, 99):.2f} mm at the 99th percentile, {d.max():.2f} mm at most; volume {mesh.volume(raw):.2f} -> {mesh.volume(sm):.2f} ml")
    log.append(f"simplified {sm.GetNumberOfCells()} -> {lite.GetNumberOfCells()} triangles; error {e.mean():.3f} mm mean, {e.max():.2f} mm max")
    (vf, ff), (v, f) = mesh.arrays(sm), mesh.arrays(lite)
    return {"v": v, "f": f, "vFull": vf, "fFull": ff, "log": np.array(log), "simplifyMax": np.array(e.max())}


def pose():
    """The bones in the frozen place, the frozen neighbours (none are near), and what export.py needs. Every bone takes the frozen femur's rigid move, as
    the pelvis did: all these slices are in the same upper scan series, so arm, pelvis and leg stay as she lay."""
    hu, lab, names, k, _ = labels()
    F, _, R, t, man, _ = frozen_femur()
    A = each(hu, lab, names, k)
    src = [inspect.getsource(f) for f in (skin, mesh.volume_sign, mesh.deviation)]
    def one(b):
        n = CFG["bones"][b]["triangles"]
        return b, stage(f"mesh-{b}", skin, [CFG[x] for x in ("thresholdHu", "contactGapVoxels", "fieldSigmaMm", "smooth")] + [b, n] + src, A[b]["key"], args=(hu, lab, names.index(b) + 1, A[b]["m"], n))
    with ThreadPoolExecutor(3) as ex:
        done = dict(ex.map(one, CFG["bones"]))
    M, P = {b: d[0] for b, d in done.items()}, {}
    for b, m in M.items():
        m["v"], m["f"], n = tidy(m["v"], m["f"])
        m["log"] = np.array([*A[b]["log"], *m["log"]] + ([f"removed {n} dangling triangle(s) left by the simplification"] if n else []))
        P[b] = {"v": m["v"] @ R.T + t, "vFull": m["vFull"] @ R.T + t, "f": m["f"], "fFull": m["fFull"]}
    log = [f"all three bones: moved with the frozen femur of {man['file']} as one rigid block, so every joint stays as scanned"]
    return P, {}, log, M, {b: d[1] for b, d in done.items()}, F


def ball_fit(q, c, r):
    for _ in range(10):
        x = least_squares(lambda x: np.linalg.norm(q - x[:3], axis=1) - x[3], np.r_[c, r], loss="soft_l1", f_scale=0.3).x
        c, r = x[:3], x[3]
        near = q[np.abs(np.linalg.norm(q - c, axis=1) - r) < 1.0]
        q = near if len(near) > 500 else q
    return c, r, float(np.sqrt(np.mean((np.linalg.norm(q - c, axis=1) - r) ** 2)))


def measure(M):
    """In scan position (x = her left, y = up, z = front)."""
    far = lambda v: (lambda q: max(np.linalg.norm(q - x, axis=1).max() for x in q))(v[np.unique(ConvexHull(v).simplices)])
    h, s, c = (M[b]["vFull"] for b in ("humerus", "scapula", "clavicle"))
    top = h[h[:, 1] > h[:, 1].max() - 45]
    q = top[top[:, 0] > np.median(top[:, 0])]
    cen, r, fit = ball_fit(q, q.mean(0) - [10, 0, 0], 23)
    low = h[h[:, 1] < h[:, 1].min() + 35]
    turn = lambda v: max(np.ptp(v[:, 0] * np.cos(a) + v[:, 2] * np.sin(a)) for a in np.radians(np.arange(0, 180, 2)))
    m = {"humerus greatest length": far(h), "humeral head diameter": 2 * r, "humeral head sphere fit, rms": fit, "humerus width across the epicondyles": turn(low), "scapula greatest length": far(s), "clavicle greatest length": far(c)}
    return {k: float(x) for k, x in m.items()}, cen


def side(M, head):
    """Right side, in scan position: +x is her left, so medial is +x. +y is up, +z is front."""
    h, s, c = (M[b]["v"] for b in ("humerus", "scapula", "clavicle"))
    end = lambda v, q: v[v[:, 0] > np.quantile(v[:, 0], q)].mean(0) if q > 0.5 else v[v[:, 0] < np.quantile(v[:, 0], q)].mean(0)
    shaft = h[np.abs(h[:, 1] - (h[:, 1].max() - 80)) < 8].mean(0)
    blade = s[s[:, 1] < s[:, 1].min() + 60].mean(0)
    acromion = s[s[:, 1] > s[:, 1].max() - 6].mean(0)
    elbow = h[h[:, 1] < h[:, 1].min() + 30]
    pit = h[np.abs(h[:, 1] - (h[:, 1].min() + 60)) < 8].mean(0)
    return {"headMedialToShaft": bool(head[0] > shaft[0] + 5), "scapulaMedialToHumeralHead": bool(s[:, 0].mean() > head[0]), "scapulaBehindClavicle": bool(s[:, 2].mean() < c[:, 2].mean()),
            "clavicleMedialEndLowerAndForward": bool(end(c, 0.95)[1] < end(c, 0.05)[1] and end(c, 0.95)[2] > end(c, 0.05)[2]), "acromionOverHead": bool(acromion[1] > head[1]), "acromionMeetsLateralClavicle": bool(np.linalg.norm(s[:, None] - end(c, 0.03), axis=2).min() < 15),
            "bladeBehindAndMedialToHead": bool(blade[2] < head[2] and blade[0] > head[0]), "elbowBelowHead": bool(elbow[:, 1].mean() < head[1] - 200),
            "medialEpicondyleStandsOutMore": bool(elbow[:, 0].max() - pit[0] > 0)}


def report():
    P, _, log, M, keys, F = pose()
    G = {b: (p["v"], p["f"]) for b, p in P.items()} | F
    def bone(b):
        return b, {**qa.topology(*G[b]), "selfIntersections": qa.crossings(*G[b]), "simplifyMaxMm": round(float(M[b]["simplifyMax"]), 3)}
    def pair(ab):
        a, b = ab
        va, vb = G[a][0], G[b][0]
        near = lambda v, w: v[((v > w.min(0) - 10) & (v < w.max(0) + 10)).all(1)]
        d = np.r_[signed(near(va, vb), *G[b]), signed(near(vb, va), *G[a]), 99.0]
        return "/".join(ab), {"closestMm": round(float(d.min()), 2), "verticesInside": int((d < 0).sum()), "trianglesCrossing": qa.crossings(*G[a], *G[b])}
    names = list(P)
    pairs = [(a, b) for i, a in enumerate(names) for b in names[i + 1:]] + [(a, b) for a in names for b in F]
    with ThreadPoolExecutor(4) as ex:
        r = {"bones": dict(ex.map(bone, P)), "pairs": dict(ex.map(pair, pairs))}
    r["pairsNote"] = "also tested against the frozen femur and proximal tibia, which are far away; 99 means further apart than 10 mm. The ribs, sternum and spine are being built in the other lane, so overlap with them is still to be checked"
    size, head = measure(M)
    r["side"] = side(M, head)
    r["size"] = {k: {"mm": round(x, 1), "published": None, "sd": None, "verdict": None, "source": "no reference used"} for k, x in size.items()}
    r["sizeNeedsDisposition"] = []
    bad = [b for b, q in r["bones"].items() if any(q[k] for k in ("openEdges", "nonManifoldEdges", "misorientedEdges", "zeroAreaTriangles", "selfIntersections")) or q["pieces"] != 1 or q["euler"] != 2]
    bad += [k for k, q in r["pairs"].items() if q["verticesInside"] or q["trianglesCrossing"]] + [k for k, q in r["side"].items() if not q]
    r["fails"] = bad
    return r, P, log, M, keys


def fit_check():
    """How well the photographs lie on CT that the fit never used: the slices NLM lost, between the two blocks."""
    _, _, _, _, X = labels()
    e = outline(X["raw"])
    n = CFG["upsample"]
    q = (e / MM - [CFG["join"]["fade"][0], C["rows"][0], C["cols"][0]]) * n
    d = nd.map_coordinates(X["far"].astype(np.float32), q.T, order=1, mode="nearest")
    z = e[:, 0]
    g = (z >= X["gap"].min()) & (z <= X["gap"].max())
    print(f"photographs against CT in the lost slices ({X['gap'].min():.0f} to {X['gap'].max():.0f}, not used in the fit), {g.sum()} edge points: mean {np.abs(d[g]).mean():.2f} mm, 95th {np.percentile(np.abs(d[g]), 95):.2f}, signed {d[g].mean():.2f}")
    for a, _ in Q["blocks"]:
        print(f"photographs from {a}, fit to CT edge (mean, median, 95th, signed mm):", X["fit"][f"err{a}"].round(2))


if __name__ == "__main__":
    r, _, log, M, _ = report()
    print(*log, sep="\n")
    for b in M:
        print(b, *M[b]["log"], sep="\n   ")
    for k in ("bones", "pairs", "size"):
        print(k, *(f"  {b}: {q}" for b, q in r[k].items()), sep="\n")
    fit_check()
    print(r["side"], "\nFAILS", r["fails"])
    sys.exit(1 if r["fails"] else 0)
