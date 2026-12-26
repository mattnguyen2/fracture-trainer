"""Checkpoint 2 pictures for the skull: the split vault, and every suture with its seen and drawn stretches in different colours. Changes nothing."""
import importlib, os, sys
import numpy as np, scipy.ndimage as nd, vtk
from PIL import Image, ImageDraw
import cranium, mesh, render, vault
from common import CACHE, CFG

ct = importlib.import_module("cranium-tiles")
OUT = os.path.join(CACHE, "renders", "skull-stage2")
Q, O = CFG["vault"], np.array(CFG["originAt"], float)
KIND = {"seen on CT": (0, 230, 90), "seen in photographs only": (0, 170, 255), "drawn, not seen": (255, 50, 50)}
TINT = {"parietal-right": (0.62, 0.80, 0.93), "parietal-left": (0.95, 0.80, 0.55), "rest": (0.90, 0.87, 0.80)}
RGB = {"parietal-right": (0, 200, 255), "parietal-left": (255, 150, 0), "rest": (255, 235, 0)}


def kinds(r):
    return np.where(r["ct"] > r["ctLimit"], 0, np.where(r["photo"] > r["photoLimit"], 1, 2))


def tubes(F, T, face="out"):
    """The suture lines as thin tubes just off the bone, one mesh per kind. The inner lines are all drawn."""
    P = {k: [] for k in range(3)}
    for n, r in T.items():
        view = Q["sutures"][n]["view"]
        u = vault.to_ray(view, r["px"]) if face == "out" else vault.inner(n, T)[1]
        k = kinds(r) if face == "out" else np.full(len(u), 2)
        a = F[view][face]
        a = a[tuple(nd.distance_transform_edt(~np.isfinite(a), return_distances=False, return_indices=True))]
        d = nd.map_coordinates(a, vault.to_px(view, u).T[::-1], order=1) + (0.4 if face == "out" else -0.4)
        p = np.array(Q["middle"]) + u * d[:, None]
        p = np.c_[p[:, 2] - O[2], O[0] - p[:, 0], O[1] - p[:, 1]]
        cut = np.r_[0, np.flatnonzero(np.diff(k)) + 1, len(k)]
        for i, j in zip(cut[:-1], cut[1:]):
            P[k[i]].append(p[i:min(j + 1, len(p))])
    out = []
    for k, L in P.items():
        ap = vtk.vtkAppendPolyData()
        for p in (p for p in L if len(p) > 1):
            pts, ln = vtk.vtkPoints(), vtk.vtkCellArray()
            ln.InsertNextCell(len(p))
            for q in p:
                ln.InsertCellPoint(pts.InsertNextPoint(q))
            pd = vtk.vtkPolyData()
            pd.SetPoints(pts)
            pd.SetLines(ln)
            t = mesh.run(vtk.vtkTubeFilter, pd, Radius=0.7, NumberOfSides=6)
            ap.AddInputData(mesh.run(vtk.vtkTriangleFilter, t))
        if ap.GetNumberOfInputConnections(0):
            ap.Update()
            out.append((*mesh.arrays(ap.GetOutput()), tuple(x / 255 for x in list(KIND.values())[k])))
    return out


def legend(im, y=None):
    d = ImageDraw.Draw(im)
    y = im.height - 64 if y is None else y
    x = 14
    for n, c in KIND.items():
        d.rectangle([x, y + 4, x + 22, y + 22], fill=c)
        d.text((x + 30, y), n, fill=(255, 255, 255), font_size=22)
        x += 60 + 12 * len(n)
    return im


def renders(M, F, T):
    size, names = (900, 900), {"top": "top", "back": "back", "front": "front", "lateral": "donor's right side", "medial": "donor's left side"}
    items = [(m["v"], m["f"], TINT[n]) for n, m in M.items()]
    lines = tubes(F, T)
    up = {"parietal-right": (-22, 12, -4), "parietal-left": (22, 12, -4), "rest": (0, 0, 0)}
    apart = [(m["v"] + up[n], m["f"], TINT[n]) for n, m in M.items()]
    S = [Image.fromarray(render.shot(items + lines, k, size, n, heightMm=215)) for k, n in names.items()]
    S.append(Image.fromarray(render.shot(apart, "front", size, "pieces moved apart, front", heightMm=235)))
    sheet([legend(s) for s in S[:5]] + S[5:], 3, "sutures-outside")
    S = [Image.fromarray(render.shot(items, k, size, n + ", cuts only", heightMm=215)) for k, n in names.items() if k != "front"]
    sheet(S, 2, "cuts-outside")
    mid = -7.4 - O[2]
    H = []
    for k, a, n, t in (("lateral", (mid + 4, 0, 0), (1, 0, 0), "left half from inside"), ("medial", (mid - 4, 0, 0), (-1, 0, 0), "right half from inside")):
        for extra, w in (([], ", cuts only"), (tubes(F, T, "in"), ", inner lines all drawn")):
            H.append(Image.fromarray(render.shot([(*ct.halved(v, f, a, n), c) for v, f, c in items + extra], k, size, t + w, heightMm=215)))
    sheet(H, 2, "sutures-inside")


