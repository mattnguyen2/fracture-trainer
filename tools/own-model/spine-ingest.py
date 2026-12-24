"""Male donor: download the frozen CT slices once, record SHA-256 in the cache, refuse a file that later changes. Same rules as ingest.py, which
covers the female donor only. Also keeps NLM's own READMEs for this donor, which point to the same terms page."""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from common import CACHE, CFG, sha_file

S = CFG["source"]
terms = os.path.join(CACHE, "licences", "nlm-terms.html")
if not os.path.exists(terms) or S["credit"] not in open(terms, encoding="utf8").read():
    sys.exit("The NLM terms are not pinned in the cache, or the credit line changed. Read them before downloading.")

raw = os.path.join(CACHE, "raw", S["folder"])
os.makedirs(raw, exist_ok=True)


def get(job):
    n, url = job
    p = os.path.join(raw, n)
    if not os.path.exists(p):
        subprocess.run(["curl", "-sSf", "--retry", "3", "-o", p + ".part", url], check=True)  # a broken download never gets the real name
        os.replace(p + ".part", p)
    return n, sha_file(p)


jobs = [(S["fileName"].format(i), S["baseUrl"] + S["fileName"].format(i)) for i in range(S["slices"][0], S["slices"][1] + 1)]
jobs += list(S["readmes"].items())
with ThreadPoolExecutor(8) as ex:
    found = dict(ex.map(get, jobs))
for n in S["readmes"]:
    if S["termsUrl"] not in open(os.path.join(raw, n), encoding="latin1").read():
        sys.exit(f"{n} no longer points to the NLM terms page. Read it before going on.")
pin = os.path.join(CACHE, "raw", S["pin"])
if os.path.exists(pin):
    old = json.load(open(pin))
    bad = [n for n in old.keys() | found.keys() if old.get(n) != found.get(n)]
    if bad:
        sys.exit(f"changed since first download ({S['pin']}): {sorted(bad)[:5]}")
else:
    json.dump(found, open(pin, "w"), indent=0, sort_keys=True)
print(len(found), "files, manifest sha256", sha_file(pin))
