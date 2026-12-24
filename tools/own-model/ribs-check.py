"""Fit check for the ribs and sternum: along rays through each surface point, how far is the 250 HU edge of the raw scan, and how far would
200 or 300 HU move it? Reads only our own cached meshes and scan. ribs-check.py"""
import numpy as np, scipy.ndimage as nd
import ribs
from common import CFG
from pose import normals
from segment import C, S

hu = ribs.load()[0]
M, _ = ribs.bones()
t = np.arange(-2.0, 2.01, 0.1)
rng = np.random.default_rng(0)


def edge(p, level):
    """Signed place of the outward fall through level nearest to the surface, mm. nan if there is none within 2 mm."""
    down = (p[:, :-1] >= level) & (p[:, 1:] < level)
    at = t[:-1] + 0.1 * (p[:, :-1] - level) / np.maximum(p[:, :-1] - p[:, 1:], 1e-6)
    at = np.where(down, at, np.nan)
    k = np.where(down, np.abs(at), 9).argmin(1)
    return at[np.arange(len(p)), k]


print("bone: median and 95th percentile distance to the 250 HU edge, % of points with no edge | median and 95th percentile move at 200 and 300 HU")
for b, m in M.items():
    i = rng.choice(len(m["vFull"]), 4000, replace=False)
    v, n = m["vFull"][i], normals(m["vFull"], m["fFull"])[i]
    q = v[:, None] + t[None, :, None] * n[:, None]
    ix = np.stack([(-q[..., 1] / S["sliceMm"] - C["slices"][0]) * 2, ((-q[..., 2] - S["originPosteriorMm"]) / S["pixelMm"] - C["rows"][0]) * 2, ((q[..., 0] - S["originLeftMm"]) / S["pixelMm"] - C["cols"][0]) * 2])
    p = nd.map_coordinates(hu, ix.reshape(3, -1), order=1).reshape(len(i), -1)
    e, lo, hi = (edge(p, CFG["thresholdHu"] + d) for d in (0, -50, 50))
    f = lambda x: " / ".join(f"{np.nanpercentile(np.abs(x), k):.2f}" for k in (50, 95))
    print(f"{b}: {f(e)} mm, {np.isnan(e).mean() * 100:.0f}% | {f(lo - e)} mm, {f(hi - e)} mm")
