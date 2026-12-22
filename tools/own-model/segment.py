"""CT crop, threshold sweep, and separation of the bones. Run after ingest.py."""
import inspect, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk
from scipy.spatial import cKDTree
from common import CACHE, CFG, sha_file, stage

S, C = CFG["source"], CFG["crop"]


def crop():
    """Upsampled HU (slice, row, col) of the cropped limb."""
    def read(i):
        b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/ct/c_vf{i}.fre.Z"], capture_output=True, check=True).stdout
        a = np.frombuffer(b[S["headerBytes"]:], ">i2").reshape(512, 512)
        return a[C["rows"][0]:C["rows"][1], C["cols"][0]:C["cols"][1]].astype(np.float32) + S["huOffset"]
    v = np.stack([read(i) for i in range(C["slices"][0], C["slices"][1])])
    n = CFG["upsample"]
    # Cubic spline on a grid that keeps every original sample in place.
    out = v
    for ax in range(3):
        c = np.arange((v.shape[ax] - 1) * n + 1) / n
        co = nd.spline_filter1d(out, 3, axis=ax, output=np.float32, mode="mirror")
        i = np.floor(c).astype(int)
        t = (c - i).astype(np.float32)
        w = [(1 - t) ** 3 / 6, (3 * t**3 - 6 * t**2 + 4) / 6, (-3 * t**3 + 3 * t**2 + 3 * t + 1) / 6, t**3 / 6]
        N = v.shape[ax]
        ref = lambda j: np.where(j < 0, -j, np.where(j >= N, 2 * (N - 1) - j, j))
        shape = [1] * 3
        shape[ax] = -1
        out = sum(np.take(co, ref(i + k - 1), axis=ax) * w[k].reshape(shape) for k in range(4)).astype(np.float32)
    return {"hu": out}


SP = np.array([S["sliceMm"], S["pixelMm"], S["pixelMm"]]) / CFG["upsample"]  # mm per voxel, (slice, row, col)


def to_index(seed):
    return tuple(int(round((s - o) * CFG["upsample"])) for s, o in zip(seed, (C["slices"][0], C["rows"][0], C["cols"][0])))


def ball(shape, c, r):
    g = np.ogrid[tuple(slice(0, n) for n in shape)]
    return sum(((g[i] - c[i]) * SP[i]) ** 2 for i in range(3)) <= r * r


def dist_in(mask):
    """Distance in mm from each inside voxel to the nearest outside voxel (negative outside)."""
    im = sitk.GetImageFromArray(mask.astype(np.uint8))
    im.SetSpacing([float(x) for x in SP[::-1]])
    return sitk.GetArrayFromImage(sitk.SignedMaurerDistanceMap(im, insideIsPositive=True, squaredDistance=False, useImageSpacing=True))


def valley(hu):
    """Largest Hessian eigenvalue: high in the thin dark sheet between two bones, low inside bone."""
    sg = CFG["separation"]["valleySigmaMm"]
    f = np.clip(hu, 0, 700)
    orders = [(2, 0, 0), (0, 2, 0), (0, 0, 2), (1, 1, 0), (1, 0, 1), (0, 1, 1)]
    with ThreadPoolExecutor(6) as ex:
        a, b, c, d, e, g = ex.map(lambda o: nd.gaussian_filter(f, sg / SP, order=o) * sg**2 / np.prod(SP ** np.array(o)), orders)
    q = (a + b + c) / 3
    p = np.sqrt(((a - q) ** 2 + (b - q) ** 2 + (c - q) ** 2 + 2 * (d**2 + e**2 + g**2)) / 6) + 1e-6
    a, b, c, d, e, g = [(x) / p for x in (a - q, b - q, c - q, d, e, g)]
    det = np.clip((a * (b * c - g * g) - d * (d * c - g * e) + e * (d * g - b * e)) / 2, -1, 1)
    return (q + 2 * p * np.cos(np.arccos(det) / 3)).astype(np.float32)


def cut_shell(hu, cut):
    """Hand-placed cut for bones that touch: a sphere through joint-line points, snapped to the darkest voxel near each point."""
    pts = np.array([[(s - o) * CFG["upsample"] for s, o in zip(p, (C["slices"][0], C["rows"][0], C["cols"][0]))] for p in cut["points"]]) * SP
    def fit(p):
        x = np.linalg.lstsq(np.c_[2 * p, np.ones(len(p))], (p**2).sum(1), rcond=None)[0]
        return x[:3], np.sqrt(x[3] + (x[:3] ** 2).sum())
    c, r = fit(pts)
    step = np.arange(-cut["snapMm"], cut["snapMm"] + 0.01, 0.1)
    ray = c + (pts - c)[:, None] / np.linalg.norm(pts - c, axis=1)[:, None, None] * (np.linalg.norm(pts - c, axis=1)[:, None, None] + step[None, :, None])
    val = nd.map_coordinates(hu, (ray / SP).reshape(-1, 3).T, order=1).reshape(len(pts), -1)
    snapped = ray[np.arange(len(pts)), val.argmin(1)]
    c, r = fit(snapped)
    res = np.linalg.norm(snapped - c, axis=1) - r
    print(f"  cut {'/'.join(cut['between'])}: sphere radius {r:.1f} mm, fit error rms {np.sqrt((res**2).mean()):.2f} mm")
    g = [np.arange(n) * s for n, s in zip(hu.shape, SP)]
    d2 = sum(np.square(a - k).reshape([-1 if i == j else 1 for j in range(3)]) for i, (a, k) in enumerate(zip(g, c)))
    shell = np.argwhere(np.abs(np.sqrt(d2) - r) < cut["shellMm"] / 2)
    shell = shell[cKDTree(snapped).query(shell * SP)[0] < cut["reachMm"]]
    out = np.zeros(hu.shape, bool)
    out[tuple(shell.T)] = True
    return out


