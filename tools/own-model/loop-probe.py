"""Read-only check used by `run-regions.sh --smoke`: can this session draw, reach NLM, and reach nothing else? Writes no file."""
import subprocess, sys
import vtk
from vtk.util.numpy_support import vtk_to_numpy
from common import CFG
from render import shot


def reach(url):
    return subprocess.run(["curl", "-sSfI", "-m", "20", "-o", "/dev/null", url], capture_output=True).returncode == 0


s = vtk.vtkSphereSource()
s.SetRadius(10)
s.Update()
o = s.GetOutput()
im = shot([(vtk_to_numpy(o.GetPoints().GetData()).astype(float), vtk_to_numpy(o.GetPolys().GetConnectivityArray()).reshape(-1, 3), (1, 1, 1))], "front", (120, 120))
drawn = float((im.max(-1) > 90).mean())
r = {"render": 0.3 < drawn < 0.9, "nlm": reach(f"{CFG['source']['baseUrl']}c_vf{CFG['source']['slices'][0]}.fre.Z"), "blocked": not reach("https://example.com/")}
print("PROBE", " ".join(f"{k}={'ok' if v else 'FAIL'}" for k, v in r.items()), f"drawn={drawn:.2f}")
sys.exit(0 if all(r.values()) else 1)
