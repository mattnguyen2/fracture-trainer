"""Skull of the female donor, stage 0: are photographs missing or shifted, how the photographs lie on the CT, and which side is which.
Builds no mesh. Never opens another model."""
import importlib, inspect, struct, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk
from scipy.spatial.transform import Rotation
from common import CACHE, CFG, sha_file, stage

S, H = CFG["source"], CFG["source"]["photos"]
W = importlib.import_module("wrist-check")  # its align(): shift and turn that lay one photograph on the next
G = np.arange(-125, 125, 0.5) + 0.25  # scan-table mm, one grid for all CT slices whatever their pixel size
K = 2  # photographs are used at half size, 0.66 mm


def ct():
    """HU on G, slice by slice from each slice's own header. Rows run front to back, columns from the donor's right to left."""
    def read(i):
        b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/ct/c_vf{i}.fre.Z"], capture_output=True, check=True).stdout
        fov, px = (struct.unpack(">f", b[o:o + 4])[0] for o in (2428, 2444))
        v = np.frombuffer(b[S["headerBytes"]:], ">i2").reshape(512, 512).astype(np.float32) + S["huOffset"]
        at = (G + fov / 2) / px - 0.5
        return nd.map_coordinates(v, np.meshgrid(at, at, indexing="ij"), order=1, cval=-1024, output=np.float32)
    with ThreadPoolExecutor(8) as ex:
        return {"hu": np.stack(list(ex.map(read, range(S["slices"][0], S["slices"][1] + 1)))).astype(np.int16)}


def names():
    return [f"{i}{a}" for i in range(H["slices"][0], H["slices"][1] + 1) for a in H["letters"]]