def maps(F, T):
    for v in F:
        c, p = vault.dark(F[v], v)
        g = lambda a: Image.fromarray((np.clip(0.5 - a / 7, 0, 1) * 255).astype(np.uint8)).convert("RGB").resize((1514, 1514), Image.BICUBIC)
        A = [g(c), g(c), g(nd.gaussian_filter(p, 1))]
        d = [ImageDraw.Draw(a) for a in A]
        for n, r in T.items():
            if n.endswith("left" if v == "right" else "right"):
                continue
            q, k = vault.to_px(v, vault.to_ray(Q["sutures"][n]["view"], r["px"])) * 1.5 + 0.75, kinds(r)
            for i in range(len(q) - 1):
                for x in d[1:]:
                    x.line([tuple(q[i]), tuple(q[i + 1])], fill=list(KIND.values())[k[i]], width=2)
        for x, t in zip(d, ("CT, outer layer of bone, flattened", "the same with the traced sutures", "photographs, outer third of bone, same lines")):
            x.text((10, 8), f"{v} side. {t}", fill=(255, 255, 0), font_size=26)
        legend(A[1])
        sheet(A, 3, f"map-{v}")


def sections(M, F, T, R):
    """Across every suture, half way along: CT with the pieces' outlines, and the photographs in the same plane."""
    hu = cranium.load()[0]
    V = vault.photographs()
    rows = []
    for n, r in T.items():
        view = Q["sutures"][n]["view"]
        for share in ((0.25, 0.5, 0.75) if len(r["px"]) > 200 else (0.3, 0.6)):
            i = int(share * (len(r["px"]) - 1))
            u = vault.to_ray(view, r["px"][[max(i - 24, 0), i, min(i + 24, len(r["px"]) - 1)]])
            a = u[2] - u[0]
            x = np.cross(u[1], a)
            x /= np.linalg.norm(x)
            d = nd.map_coordinates(np.nan_to_num(F[view]["out"]), r["px"][i][::-1, None], order=1)[0]
            c = np.array(Q["middle"]) + u[1] * (d - 4)
            z = 14
            h, w = np.mgrid[11:-13:-1 / z, -20:20:1 / z]
            p = c + h[..., None] * u[1] + w[..., None] * x
            g = np.repeat((np.clip((vault.look(hu, p) + 100) / 1900, 0, 1) * 255).astype(np.uint8)[..., None], 3, 2)
            im = Image.fromarray(np.hstack([g, vault.on_photo(V, p, R).astype(np.uint8)]))
            dr = ImageDraw.Draw(im)
            nn = np.cross(u[1], x)
            for b, m in M.items():
                q = ct.scan(m["v"]) - c
                q = np.c_[q @ nn, q @ u[1], q @ x]
                f = m["f"][(np.abs(q[m["f"]][:, :, 1:]).max((1, 2)) < 24)]
                for s in ct.cut(q, f, 0, 0.0):
                    for off in (0, g.shape[1]):
                        e = [((k[1] + 20) * z + off, (11 - k[0]) * z) for k in s]
                        if all(off <= k[0] < off + g.shape[1] for k in e):
                            dr.line([tuple(e[0]), tuple(e[1])], fill=RGB[b], width=2)
            k = int(kinds(r)[i])
            dr.rectangle([0, 0, im.width, 30], fill=(0, 0, 0))
            dr.text((8, 3), f"{n}, {share:.0%} along: {list(KIND)[k]}", fill=list(KIND.values())[k], font_size=22)
            rows.append(im)
    half = (len(rows) + 1) // 2
    sheet(rows[:half], 3, "sections-1", 0.6)
    sheet(rows[half:], 3, "sections-2", 0.6)


def sheet(T, n, name, scale=1.0):
    ct.OUT = OUT
    ct.sheet(T, n, name, scale)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    _, _, R, F, _ = vault.load()
    T, M = vault.trace(F), vault.bones()[0]
    what = sys.argv[1:] or ["renders", "maps", "sections"]
    if "renders" in what:
        renders(M, F, T)
    if "maps" in what:
        maps(F, T)
    if "sections" in what:
        sections(M, F, T, R)
