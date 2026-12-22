"""Download the CT slices once, record SHA-256 in the cache, refuse a file that later changes.
A region that needs more slices names its own pin file (source.pin), so the pins earlier regions were frozen with never change."""
import glob, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from common import CACHE, CFG, sha_file

S = CFG["source"]
terms = os.path.join(CACHE, "licences", "nlm-terms.html")
if not os.path.exists(terms) or S["credit"] not in open(terms, encoding="utf8").read():
    sys.exit("The NLM terms are not pinned in the cache, or the credit line changed. Read them before downloading.")

raw = os.path.join(CACHE, "raw", "ct")
os.makedirs(raw, exist_ok=True)


def get(i):
    n = f"c_vf{i}.fre.Z"
    p = os.path.join(raw, n)
    if not os.path.exists(p):
        subprocess.run(["curl", "-sSf", "-o", p, S["baseUrl"] + n], check=True)
    return n, sha_file(p)


with ThreadPoolExecutor(8) as ex:
    found = dict(ex.map(get, range(S["slices"][0], S["slices"][1] + 1)))
pin = os.path.join(CACHE, "raw", S.get("pin", "ct-sha256.json"))
for old in glob.glob(os.path.join(CACHE, "raw", "ct-sha256*.json")):  # every earlier pin must agree on the slices it shares with this one
    bad = [n for n, h in json.load(open(old)).items() if (n in found or old == pin) and found.get(n) != h]
    if bad:
        sys.exit(f"changed since first download ({os.path.basename(old)}): {bad[:5]}")
if not os.path.exists(pin):
    json.dump(found, open(pin, "w"), indent=0, sort_keys=True)
print(len(found), "slices, manifest sha256", sha_file(pin))