def photographs():
    """All colours at half size. Rows are flipped so the front is up, as in the CT."""
    def read(n):
        b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/photo/avf{n}.raw.Z"], capture_output=True, check=True).stdout
        v = np.frombuffer(b, np.uint8).reshape(3, 1216, 2048)[:, 200:1000, 600:1500].astype(np.float32)
        return v.reshape(3, 800 // K, K, 900 // K, K).mean((2, 4)).astype(np.uint8)[:, ::-1]
    with ThreadPoolExecutor(8) as ex:
        return {"v": np.moveaxis(np.stack(list(ex.map(read, names()))), 1, -1)}


def steps(v):
    """Each photograph's move onto the one 1 to 4 further down, and how unlike they are after it."""
    g = [nd.gaussian_filter(x.astype(np.float32), 0.8)[::2, ::2] for x in v[..., 1]]
    jobs = [(k, d) for d in (1, 2, 3, 4) for k in range(len(g) - d)]
    with ThreadPoolExecutor(8) as ex:
        R = list(ex.map(lambda j: W.align(g[j[0]], g[j[0] + j[1]]), jobs))
    return {str(d): np.array([[*p, 1 - c] for (p, c), j in zip(R, jobs) if j[1] == d]) for d in (1, 2, 3, 4)}


def report_steps(R):
    n = names()
    def size(i, loss, at=None):  # how many ordinary steps does this one look like?
        ref = [np.median(np.r_[R[d][max(0, i - 9):max(0, i - int(d) + 1), 3], R[d][i + 2:i + 11, 3]]) for d in "1234"]
        return np.interp(loss, np.r_[0, np.maximum.accumulate(ref)], [0, 1, 2, 3, 4])
    mm = R["1"][:, :2] * 2 * K * H["pixelMm"]
    jit, turn = mm - nd.median_filter(mm, (11, 1)), np.degrees(R["1"][:, 2] - nd.median_filter(R["1"][:, 2], 11))
    one = np.array([size(i, R["1"][i, 3]) for i in range(len(n) - 1)])
    two = np.array([size(i, R["2"][i, 3]) for i in range(len(n) - 2)])
    ok = slice(30, None)  # above 1011 there is little or no head in the picture
    print(f"{len(n)} photographs. Usual jitter {np.median(np.abs(jit[ok]), 0).round(3)} mm. Ordinary step, 5th to 95th: {np.percentile(one[ok], [5, 95]).round(2)}; "
          f"with one photograph taken out on purpose: {np.percentile(two[ok], [5, 50, 95]).round(2)}")
    for a in range(3):
        print(f"  step {'abc'[a]} to {'bca'[a]}: median {np.median(one[30 + a::3]):.2f}")
    for i in range(30, len(n) - 1):
        if np.hypot(*jit[i]) > 0.4 or one[i] > 1.8 or abs(turn[i]) > 0.4:
            print(f"  {n[i]} to {n[i + 1]}: moved {jit[i].round(2)} mm, turned {turn[i]:+.2f} deg, looks like {one[i]:.2f} steps")


def load():
    c, kc = stage("skull-ct", ct, [G.tolist(), S["huOffset"]], sha_file(f"{CACHE}/raw/{S['pin']}"))
    p, kp = stage("skull-photo", photographs, [K, names()], sha_file(f"{CACHE}/raw/{H['pin']}"))
    return c["hu"], kc, p["v"], kp


def regions(hu):
    """Where the fit may look, on the CT: the cranium with all it holds, and the mandible. Scalp, neck and skin move on their own and are left out."""
    pc, _ = nd.label(hu > 600)
    n = np.bincount(pc.ravel())
    n[0] = 0
    jaw = pc[CFG["fit"]["jawAt"][0] - S["slices"][0]][tuple(np.searchsorted(G, q) for q in CFG["fit"]["jawAt"][1:])]
    if not jaw or jaw == n.argmax():
        sys.exit("the mandible is not a piece of its own at 600 HU")
    lower = nd.binary_dilation(pc == jaw, iterations=4)
    z = np.arange(len(hu)) + S["slices"][0]
    F, m = CFG["fit"], pc == n.argmax()
    m[z > F["craniumTo"]["front"]] = False
    m[z > F["craniumTo"]["back"], np.searchsorted(G, F["craniumTo"]["frontOfMm"]):] = False
    disk = np.hypot(*np.mgrid[-20:21, -20:21]) <= 20
    def full(x):  # one closed outline per slice
        x = np.pad(x[::2, ::2], 12)
        d = nd.distance_transform_edt(~x) <= 10
        return np.repeat(np.repeat(nd.binary_fill_holes(nd.distance_transform_edt(np.pad(d, 1, constant_values=False))[1:-1, 1:-1] > 10)[12:-12, 12:-12], 2, 0), 2, 1)
    with ThreadPoolExecutor(8) as ex:
        upper = np.stack(list(ex.map(full, m))) | nd.binary_dilation(m, iterations=2)
    return {"cranium": (upper & ~lower).astype(np.uint8), "mandible": lower.astype(np.uint8)}


def image(a, spacing, origin):
    im = sitk.GetImageFromArray(a)
    im.SetSpacing(spacing[::-1])
    im.SetOrigin(origin[::-1])
    return im


def ct_image(a):
    return image(a, [1.0, 0.5, 0.5], [float(S["slices"][0]), float(G[0]), float(G[0])])


def photo_image(a, step):
    """Photograph numbers become mm down the body: letters a, b, c are a third of a mm apart. In-plane zero is the middle of the working box."""
    p = K * H["pixelMm"]
    return image(a, [step, p, p], [float(H["slices"][0]), -a.shape[1] / 2 * p, -a.shape[2] / 2 * p])


def rigid(fixed, moving, mask, start, middle, scale=False, fine=True):
    """The turn and shift from CT to photographs that make their brightness agree best (mutual information: bone need not be bright in both)."""
    T = sitk.Similarity3DTransform() if scale else sitk.Euler3DTransform()
    T.SetCenter(middle)
    if scale:
        q = sitk.Euler3DTransform(middle, *start[:3], start[3:])
        T.SetMatrix(q.GetMatrix())
        T.SetTranslation(q.GetTranslation())
    else:
        T.SetParameters([float(x) for x in start])
    R = sitk.ImageRegistrationMethod()
    R.SetMetricAsMattesMutualInformation(48)
    R.SetMetricFixedMask(mask)
    R.SetMetricSamplingStrategy(R.RANDOM)
    R.SetMetricSamplingPercentagePerLevel([0.08, 0.04] if fine else [0.03], 7)
    R.SetInterpolator(sitk.sitkLinear)
    R.SetShrinkFactorsPerLevel([2, 1] if fine else [4])
    R.SetSmoothingSigmasPerLevel([1, 0.5] if fine else [2])
    R.SmoothingSigmasAreSpecifiedInPhysicalUnitsOn()
    R.SetOptimizerAsRegularStepGradientDescent(1.0, 0.005, 150)
    R.SetOptimizerScalesFromPhysicalShift()
    R.SetInitialTransform(T, True)
    R.Execute(fixed, moving)
    return T, -R.GetMetricValue()


def fit(hu, v, step):
    """Cranium first, from nine starts, for both hands of the photographs. Then the mandible on its own, starting from the cranium's move.
    The same fits on parts of the data, and one with the size left free, show how far the answer can be trusted."""
    F, M = CFG["fit"], regions(hu)
    fixed, first = ct_image(np.clip(hu, -400, 1500).astype(np.float32)), S["slices"][0]
    green = v[..., 1].astype(np.float32)
    middle = lambda m: (np.argwhere(m).mean(0) * [1, 0.5, 0.5] + [first, G[0], G[0]])[::-1].tolist()
    c = M["cranium"]
    mid, out = middle(c), {"mid": np.array(middle(c)), "midJaw": np.array(middle(M["mandible"]))}
    pic = {h: photo_image(a, step) for h, a in (("stored", green), ("mirrored", green[:, :, ::-1].copy()))}
    tries = [[np.radians(p), 0, 0, *F["startXY"], dz] for p in (-8, 0, 8) for dz in (5, 10, 15)]
    def whole(h):
        flip = -1 if h == "mirrored" else 1
        rough = [rigid(fixed, pic[h], ct_image(c), [*t[:3], flip * t[3], *t[4:]], mid, fine=False) for t in tries]
        T, mi = rigid(fixed, pic[h], ct_image(c), max(rough, key=lambda r: r[1])[0].GetParameters(), mid)
        return np.r_[T.GetParameters(), mi]
    with ThreadPoolExecutor(2) as ex:
        out["stored"], out["mirrored"] = ex.map(whole, ("stored", "mirrored"))
    z, x = np.arange(len(hu))[:, None, None] + first, G[None, None, :]
    parts = {"top": c * (z < mid[2]), "base": c * (z >= mid[2]), "right": c * (x < mid[0]), "left": c * (x >= mid[0]), "jaw": M["mandible"]}
    def part(n):
        T, mi = rigid(fixed, pic["stored"], ct_image(parts.get(n, c).astype(np.uint8)), out["stored"][:6], mid, scale=n == "scale")
        return np.r_[T.GetParameters(), mi]
    with ThreadPoolExecutor(3) as ex:
        for n, r in zip([*parts, "scale"], ex.map(part, [*parts, "scale"])):
            out[n] = r
    for n, m in parts.items():
        at, nn = edge_points(hu, m)
        out[n] = refine(out["stored" if n != "jaw" else "jaw"], at, nn, v, step, mid)
    at, nn = edge_points(hu, c)
    out["cranium"] = refine(out["stored"], at, nn, v, step, mid)
    return out


def moved(p, points, mid):
    """CT points (left, back, down) to photograph points."""
    T = sitk.Euler3DTransform()
    T.SetCenter([float(q) for q in mid])
    T.SetParameters([float(q) for q in p[:6]])
    R = np.array(T.GetMatrix()).reshape(3, 3)
    return (points - mid) @ R.T + mid + T.GetTranslation()


def edge_points(hu, mask):
    """Points on the CT's bone edge and the way out of the bone there, both slice, row, col in mm."""
    h = nd.gaussian_filter(hu.astype(np.float32), [0.4, 0.8, 0.8])
    e = (h > CFG["thresholdHu"]) & ~nd.binary_erosion(h > CFG["thresholdHu"]) & (mask > 0)
    i = np.argwhere(e)
    i = i[np.random.default_rng(0).permutation(len(i))[:40000]]
    n = -np.stack([nd.map_coordinates(q, i.T, order=0) for q in np.gradient(h, 1.0, 0.5, 0.5)], 1)
    n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9
    return i * [1, 0.5, 0.5] + [S["slices"][0], G[0], G[0]], n


def across(at, n, v, step, p, mid):
    """How far off is the strongest brightness step in the photographs, looking straight across each CT edge? Positive: the photographed edge lies
    outside the CT's. Returns the distances and where a step was found."""
    t = np.arange(-5, 5.01, 0.25)
    q = moved(p, (at[:, None] + n[:, None] * t[None, :, None]).reshape(-1, 3)[:, ::-1], mid)[:, ::-1]
    px = K * H["pixelMm"]
    g = nd.map_coordinates(v[..., 1].astype(np.float32), ((q - [S["slices"][0], -v.shape[1] / 2 * px, -v.shape[2] / 2 * px]) / [step, px, px]).T, order=1, mode="nearest").reshape(-1, len(t))
    d = -nd.gaussian_filter1d(g, 1.5, axis=1, order=1)  # bone is the brighter side
    k = d[:, 4:-4].argmax(1) + 4
    return t[k], d[np.arange(len(d)), k] > 4


def refine(p, at, n, v, step, mid):
    """Lays the CT's bone edges on the photographed ones, a few small moves at a time. Far misses count little. The usual offset between the two
    edges is free, because CT blurs hard bone outward."""
    T = sitk.Euler3DTransform()
    T.SetCenter([float(q) for q in mid])
    T.SetParameters([float(q) for q in p[:6]])
    for _ in range(12):
        R = np.array(T.GetMatrix()).reshape(3, 3)
        d, ok = across(at, n, v, step, T.GetParameters(), mid)
        w = n[ok][:, ::-1] @ R.T
        arm = moved(T.GetParameters(), at[ok][:, ::-1], mid) - mid - T.GetTranslation()
        A, e = np.c_[np.cross(arm, w), w, np.ones(len(w))], d[ok]
        x = np.r_[np.zeros(6), np.median(e)]
        for _ in range(10):
            k = 1 / (1 + ((e - A @ x) / 0.7) ** 2)
            x = np.linalg.solve((A * k[:, None]).T @ A, (A * k[:, None]).T @ e)
        T.SetMatrix((Rotation.from_rotvec(x[:3]).as_matrix() @ R).ravel().tolist(), 1e-6)
        T.SetTranslation((np.array(T.GetTranslation()) + x[3:6]).tolist())
        if np.abs(x[3:6]).max() < 0.005 and np.abs(x[:3]).max() < 5e-5:
            break
    return np.r_[T.GetParameters(), len(d[ok])]


def gel_check(hu, v, step, p, mid, mask):
    """The sinuses are filled with bright blue in the photographs and with air on the CT. Neither fit looks at colour, so this is a separate test:
    distance from the edge of the blue to the edge of the air, for blue pieces that hold air."""
    r, g, b = (v[..., k].astype(np.int16) for k in range(3))
    blue = nd.binary_opening((b > 110) & (b - r > 60))
    air = nd.binary_opening((hu < -450) & (mask > 0))
    px = K * H["pixelMm"]
    i = np.argwhere(air & ~nd.binary_erosion(air))
    q = moved(p, (i * [1, 0.5, 0.5] + [S["slices"][0], G[0], G[0]])[:, ::-1], mid)[:, ::-1]
    q = (q - [S["slices"][0], -v.shape[1] / 2 * px, -v.shape[2] / 2 * px]) / [step, px, px]
    far = nd.distance_transform_edt(~blue, sampling=[step, px, px]) - nd.distance_transform_edt(blue, sampling=[step, px, px])
    return nd.map_coordinates(far.astype(np.float32), q.T, order=1, cval=99)


def say(name, d):
    print(f"  {name}: {len(d)} points, median {np.median(d):+.2f} mm, middle half {np.percentile(d, 25):+.2f} to {np.percentile(d, 75):+.2f}, size of miss median {np.median(np.abs(d)):.2f}, 95th {np.percentile(np.abs(d), 95):.2f}")


def report_fit(hu, v, step, R):
    M = regions(hu)
    print(f"agreement as stored {R['stored'][6]:.4f}, mirrored {R['mirrored'][6]:.4f}")
    for n in ("cranium", "jaw"):
        print(f"{n}: turned {np.degrees(R[n][:3]).round(2)} deg about left, back, down; moved {R[n][3:6].round(2)} mm (left, back, down)")
    print(f"size left free: {R['scale'][6]:.4f} times")
    for name, m in M.items():
        i = np.argwhere(m & (hu > 600))[::37] * [1, 0.5, 0.5] + [S["slices"][0], G[0], G[0]]
        i = i[:, ::-1]
        a = moved(R["cranium"], i, R["mid"])
        for n in ("top", "base", "right", "left") if name == "cranium" else ("jaw",):
            d = np.linalg.norm(moved(R[n], i, R["mid"]) - a, axis=1)
            print(f"  {name}, fitted on {n} alone: bone lands {d.mean():.2f} mm from the whole-cranium fit on average, {d.max():.2f} at most")
        at, n_ = edge_points(hu, m)
        d, ok = across(at, n_, v, step, R["cranium" if name == "cranium" else "jaw"], R["mid"])
        at, d, share = at[ok], d[ok], ok.mean()
        print(f"  {name}: an edge was found at {share:.0%} of points")
        say(name, d)
        if name == "cranium":
            for n, w in (("vault, above 1075", at[:, 0] < 1075), ("face, front", (at[:, 0] > 1095) & (at[:, 1] < -45)), ("base, back", (at[:, 0] > 1095) & (at[:, 1] > -45)), ("right", at[:, 2] < 0), ("left", at[:, 2] >= 0)):
                say(n, d[w])
    g = gel_check(hu, v, step, R["cranium"], R["mid"], M["cranium"])
    say("CT air to blue filling, air edges within 3 mm of blue", g[np.abs(g) < 3])
    print(f"    {np.mean(np.abs(g) < 3):.0%} of air edges are that close; the rest is mostly nose and ear, which are not filled")


def fitted(hu, kc, v, kp):
    return stage("skull-fit", fit, [CFG["fit"], CFG["thresholdHu"], [inspect.getsource(f) for f in (regions, rigid, image, ct_image, photo_image, moved, edge_points, across, refine)]], kc, kp, args=(hu, v, 1 / 3))


if __name__ == "__main__":
    hu, kc, v, kp = load()
    print("CT", hu.shape, "photographs", v.shape)
    if sys.argv[1:] == ["steps"]:
        report_steps(stage("skull-steps", steps, [inspect.getsource(W.align)], kp, args=(v,))[0])
    if sys.argv[1:] == ["fit"]:
        R, _ = fitted(hu, kc, v, kp)
        report_fit(hu, v, 1 / 3, R)
