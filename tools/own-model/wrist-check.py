"""Stage 0 of wrist-hand: are photographs shifted or missing, and does the rim of the scan circle brighten the hand? Changes nothing."""
import subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, scipy.ndimage as nd
from common import CACHE, CFG, sha_file, stage

H = CFG["source"]["photos"]
WIN = {"body": (130, 600, 620, 1240), "hand": (500, 930, 380, 760), "rig": (1010, 1190, 580, 1190)}  # rows, cols as stored


def frames():
    names = sorted(f"{i}{a}" for q in (H, *H["also"]) for i in range(q["slices"][0], q["slices"][1] + 1) for a in q["letters"])
    def read(n):
        r = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/photo/avf{n}.raw.Z"], capture_output=True, check=True).stdout
        g = np.frombuffer(r, np.uint8).reshape(3, 1216, 2048)[1].astype(np.float32)
        return [nd.gaussian_filter(g[a:b, c:d], 1.2)[::1, ::1] for a, b, c, d in WIN.values()]
    with ThreadPoolExecutor(8) as ex:
        r = list(ex.map(read, names))
    return {"names": np.array(names), **{k: np.stack([x[i] for x in r]) for i, k in enumerate(WIN)}}


def align(a, b, turn=True):
    """Shift (row, col) and turn that lay b on a, by Gauss-Newton, and how alike they are afterwards (correlation)."""
    y, x = np.mgrid[:a.shape[0], :a.shape[1]].astype(np.float32)
    y0, x0 = y.mean(), x.mean()
    p = np.zeros(3)
    m = (slice(12, -12),) * 2
    for s in (4, 1):
        A = nd.gaussian_filter(a, s)
        B = nd.gaussian_filter(b, s)
        gy, gx = np.gradient(A)
        J = np.stack([gy[m].ravel(), gx[m].ravel(), ((y - y0) * -gx + (x - x0) * gy)[m].ravel()][: 3 if turn else 2], 1)
        for _ in range(6):
            w = nd.map_coordinates(B, [y + p[0] + p[2] * (x - x0), x + p[1] - p[2] * (y - y0)], order=1, mode="nearest")
            e = (A - w)[m].ravel()
            k = 1 / (1 + (e / (1.5 * np.median(np.abs(e)) + 1)) ** 2)
            d = np.linalg.solve((J * k[:, None]).T @ J, (J * k[:, None]).T @ e)
            p[: len(d)] += d
    w = nd.map_coordinates(b, [y + p[0] + p[2] * (x - x0), x + p[1] - p[2] * (y - y0)], order=1, mode="nearest")
    return p, np.corrcoef(a[m].ravel(), w[m].ravel())[0, 1]


def steps(F):
    """For runs of a photographs (1 mm) and of all three (a third of a mm): each step's move, and its change against pairs 1 to 4 steps apart."""
    names, out = list(F["names"]), {}
    runs = {"mm": [i for i, n in enumerate(names) if n[-1] == "a"], "third": [i for i, n in enumerate(names) if int(n[:4]) <= H["also"][0]["slices"][1]]}
    for r, ix in runs.items():
        jobs = [(k, d, w) for w in ("body", "hand") for d in (1, 2, 3, 4) for k in range(len(ix) - d)] + [(k, 1, "rig") for k in range(len(ix) - 1)]
        with ThreadPoolExecutor(8) as ex:
            R = list(ex.map(lambda j: align(F[j[2]][ix[j[0]]], F[j[2]][ix[j[0] + j[1]]], j[2] != "rig"), jobs))
        for w in ("body", "hand", "rig"):
            for d in (1, 2, 3, 4) if w != "rig" else (1,):
                q = [x for x, j in zip(R, jobs) if j[1] == d and j[2] == w]
                out[f"{r}-{w}-{d}"] = np.array([[*p, c] for p, c in q])
        out[f"{r}-names"] = np.array([names[i] for i in ix])
    return out


if __name__ == "__main__":
    F, k = stage("wrist-hand-frames", frames, [WIN], sha_file(f"{CACHE}/raw/{H['pin']}"))
    out, _ = stage("wrist-hand-steps", steps, ["v1"], k, args=(F,))
    for r in ("mm", "third"):
        n = out[r + "-names"]
        b = out[f"{r}-body-1"]
        base = nd.median_filter(b[:, :3], (11, 1))
        jit = b[:, :3] - base
        ch = {}
        for w in ("body", "hand"):  # how many ordinary steps does this one look like? 1 = ordinary, 2 = one photograph missing
            loss = [1 - out[f"{r}-{w}-{d}"][:, 3] for d in (1, 2, 3, 4)]
            size = []
            for i in range(len(n) - 1):
                ref = [np.median(np.r_[l[max(0, i - 8):max(0, i - d + 1)], l[i + 1:i + 9]]) for d, l in zip((1, 2, 3, 4), loss)]
                size.append(np.interp(loss[0][i], np.r_[0, np.maximum.accumulate(ref)], [0, 1, 2, 3, 4]))
            ch[w] = np.array(size)
        print(f"\n{r}: {len(n)} photographs. Usual jitter px {np.median(np.abs(jit[:, :2]), 0).round(2)}; ordinary step size, 5th to 95th: body {np.percentile(ch['body'], [5, 95]).round(2)}, hand {np.percentile(ch['hand'], [5, 95]).round(2)}")
        for i in range(len(n) - 1):
            if np.hypot(*jit[i, :2]) > 1 or ch["body"][i] > 1.7:
                rg = out[f"{r}-rig-1"][i]
                print(f"  {n[i]}->{n[i+1]}: body shift row {jit[i,0]:+.2f} col {jit[i,1]:+.2f} px, turn {np.degrees(jit[i,2]):+.2f} deg; rig {rg[0]:+.2f} {rg[1]:+.2f}; looks like {ch['body'][i]:.2f} (body) {ch['hand'][i]:.2f} (hand) steps")
        np.savez(f"{CACHE}/work/wrist-hand-jumps-{r}.npz", names=n, jit=jit, body=ch["body"], hand=ch["hand"])