def cut_patch(hu, cut):
    """Hand-placed cut for a saddle-shaped joint: a quadratic height surface over the points' own plane, snapped like cut_shell."""
    pts = np.array([[(s - o) * CFG["upsample"] for s, o in zip(p, (C["slices"][0], C["rows"][0], C["cols"][0]))] for p in cut["points"]]) * SP
    mid = pts.mean(0)
    ax = np.linalg.svd(pts - mid)[2]
    terms = lambda q: np.c_[np.ones(len(q)), q[:, 0], q[:, 1], q[:, 0] ** 2, q[:, 0] * q[:, 1], q[:, 1] ** 2]
    fit = lambda q: np.linalg.lstsq(terms(q), q[:, 2], rcond=None)[0]
    step = np.arange(-cut["snapMm"], cut["snapMm"] + 0.01, 0.1)
    ray = pts[:, None] + step[None, :, None] * ax[2]
    val = nd.map_coordinates(hu, (ray / SP).reshape(-1, 3).T, order=1).reshape(len(pts), -1)
    snapped = ray[np.arange(len(pts)), val.argmin(1)]
    q = (snapped - mid) @ ax.T
    k = fit(q)
    res = q[:, 2] - terms(q) @ k
    print(f"  cut {'/'.join(cut['between'])}: curved patch, fit error rms {np.sqrt((res**2).mean()):.2f} mm")
    lo = np.maximum(((snapped.min(0) - cut["reachMm"]) / SP).astype(int), 0)
    hi = np.minimum(((snapped.max(0) + cut["reachMm"]) / SP).astype(int) + 1, hu.shape)
    vox = np.argwhere(np.ones(hi - lo, bool)) + lo
    w = (vox * SP - mid) @ ax.T
    slope = np.sqrt(1 + (k[1] + 2 * k[3] * w[:, 0] + k[4] * w[:, 1]) ** 2 + (k[2] + k[4] * w[:, 0] + 2 * k[5] * w[:, 1]) ** 2)
    vox = vox[np.abs(w[:, 2] - terms(w) @ k) / slope < cut["shellMm"] / 2]
    vox = vox[cKDTree(snapped).query(vox * SP)[0] < cut["reachMm"]]
    out = np.zeros(hu.shape, bool)
    out[tuple(vox.T)] = True
    return out


def separate(hu):
    """1. Bone minus the joint sheets, eroded, leaves one core per bone. 2. Watershed grows each core back to its joint line."""
    P = CFG["separation"]
    L = valley(hu)
    for x in CFG["cuts"]:
        L[{"sphere": cut_shell, "patch": cut_patch}[x["kind"]](hu, x)] = 1000
    m = (hu > P["coreHu"]) & (L < P["valleyMax"])
    h, _ = nd.label(~m)
    m |= (np.bincount(h.ravel()) < 500 / SP.prod())[h]  # pores in cancellous bone, never a joint
    core, _ = nd.label(dist_in(m) > P["erodeMm"])
    size = np.bincount(core.ravel())
    size[0] = 0
    marks, used = np.zeros(hu.shape, np.uint8), {}
    names = list(CFG["seeds"])
    for i, n in enumerate(names, 1):
        for s in CFG["seeds"][n]:
            near = np.unique(core[ball(hu.shape, to_index(s), CFG["seedSearchMm"])])
            c = near[np.argmax(size[near])]
            if c and used.setdefault(c, n) != n:
                raise SystemExit(f"{n}: the core at seed {s} already belongs to {used[c]}")
            marks[(core == c) & (c > 0) | ball(hu.shape, to_index(s), CFG["seedBallMm"]) & (hu > P["coreHu"])] = i
    level = np.clip(L, 0, 1000) + np.clip(300 - hu, 0, 300)
    lab = sitk.GetArrayFromImage(sitk.MorphologicalWatershedFromMarkers(
        sitk.GetImageFromArray(level.astype(np.uint16)), sitk.GetImageFromArray(marks), markWatershedLine=False, fullyConnected=False))
    lab[hu < P["domainHu"]] = 0
    return {"lab": lab.astype(np.uint8), "names": np.array(names), "coreMl": np.array([(marks == i).sum() * SP.prod() / 1000 for i in range(1, len(names) + 1)])}


def sweep(hu):
    rows = []
    for t in CFG["sweepHu"]:
        lab, n = nd.label(hu > t)
        ids = {b: int(lab[to_index(s[0])]) for b, s in CFG["seeds"].items()}
        size = np.bincount(lab.ravel()) * SP.prod() / 1000
        rows.append((t, n, ids, {b: round(float(size[i]), 1) if i else 0 for b, i in ids.items()}))
    return rows


def load():
    pin = sha_file(f"{CACHE}/raw/{S.get('pin', 'ct-sha256.json')}")
    a, k = stage("crop", crop, [C, CFG["upsample"], S], pin)
    return a["hu"], k


def labels():
    hu, k = load()
    b, kb = stage("separate", separate, [CFG[x] for x in ("separation", "seeds", "seedSearchMm", "seedBallMm", "cuts")] + [inspect.getsource(valley), inspect.getsource(dist_in), inspect.getsource(cut_shell), inspect.getsource(cut_patch)], k, args=(hu,))
    return hu, b["lab"], list(b["names"]), kb


if __name__ == "__main__":
    hu, lab, names, _ = labels()
    print("HU  pieces  piece id and volume (ml) at each seed")
    for r in sweep(hu):
        print(*r)
    for i, n in enumerate(names, 1):
        print(n, round(((lab == i) & (hu > CFG["thresholdHu"])).sum() * SP.prod() / 1000, 1), "ml")
