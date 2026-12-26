"""Fixed-view renders of a set of meshes, for the review sheet."""
import numpy as np, vtk
from vtk.util.numpy_support import vtk_to_numpy
from mesh import poly

COLOR = {"tibia": (0.93, 0.88, 0.78), "fibula": (0.80, 0.86, 0.92), "talus": (0.95, 0.78, 0.62), "calcaneus": (0.93, 0.86, 0.75), "navicular": (0.72, 0.88, 0.78),
         "cuboid": (0.78, 0.80, 0.95), "medial-cuneiform": (0.96, 0.85, 0.55), "intermediate-cuneiform": (0.93, 0.70, 0.78), "lateral-cuneiform": (0.62, 0.86, 0.90)}
_SIX = ((0.93, 0.86, 0.75), (0.72, 0.88, 0.78), (0.78, 0.80, 0.95), (0.96, 0.85, 0.55), (0.93, 0.70, 0.78), (0.62, 0.86, 0.90))
for _i, _toe in enumerate(("big", "second", "third", "fourth", "little")):  # neighbours always differ
    COLOR[("first", "second", "third", "fourth", "fifth")[_i] + "-metatarsal"] = _SIX[_i]
    for _j, _part in enumerate(("proximal", "middle", "distal"), 2):
        COLOR[f"{_toe}-toe-{_part}-phalanx"] = _SIX[(_i + _j) % 6]
COLOR["medial-sesamoid"], COLOR["lateral-sesamoid"] = _SIX[4], _SIX[3]
COLOR["femur"], COLOR["proximal-tibia"] = _SIX[0], _SIX[1]
COLOR["hip-bone"], COLOR["left-hip-bone"], COLOR["proximal-femur"], COLOR["sacrum"], COLOR["coccyx"] = _SIX[:5]
COLOR["humerus"], COLOR["clavicle"], COLOR["scapula"] = _SIX[:3]
COLOR["radius"], COLOR["ulna"] = _SIX[3], _SIX[5]
for _i, _v in enumerate([f"{a}{k}" for a, n in (("c", 7), ("t", 12), ("l", 5)) for k in range(1, n + 1)]):  # spine
    COLOR[_v] = _SIX[_i % 6]
for _i in range(1, 13):  # ribs
    COLOR[f"rib{_i}"] = _SIX[_i % 6]
COLOR["manubrium"], COLOR["sternal-body"] = _SIX[1], _SIX[0]
for _i, _v in enumerate(["scaphoid", "lunate", "triquetrum", "pisiform", "trapezium", "trapezoid", "capitate", "hamate"] + [f"metacarpal-{k}" for k in range(1, 6)]):  # hand
    COLOR[_v] = _SIX[_i % 6]
for _i, _v in enumerate(("thumb", "finger-2", "finger-3", "finger-4", "finger-5")):
    for _j, _part in enumerate(("proximal", "middle", "distal"), 2):
        COLOR[f"{_v}-{_part}-phalanx"] = _SIX[(_i + _j) % 6]
COLOR["thumb-sesamoid-ulnar"], COLOR["thumb-sesamoid-radial"] = _SIX[4], _SIX[3]
# view name ->(direction from the bone to the camera, up). Right side: medial is +x (the donor's left).
VIEWS = {"front": ((0, 0, 1), (0, 1, 0)), "back": ((0, 0, -1), (0, 1, 0)), "medial": ((1, 0, 0), (0, 1, 0)),
         "lateral": ((-1, 0, 0), (0, 1, 0)), "top": ((0, 1, 0), (0, 0, 1)), "bottom": ((0, -1, 0), (0, 0, 1))}


def shot(items, view, size=(520, 620), label="", heightMm=None, center=None):
    """items: [(vertices mm, faces, colour)] -> RGB array. A fourth number in the colour is the opacity."""
    ren, win = vtk.vtkRenderer(), vtk.vtkRenderWindow()
    win.SetOffScreenRendering(1)
    win.SetMultiSamples(8)
    win.SetSize(*size)
    win.AddRenderer(ren)
    ren.SetBackground(0.055, 0.106, 0.118)
    allv = np.vstack([v for v, _, _ in items])
    for v, f, c in items:
        n = vtk.vtkPolyDataNormals()
        n.SetInputData(poly(v, f))
        n.SetFeatureAngle(60)
        m = vtk.vtkPolyDataMapper()
        m.SetInputConnection(n.GetOutputPort())
        m.ScalarVisibilityOff()
        a = vtk.vtkActor()
        a.SetMapper(m)
        p = a.GetProperty()
        p.SetColor(*c[:3])
        p.SetOpacity(c[3] if len(c) > 3 else 1)
        p.SetAmbient(0.18)
        p.SetDiffuse(0.8)
        p.SetSpecular(0.12)
        ren.AddActor(a)
    d, up = (np.array(x, float) for x in VIEWS[view])
    mid = (allv.min(0) + allv.max(0)) / 2 if center is None else np.array(center)
    cam = ren.GetActiveCamera()
    cam.ParallelProjectionOn()
    cam.SetFocalPoint(*mid)
    cam.SetPosition(*(mid + d * 500))
    cam.SetViewUp(*up)
    right = np.cross(up, d)
    ext = [np.ptp(allv @ right), np.ptp(allv @ up)]
    cam.SetParallelScale((heightMm or 1.12 * max(ext[1], ext[0] * size[1] / size[0])) / 2)
    ren.ResetCameraClippingRange()
    ren.RemoveAllLights()
    for off, k in (((-0.5, 0.7, 1), 0.85), ((0.9, 0.1, 0.6), 0.3)):
        li = vtk.vtkLight()
        li.SetLightTypeToSceneLight()
        li.SetPosition(*(mid + 500 * (right * off[0] + up * off[1] + d * off[2])))
        li.SetFocalPoint(*mid)
        li.SetIntensity(k)
        ren.AddLight(li)
    if label:
        t = vtk.vtkTextActor()
        t.SetInput(label)
        t.GetTextProperty().SetFontSize(20)
        t.GetTextProperty().SetColor(0.92, 0.96, 0.95)
        t.SetPosition(12, 10)
        ren.AddActor2D(t)
    win.Render()
    g = vtk.vtkWindowToImageFilter()
    g.SetInput(win)
    g.ReadFrontBufferOff()
    g.Update()
    im = g.GetOutput()
    w, h, _ = im.GetDimensions()
    return vtk_to_numpy(im.GetPointData().GetScalars()).reshape(h, w, -1)[::-1, :, :3].copy()


def sheet(rows, path):
    import SimpleITK as sitk
    sitk.WriteImage(sitk.GetImageFromArray(np.vstack([np.hstack(r) for r in rows]), isVector=True), path)
