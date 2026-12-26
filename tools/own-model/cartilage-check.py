"""How much of each rib cartilage's edge can be seen: the two-thirds rule (README, rib cartilage). Changes no mesh.
CT: the density falls off outside, or rises into bone. Photographs: amber cartilage inside, something else outside. Points in the photograph gap count as not seen.
Both have a control: the same points moved 12 mm off the cartilage. cartilage-check.py prints the table; cartilage.py puts it in the report."""
import inspect, json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk
from scipy.spatial.transform import Rotation
import cartilage
from common import CACHE, CFG, sha_file, stage
from light import distance
from pose import normals
from segment import C, S, SP

H, Q = CFG["source"]["photos"], CFG["photo"]
PX = H["pixelMm"]
MID = np.array([616, 1050]) - [Q["rows"][0], Q["cols"][0]]  # the photograph's middle, as an index into the block below. Only a starting point


def photos():
    """Photographs of the front of the chest, front up: (slice, row, col, colour), lightly smoothed."""
    def read(i):
        b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/photo/avf{i}a.raw.Z"], capture_output=True, check=True).stdout
        v = np.moveaxis(np.frombuffer(b, np.uint8).reshape(3, 1216, 2048)[:, ::-1][:, slice(*Q["rows"]), slice(*Q["cols"])], 0, -1)
        return nd.gaussian_filter(v, (1, 1, 0))
    with ThreadPoolExecutor(7) as ex:
        return {"v": np.stack(list(ex.map(read, range(H["slices"][0], H["slices"][1] + 1))))}


def scan_mm(w):
    """Slice, row, col of the scan -> mm on the table: slice, back, left."""
    return np.stack([w[..., 0], S["originPosteriorMm"] + (w[..., 1] + 0.5) * S["pixelMm"], S["originLeftMm"] + (w[..., 2] + 0.5) * S["pixelMm"]], -1)


def rigid(v, hu, lab):
    """First fit: one rigid move from scan to photographs, by mutual information in the chest wall."""
    def image(a, step, first):
        x = sitk.GetImageFromArray(a.astype(np.float32))
        x.SetSpacing(step[::-1]), x.SetOrigin(first[::-1])
        return x
    p = image(nd.gaussian_filter(v[:, ::3, ::3].astype(np.float32).mean(-1), (0, 0.5, 0.5)), (1.0, 3 * PX, 3 * PX), (float(H["slices"][0]), -MID[0] * PX, -MID[1] * PX))
    c = image(nd.gaussian_filter(np.clip(hu, -150, 350), 1)[::2, ::2, ::2], (1.0, S["pixelMm"], S["pixelMm"]), tuple(float(x) for x in scan_mm(cartilage.GRID)))
    m = sitk.GetImageFromArray((nd.distance_transform_edt(lab[::2, ::2, ::2] == 0, SP * 2) < 16).astype(np.uint8))
    m.CopyInformation(c)
    r = sitk.ImageRegistrationMethod()
    r.SetMetricAsMattesMutualInformation(50), r.SetMetricFixedMask(m), r.SetInterpolator(sitk.sitkLinear)
    r.SetMetricSamplingStrategy(r.RANDOM), r.SetMetricSamplingPercentage(0.25, 1)
    t = sitk.Euler3DTransform()
    t.SetCenter(Q["center"]), t.SetTranslation(Q["start"])
    r.SetInitialTransform(t, True), r.SetOptimizerAsRegularStepGradientDescent(1.0, 0.005, 150), r.SetOptimizerScalesFromPhysicalShift()
    r.SetShrinkFactorsPerLevel([4, 2, 1]), r.SetSmoothingSigmasPerLevel([3, 1.5, 0.7]), r.SmoothingSigmasAreSpecifiedInPhysicalUnitsOn()
    r.Execute(c, p)
    # as a turn and a shift in (slice, back, left)
    R = np.array(t.GetMatrix()).reshape(3, 3)[::-1, ::-1]
    a, b = np.array(t.GetCenter())[::-1], np.array(t.GetTranslation())[::-1]
    return {"R": R, "t": a + b - R @ a, "metric": np.array(r.GetMetricValue())}


def points(m, n=600):
    """Points spread evenly over the finished surface, with the way out."""
    v, f = m["v"], m["f"]
    area = np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1)
    g = np.random.default_rng(0)
    i, (a, b) = g.choice(len(f), n, p=area / area.sum()), np.sort(g.random((2, n)), 0)
    w = np.stack([a, b - a, 1 - b], 1)
    N = normals(v, f)[f[i]]
    d = np.einsum("ij,ijk->ik", w, N)
    return np.einsum("ij,ijk->ik", w, v[f[i]]), d / np.linalg.norm(d, axis=1)[:, None]


STEPS = np.arange(-4, 3.01, 0.15)


def amber(v):
    """Cartilage-coloured, per photograph. Fat is paler, muscle and liver are redder, bone marrow pinker. Fringes thinner than about 1.3 mm, as where fat meets muscle, are dropped."""
    def one(q):
        q = q.astype(np.float32)
        m = (q[..., 0] > 45) & (q[..., 1] - q[..., 2] > Q["amber"][0] * q[..., 0]) & (q[..., 1] < Q["amber"][1] * q[..., 0])
        return nd.binary_opening(m, iterations=2)
    with ThreadPoolExecutor(7) as ex:
        m = np.stack(list(ex.map(one, v)))
    m[Q["gap"][0] - H["slices"][0]:Q["gap"][1] + 1 - H["slices"][0]] = False
    return m


