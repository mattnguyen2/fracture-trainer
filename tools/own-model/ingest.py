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

if "photos" in S:  # colour photographs of the same donor, for a region the CT cuts off. Own folder, own pin, same rule: a changed file is refused
    H = S["photos"]
    folder = os.path.join(CACHE, "raw", "photo")
    os.makedirs(folder, exist_ok=True)

    def photo(n):
        p = os.path.join(folder, n)
        if not os.path.exists(p):
            subprocess.run(["curl", "-sSf", "--retry", "3", "-o", p + ".part", H["baseUrl"] + n], check=True)
            os.replace(p + ".part", p)
        return n, sha_file(p)

    with ThreadPoolExecutor(8) as ex:
        seen = dict(ex.map(photo, [f"avf{i}{a}.raw.Z" for q in (H, *H.get("also", [])) for i in range(q["slices"][0], q["slices"][1] + 1) for a in q["letters"]]))
    pin = os.path.join(CACHE, "raw", H["pin"])
    for old in glob.glob(os.path.join(CACHE, "raw", "photo-sha256*.json")):  # as for the CT: every earlier list must agree on the photographs it shares
        bad = [n for n, h in json.load(open(old)).items() if n in seen and seen[n] != h]
        if bad:
            sys.exit(f"photographs changed since first download ({os.path.basename(old)}): {bad[:5]}")
    if not os.path.exists(pin):
        json.dump(seen, open(pin, "w"), indent=0, sort_keys=True)
    elif json.load(open(pin)) != seen:
        sys.exit(f"photographs changed since first download, or the range did ({H['pin']})")
    print(len(seen), "photographs, manifest sha256", sha_file(pin))
