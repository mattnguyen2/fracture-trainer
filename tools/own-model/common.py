"""Shared helpers: config, cache folder, content-hash store, timing log."""
import hashlib, inspect, json, os, time
from contextlib import contextmanager
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.environ.get("OWN_MODEL_CACHE", os.path.expanduser("~/Desktop/fracturely-own-model-cache"))
CFG_FILE = os.path.join(HERE, os.environ.get("OWN_MODEL_REGION", "ankle") + ".json")
CFG = json.load(open(CFG_FILE))


def sha_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def key(*parts):
    return hashlib.sha256(json.dumps(parts, sort_keys=True).encode()).hexdigest()[:16]


def stage(name, fn, params, *inputs, args=()):
    """Run fn once per (its source code, params, input keys). Returns (dict of arrays, key)."""
    k = key(name, inspect.getsource(fn), params, inputs)
    p = os.path.join(CACHE, "work", f"{name}-{k}.npz")
    if not os.path.exists(p):
        with timed(name):
            out = fn(*args)
        np.savez(p + ".tmp.npz", **out)
        os.replace(p + ".tmp.npz", p)
    return dict(np.load(p, allow_pickle=False)), k


@contextmanager
def timed(name):
    t = time.time()
    yield
    s = round(time.time() - t, 2)
    with open(os.path.join(CACHE, "logs", "machine-time.jsonl"), "a") as f:
        f.write(json.dumps({"stage": name, "seconds": s, "at": time.strftime("%F %T")}) + "\n")
    print(f"  [{name}: {s}s]")
