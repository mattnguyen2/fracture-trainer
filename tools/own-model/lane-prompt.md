
## You are in lane {{LANE}}, one of two running at the same time
These lines replace anything above that disagrees.
- **State:** your queue is tools/own-model/{{QUEUE}}. queue.md is older and does not change while the lanes run.
- **The other lane** is building: {{OTHERS}}. Its work is unfinished. Do not open its worktree, or use, wait for or check against its files in the cache.
  If one of its bones should touch or neighbour yours, write in the report that the overlap check is still to do after the lanes are merged.
- **The cache is shared.** Every file, stage name and picture you make in {{CACHE}}/work starts with your region name (shoulder-arm may keep `arm-`).
  Name new hash lists `ct-sha256-{{REGION}}.json` or `photo-sha256-{{REGION}}.json`. Never change or delete a cache file you did not make.
  logs/machine-time.jsonl holds both lanes' times, so read only your own stage names.
- **Raw data has one writer per folder.** Lane A adds to raw/photo and cannot write raw/ct. Lane B adds to raw/ct and cannot write raw/photo.
  Male donor files go in raw/male, which only lane B uses.
- **ingest.py belongs to lane A.** Lane B cannot edit it: for the male donor, write an ingest script named after the region with the same rules (NLM terms
  checked, SHA-256 list, refuse a changed file). Keep changes to other shared scripts small, because both lanes get merged.
- The machine is shared too, so steps run slower than the README times. The 60 minutes per bone still holds.
