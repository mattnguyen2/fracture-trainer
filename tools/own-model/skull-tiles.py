"""Checkpoint 0 pictures for the skull: the CT's bone edge drawn on the photographs and on the CT, in the photographs' own plane. Changes nothing."""
import inspect, os, subprocess
import numpy as np, scipy.ndimage as nd, SimpleITK as sitk
from PIL import Image, ImageDraw
import skull
from common import CACHE, CFG, stage
from skull import G, H, S

OUT = os.path.join(CACHE, "renders", "skull-stage0")
PX, Z = H["pixelMm"], 2  # Z: picture pixels per photograph pixel


def on_ct(q, p, mid):
    """Photograph points (left, back, down) to CT points: the reverse of skull.moved."""
    T = sitk.Euler3DTransform()
    T.SetCenter([float(x) for x in mid])
    T.SetParameters([float(x) for x in p[:6]])
    return (q - mid - T.GetTranslation()) @ np.array(T.GetMatrix()).reshape(3, 3) + mid


def rim(m):
    return m & ~nd.binary_erosion(m, iterations=2)


def level(n, title, hu, M, R):
    b = subprocess.run(["gzip", "-dc", f"{CACHE}/raw/photo/avf{n}a.raw.Z"], capture_output=True, check=True).stdout
    v = np.moveaxis(np.frombuffer(b, np.uint8).reshape(3, 1216, 2048)[:, 200:1000, 600:1500][:, ::-1], 0, -1)
    r0, r1, c0, c1 = 95, 795, 180, 740
    r, c = (np.arange((b_ - a_) * Z) / Z + a_ for a_, b_ in ((r0, r1), (c0, c1)))
    y, x = np.meshgrid((r - 0.5) * PX - 400 * PX, (c - 0.5) * PX - 450 * PX, indexing="ij")
    q = np.stack([x.ravel(), y.ravel(), np.full(x.size, float(n))], 1)
    def look(a, p, order=1, cval=0):
        w = (on_ct(q, p, R["mid"])[:, ::-1] - [S["slices"][0], G[0], G[0]]) / [1, 0.5, 0.5]
        return nd.map_coordinates(a, w.T, order=order, cval=cval, output=np.float32).reshape(x.shape), w[:, 0]
    pic = np.asarray(Image.fromarray(v[r0:r1, c0:c1]).resize((x.shape[1], x.shape[0]), Image.BICUBIC)).copy()
    h, w = look(hu, R["cranium"], cval=-1024)
    scan = np.repeat((np.clip((h + 300) / 1900, 0, 1) * 255).astype(np.uint8)[..., None], 3, 2)
    fitted_ = nd.binary_dilation((look(M["cranium"], R["cranium"], 0)[0] > 0) | (look(M["mandible"], R["jaw"], 0)[0] > 0), iterations=4)
    lines = [(rim(nd.binary_opening(h > CFG["thresholdHu"], iterations=2)) & ~fitted_, (255, 255, 255)),  # bone the fit never looked at, with the cranium's move
             (rim((h > CFG["thresholdHu"]) & (look(M["cranium"], R["cranium"], 0)[0] > 0)), (255, 235, 0)),
             (rim((look(hu, R["jaw"], cval=-1024)[0] > CFG["thresholdHu"]) & (look(M["mandible"], R["jaw"], 0)[0] > 0)), (0, 255, 80))]
    t = pic.astype(int)
    blue = nd.binary_opening((t[..., 2] > 110) & (t[..., 2] - t[..., 0] > 60), iterations=3)
    for m, col in lines:
        pic[m] = scan[m] = col
    scan[rim(blue)] = (0, 220, 255)
    k = w.reshape(x.shape)[[0, -1], x.shape[1] // 2] + S["slices"][0]
    im = Image.fromarray(np.hstack([pic, np.zeros((len(pic), 6, 3), np.uint8), scan]))
    d = ImageDraw.Draw(im)
    d.text((10, 8), f"{title}. Photograph {n}a, CT slices {k[0]:.0f} (front) to {k[1]:.0f} (back)", fill=(255, 255, 255), font_size=26)
    for x0 in (0, pic.shape[1] + 6):
        for s, a in (("R", x0 + 14), ("L", x0 + pic.shape[1] - 36)):
            d.text((a, 680), s, fill=(255, 255, 255), font_size=34)
    im.save(f"{OUT}/{n}.png")
    return im


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    hu, kc, v, kp = skull.load()
    R, _ = skull.fitted(hu, kc, v, kp)
    M = skull.regions(hu)
    T = [level(n, t, hu, M, R) for n, t in CFG["levels"]]
    w, h = T[0].size
    for j in (0, 3):
        im = Image.new("RGB", (w, (h + 8) * 3))
        for i, t in enumerate(T[j:j + 3]):
            im.paste(t, (0, i * (h + 8)))
        im.resize((w * 5 // 8, (h + 8) * 15 // 8), Image.LANCZOS).save(f"{OUT}/sheet-{j // 3 + 1}.png")
    print(OUT, T[0].size)