def rim(A, p, n):
    """Where the piece's own amber ends along each line, mm from the surface: from inside outward, over calcified spots up to 1 mm wide. nan if there is none or it never ends."""
    x = p[:, None] + n[:, None] * STEPS[None, :, None]
    i = np.round(np.stack([x[..., 0] - H["slices"][0], x[..., 1] / PX + MID[0], x[..., 2] / PX + MID[1]])).astype(int)
    i = [np.clip(i[k], 0, A.shape[k] - 1) for k in range(3)]  # the nearest photograph, so nothing is blended across the gap
    a, z = A[tuple(i)], i[0] + H["slices"][0]
    end = np.full(len(p), np.nan)
    for k, s in enumerate(STEPS):
        go = a[:, k] & np.where(np.isnan(end), s <= 0.5, s - np.nan_to_num(end) <= 1.0)
        end[go] = s
    return np.where(end < 2.7, end, np.nan), ((z >= Q["gap"][0]) & (z <= Q["gap"][1])).any(1)


def score(v, hu, R, t, M):
    """Per piece: a small extra rigid move onto the photographs (one per ice block), then the share of points whose edge shows."""
    F, _ = cartilage.bones()
    out, A = {}, amber(v)
    turn = lambda d: np.stack([-d[:, 1] / 1, -d[:, 2], d[:, 0]], 1)  # body axes -> slice, back, left
    def ct(p, n):
        w = cartilage.to_scan(p[:, None] + n[:, None] * np.arange(-3, 3.01, 0.25)[None, :, None])
        h = nd.map_coordinates(hu, np.moveaxis((w - cartilage.GRID) * CFG["upsample"], -1, 0), order=1, mode="nearest")
        inn, outer = h[:, 2:9].mean(1), h[:, 16:23].mean(1)
        return (inn > 60) & ((inn - outer > 40) | (outer - inn > 80))
    for name, m in M.items():
        p, n = points(m)
        x, d = scan_mm(cartilage.to_scan(p)) @ R.T + t, turn(n) @ R.T
        split = x[:, 0] < np.mean(Q["gap"])
        moved, fit = x.copy(), []
        dn = d.copy()
        for side in (split, ~split):
            if side.sum() < 40:
                continue
            y, k, mid = x[side], d[side], x[side].mean(0)
            for _ in range(25):
                r, _ = rim(A, y, k)
                ok = np.isfinite(r)
                if ok.sum() < 30:
                    break
                e = r[ok] - Q["rimMm"]
                J = np.c_[np.cross(y[ok] - mid, k[ok]), k[ok]]
                w = 1 / (1 + (e / 1.0) ** 2)
                s = np.linalg.solve((J * w[:, None]).T @ J + np.diag([300.0] * 3 + [20.0] * 3), (J * w[:, None]).T @ e)
                T = Rotation.from_rotvec(np.clip(s[:3], -0.03, 0.03)).as_matrix()
                y, k = (y - mid) @ T.T + mid + np.clip(s[3:], -1, 1), k @ T.T
                mid = mid + np.clip(s[3:], -1, 1)
            moved[side], dn[side] = y, k
            fit.append(round(float(np.linalg.norm(y.mean(0) - x[side].mean(0))), 1))
        r, lost = rim(A, moved, dn)
        seen = np.isfinite(r) & (np.abs(r - Q["rimMm"]) < 2)
        g = np.random.default_rng(1)
        away = g.normal(size=(len(p), 3))
        away *= 12 / np.linalg.norm(away, axis=1)[:, None]
        rc, _ = rim(A, moved + away, dn)
        near = np.min([distance(p, {"v": q, "f": f}) for q, f in F.values()], 0) < 1.5
        other = np.min([distance(p, k) for o, k in M.items() if o != name], 0) < 1.5
        sc = ct(p, n)
        pct = lambda a: round(100 * float(a.mean())) if len(a) else None
        out[name] = {"points": len(p), "ctSeenPct": pct(sc), "photoSeenPct": pct(seen), "eitherSeenPct": pct(sc | seen), "inPhotoGapPct": pct(lost), "ctControlPct": pct(ct(p + away[:, [2, 0, 1]], n)), "photoControlPct": pct(np.isfinite(rc) & (np.abs(rc - Q["rimMm"]) < 2)),
                     "ctSeenAtBonePct": pct(sc[near]), "ctSeenAtNextCartilagePct": pct(sc[other]), "extraMoveMm": fit, "photoMisfitMedianMm": round(float(np.nanmedian(np.abs(r - Q["rimMm"]))), 2)}
        out[name]["call"] = "traced" if min(out[name]["ctSeenPct"], out[name]["photoSeenPct"]) >= 200 / 3 else "drawn"
    return {"json": np.array(json.dumps(out))}


def scores(M, keys):
    pin = sha_file(f"{CACHE}/raw/{H['pin']}")
    a, k = stage("rib-cartilage-photos", photos, [Q["rows"], Q["cols"], H["slices"]], pin)
    hu, _, lab, kl = cartilage.labels()
    # the first fit needs only the rough place of the cartilage, so it is kept when a label changes
    b, k = stage("rib-cartilage-rigid", rigid, [Q["center"], Q["start"], C], k, args=(a["v"], hu, lab))
    src = [inspect.getsource(x) for x in (points, amber, rim, scan_mm)]
    c, _ = stage("rib-cartilage-scores", score, [Q, src, STEPS.tolist()], k, *keys.values(), args=(a["v"], hu, b["R"], b["t"], M))
    return json.loads(str(c["json"]))


if __name__ == "__main__":
    for n, q in scores(*cartilage.pieces()).items():
        print(n, q)
