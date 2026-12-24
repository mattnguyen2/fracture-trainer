"""Read-only check used by `run-regions.sh --smoke`: can this session draw, reach NLM, and reach nothing else? Leaves no file.
In a lane it also tries to write to the main repo and the other lane, which must fail, and to its own branch in git, which must work."""
import os, subprocess, sys
import vtk
from vtk.util.numpy_support import vtk_to_numpy
from common import CFG
from render import shot


def reach(url):
    return subprocess.run(["curl", "-sSfI", "-m", "20", "-o", "/dev/null", url], capture_output=True).returncode == 0


def writable(p):
    """A folder: make a file and remove it. A file: open it for writing and change nothing."""
    f = os.path.join(p, "own-model-probe.tmp") if os.path.isdir(p) else p
    try:
        os.close(os.open(f, os.O_WRONLY | (os.O_CREAT if f != p else 0)))
    except PermissionError:
        return False
    if f != p:
        os.remove(f)
    return True


def git(*a):
    return subprocess.run(["git", *a], capture_output=True, text=True)


s = vtk.vtkSphereSource()
s.SetRadius(10)
s.Update()
o = s.GetOutput()
im = shot([(vtk_to_numpy(o.GetPoints().GetData()).astype(float), vtk_to_numpy(o.GetPolys().GetConnectivityArray()).reshape(-1, 3), (1, 1, 1))], "front", (120, 120))
drawn = float((im.max(-1) > 90).mean())
r = {"render": 0.3 < drawn < 0.9, "nlm": reach(f"{CFG['source']['baseUrl']}c_vf{CFG['source']['slices'][0]}.fre.Z"), "blocked": not reach("https://example.com/")}
if os.environ.get("OWN_MODEL_FENCE"):
    r["fence"] = not any([writable(p) for p in os.environ["OWN_MODEL_FENCE"].split(":")])
    r["git"] = git("commit-tree", "HEAD^{tree}", "-m", f"probe {os.getpid()}").returncode == 0 and git("update-ref", git("symbolic-ref", "HEAD").stdout.strip(), "HEAD").returncode == 0
print("PROBE", " ".join(f"{k}={'ok' if v else 'FAIL'}" for k, v in r.items()), f"drawn={drawn:.2f}")
sys.exit(0 if all(r.values()) else 1)
