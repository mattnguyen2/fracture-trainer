"""Move the bones, each as a rigid piece, from the scanner position to a neutral standing pose. Metres and mm only change at export."""
import numpy as np
from scipy.optimize import least_squares
from common import CFG
from mesh import meshes, poly
import vtk


def normals(v, f):
    n = np.zeros_like(v)
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3):
        np.add.at(n, f[:, k], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]


def signed(points, v, f):
    """Distance from points to a closed mesh, mm. Negative means inside it."""
    d = vtk.vtkImplicitPolyDataDistance()
    d.SetInput(poly(v, f))
    return np.array([d.EvaluateFunction(p) for p in points])


def rot(axis, deg):
    a = axis / np.linalg.norm(axis)
    t = np.radians(deg)
    K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K


def between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    c = np.cross(a, b)
    return rot(c, np.degrees(np.arctan2(np.linalg.norm(c), a @ b))) if np.linalg.norm(c) > 1e-9 else np.eye(3)


def cylinder(p, axis0):
    c0 = p.mean(0) - np.array([0, 20.0, 0])
    def res(x):
        a = x[:3] / np.linalg.norm(x[:3])
        q = p - x[3:6]
        return np.linalg.norm(q - np.outer(q @ a, a), axis=1) - x[6]
    r = least_squares(res, np.r_[axis0, c0, 20.0], loss="soft_l1")
    a = r.x[:3] / np.linalg.norm(r.x[:3])
    c = r.x[3:6] + a * ((p.mean(0) - r.x[3:6]) @ a)
    return a * np.sign(a[0]), c, r.x[6], np.sqrt((res(r.x) ** 2).mean())


def dome(M):
    """Talus vertices facing the tibial plafond."""
    v, f = M["talus"]["v"], M["talus"]["f"]
    n = normals(v, f)
    cand = np.where(n[:, 1] > 0.6)[0]
    d = signed(v[cand], M["tibia"]["v"], M["tibia"]["f"])
    return v[cand[d < 4.0]]


def neck_axis(v):
    """Neck axis in the side view (z, y): line through the mid-heights of slices across the neck and head."""
    p, u = v[:, [2, 1]], np.array([0.8, -0.6])
    for _ in range(20):
        w = np.array([-u[1], u[0]])
        s, h = p @ u, p @ w
        at = np.arange(s.max() - 20, s.max() - 5, 1.0)
        mid = np.array([[x, (h[np.abs(s - x) < 0.7].max() + h[np.abs(s - x) < 0.7].min()) / 2] for x in at])
        k = np.polyfit(mid[:, 0], mid[:, 1], 1)[0]
        u = u + 0.5 * k * w
        u /= np.linalg.norm(u)
    return np.degrees(np.arctan2(-u[1], u[0]))


def pose():
    M, keys = meshes()
    B = {b: (m["v"], m["f"], m["vFull"], m["fFull"]) for b, m in M.items()}
    log = []
    # 1. Tibial shaft vertical: line through slice centres of the straight part of the shaft.
    t = M["tibia"]["vFull"]
    top = t[:, 1].max()
    cs = np.array([t[np.abs(t[:, 1] - y) < 0.6].mean(0) for y in np.arange(top - 60, top - 2, 2.0)])
    ax = np.linalg.svd(cs - cs.mean(0))[2][0]
    ax *= np.sign(ax[1])
    R = between(ax, np.array([0, 1.0, 0]))
    log.append(f"all bones: tilted {np.degrees(np.arccos(ax[1])):.1f} deg together so the tibial shaft is vertical")
    # 2. Turn so the talar dome's hinge axis runs side to side.
    a, c, r, e = cylinder(dome(M) @ R.T, np.array([1.0, 0, 0]))
    yaw = np.degrees(np.arctan2(a[2], a[0]))
    R = rot(np.array([0, 1.0, 0]), yaw) @ R
    a, c, r, e = cylinder(dome(M) @ R.T, np.array([1.0, 0, 0]))
    log.append(f"all bones: turned {yaw:.1f} deg together about the vertical so the ankle hinge faces front")
    # 3. Talus alone: rotate about its own hinge axis.
    ang = neck_axis(M["talus"]["vFull"] @ R.T)
    turn = -(ang - CFG["repose"]["talarDeclinationDeg"])
    T = rot(a, turn)
    log.append(f"talus alone: rotated {abs(turn):.1f} deg {'up' if turn < 0 else 'down'} about its dome axis (neck axis below horizontal {ang:.1f} -> {CFG['repose']['talarDeclinationDeg']} deg); dome axis radius {r:.1f} mm, fit {e:.2f} mm rms")
    out = {}
    for b, m in M.items():
        out[b] = {"f": m["f"], "fFull": m["fFull"]}
        for k in ("v", "vFull"):
            w = m[k] @ R.T - c
            out[b][k] = w @ T.T if b == "talus" else w
        out[b]["scan"] = m["v"]
    # 4. The dome is wider in front, so turning it up narrows the gutters. Re-centre the talus in the mortise, 1 mm at most.
    ta = out["talus"]
    near = {b: ta["v"][signed(ta["v"], out[b]["v"], out[b]["f"]) < 5] for b in ("tibia", "fibula")}
    clear = lambda s: min(signed(near[b] + s, out[b]["v"], out[b]["f"]).min() for b in near)
    g = np.arange(-0.8, 0.81, 0.2)
    ok = [np.array([x, y, z]) for x in g for y in g[g <= 0.01] for z in g if x * x + y * y + z * z <= 1]
    best = max(ok, key=lambda s: clear(s) - 0.1 * np.linalg.norm(s))
    log.append(f"talus alone: shifted {np.linalg.norm(best):.1f} mm (x {best[0]:.1f}, y {best[1]:.1f}, z {best[2]:.1f}); closest approach {clear(np.zeros(3)):.2f} -> {clear(best):.2f} mm")
    for k in ("v", "vFull"):
        ta[k] = ta[k] + best
    return out, {"axis": a, "radius": r, "fit": e, "turn": turn, "R": R, "c": c}, log, M, keys


if __name__ == "__main__":
    P, G, log, M, _ = pose()
    print(*log, sep="\n")
    print("axis", G["axis"])
    for name, Q in (("scan", {b: (m["v"], m["f"]) for b, m in M.items()}), ("posed", {b: (p["v"], p["f"]) for b, p in P.items()})):
        for x, y in (("talus", "tibia"), ("talus", "fibula"), ("fibula", "tibia")):
            d = np.r_[signed(Q[x][0], *Q[y]), signed(Q[y][0], *Q[x])]
            print(name, x, y, "closest", round(d.min(), 2), "mm; vertices inside", int((d < 0).sum()))
