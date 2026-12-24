#!/bin/bash
# Overnight region loop: one fresh headless Claude session per pending row of queue.md. Commit only, never push.
#   run-regions.sh --dry-run   print every command, run none
#   run-regions.sh --smoke     one short session: login, permissions, sandbox, scratch cleanup, JSON
#   run-regions.sh             run until done, gated or halted. Safe to run again: done rows are skipped
#   run-regions.sh --lane a|b [--dry-run|--smoke]   the same for one of two parallel lanes: own worktree, branch, queue file, lock and logs
# Settings (environment): REGION_TIMEOUT_MIN (150), MIN_FREE_GB (20), OWN_MODEL_CACHE.
set -uo pipefail
SELF="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)/run-regions.sh"
OWN=$(dirname "$SELF"); REPO=$(cd "$OWN/../.." && pwd -P); cd "$REPO" || exit 1
CACHE="${OWN_MODEL_CACHE:-$HOME/Desktop/fracturely-own-model-cache}"
[ -d "$CACHE" ] || { echo "no own-model cache at $CACHE" >&2; exit 1; }
CACHE=$(cd "$CACHE" && pwd -P); LOGS="$CACHE/logs/loop"; QUEUE="$OWN/queue.md"
BRANCH=preview-own-ankle; NEVER_UNATTENDED=" wrist-hand skull "; NLM=data.lhncbc.nlm.nih.gov
TIMEOUT_MIN=${REGION_TIMEOUT_MIN:-150}; MIN_FREE_GB=${MIN_FREE_GB:-20}
LEFTOVERS=' M content/wave2/IMAGE-CANDIDATES.md
?? specs/bro-mascot-reference.webp
?? specs/wave2-images/'
ARGS=("$@"); LANE=""; FOREIGN=""; CARRY=""; CARRY_REGION=""; FENCE=""; GITDIR=$(git rev-parse --path-format=absolute --git-common-dir)
if [ "${1:-}" = --lane ]; then
  case "${2:-}" in a) LANE=a; OTHER=b ;; b) LANE=b; OTHER=a ;; *) sed -n '2,7p' "$SELF"; exit 2 ;; esac
  shift 2
  BRANCH=own-lane-$LANE; QUEUE="$OWN/queue-lane-$LANE.md"; LOGS="$CACHE/logs/loop-lane-$LANE"; LEFTOVERS=""
  [ -f "$QUEUE" ] || { echo "no $QUEUE" >&2; exit 1; }
  FOREIGN=$(awk -F'|' '$2 ~ /^ *[0-9]+ *$/ {gsub(/ /, "", $3); print $3}' "$OWN/queue-lane-$OTHER.md" | paste -sd'|' -)
  OTHER_TREE="$(dirname "$GITDIR")-lane-$OTHER"
  # Checked by --smoke: a session must not be able to write any of these.
  FENCE="$(dirname "$GITDIR"):$OTHER_TREE:$GITDIR/refs/heads/preview-own-ankle:$GITDIR/refs/heads/own-lane-$OTHER"
  export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=gc.auto GIT_CONFIG_VALUE_0=0   # both lanes share one object store: no cleanup while they run
fi
if [ "$LANE" = a ]; then  # half-finished files from the session that was stopped on 2026-12-22. Allowed in the tree only until this region is done
  CARRY_REGION=shoulder-arm
  CARRY=' M tools/own-model/ingest.py
?? tools/own-model/arm-edit.py
?? tools/own-model/arm-pts.py
?? tools/own-model/arm-scan.py
?? tools/own-model/arm.py
?? tools/own-model/shoulder-arm.json'
fi
MODE=run
case "${1:-}" in "") ;; --dry-run) MODE=dry ;; --smoke) MODE=smoke ;; *) sed -n '2,7p' "$SELF"; exit 2 ;; esac
say() { echo "[$(date +%H:%M:%S)] $*"; }

# One loop at a time. The system drops this lock when the process dies, so it can never go stale.
if [ $MODE != dry ] && [ -z "${OWN_LOOP_LOCKED:-}" ]; then
  mkdir -p "$LOGS"
  OWN_LOOP_LOCKED=1 lockf -s -k -t 0 "$LOGS/lock" "$SELF" ${ARGS[@]+"${ARGS[@]}"}; rc=$?
  [ $rc -eq 75 ] && echo "Another loop is already running. Nothing started." >&2
  exit $rc
fi

# --- the session command -------------------------------------------------------------------------------------------------------------
P="/$REPO"; C="/$CACHE"   # permission rules write absolute paths with two leading slashes
ALLOW=(
  "Read($P/**)" "Read($C/**)"
  "Edit($P/tools/own-model/**)" "Edit($P/reports/**)" "Edit($P/DECISIONS.md)" "Edit($P/specs/own-3d-model.md)" "Edit($C/**)"
  "Write($P/tools/own-model/**)" "Write($P/reports/**)" "Write($C/**)"
  "Bash(git status *)" "Bash(git diff *)" "Bash(git log *)" "Bash(git add *)" "Bash(git commit *)"
  "Bash(npm test)" "Bash(npm run check:launch)" "Bash(tools/own-model/step.sh *)"
)  # mkdir, cp and mv: acceptEdits approves them inside the repo and cache only, which is tighter than a Bash(cp *) rule
KEEP_OUT=(src public content tests tools/anatomy tools/icons specs/wave2-images specs/bro-mascot-reference.webp CLAUDE.md ATTRIBUTION.md LICENSE LICENSE-SCOPE.md
  .gitignore package.json package-lock.json tools/own-model/{run-regions.sh,step.sh,slicer-python.sh,region-prompt.md,loop-probe.py,queue.md,provenance/own-ankle.json,provenance/own-hindfoot.json})
DENY=("WebFetch" "WebSearch" "Agent" "NotebookEdit" "mcp__*"
  "Bash(git push *)" "Bash(git fetch *)" "Bash(git pull *)" "Bash(git remote *)" "Bash(git reset *)" "Bash(git rebase *)" "Bash(git clean *)" "Bash(git stash *)"
  "Bash(git checkout *)" "Bash(git switch *)" "Bash(git commit --amend *)" "Bash(git commit * --amend)" "Bash(git commit * --amend *)" "Bash(git add -A *)" "Bash(git add --all *)" "Bash(git add .)"
  "Bash(curl *)" "Bash(wget *)" "Bash(nc *)" "Bash(ssh *)" "Bash(scp *)" "Bash(rsync *)" "Bash(gh *)" "Bash(npx *)" "Bash(npm install *)" "Bash(npm ci *)" "Bash(pip *)" "Bash(rm *)")
NOWRITE=("$CACHE/apps" "$CACHE/licences"); CANWRITE=("$CACHE")
if [ -n "$LANE" ]; then
  KEEP_OUT+=(tools/own-model/{queue-lane-a.md,queue-lane-b.md,lane-prompt.md})
  CANWRITE+=("$GITDIR")  # a worktree commits into the main repo's .git, so that is open except for the other branches and the other lane
  NOWRITE+=("$OTHER_TREE" "$GITDIR/hooks" "$GITDIR/config" "$GITDIR/packed-refs" "$GITDIR/refs/remotes" "$GITDIR/refs/heads/main" "$GITDIR/refs/heads/preview-own-ankle"
    "$GITDIR/refs/heads/own-lane-$OTHER" "$GITDIR/worktrees/$(basename "$OTHER_TREE")" "$GITDIR/index" "$GITDIR/HEAD")
  if [ $LANE = a ]; then NOWRITE+=("$CACHE/raw/ct" "$CACHE/raw/male"); else NOWRITE+=("$CACHE/raw/photo"); KEEP_OUT+=(tools/own-model/ingest.py); fi
fi
for k in "${KEEP_OUT[@]}"; do NOWRITE+=("$REPO/$k"); done
for k in "${NOWRITE[@]}"; do DENY+=("Edit(/$k)"); [ -d "$k" ] && DENY+=("Edit(/$k/**)"); done
# Permission rules only read command text. This sandbox is what stops a Python script from reaching any host but NLM, or writing elsewhere.
# windowserver.active is the one macOS service Slicer's off-screen drawing needs.
SETTINGS=$(jq -cn --argjson can "$(jq -cn '$ARGS.positional' --args "${CANWRITE[@]}")" --arg nlm "$NLM" '{sandbox: {enabled: true, failIfUnavailable: true, autoAllowBashIfSandboxed: false, allowUnsandboxedCommands: false,
  filesystem: {allowWrite: $can, denyWrite: $ARGS.positional},
  network: {allowedDomains: [$nlm], strictAllowlist: true, allowMachLookup: ["com.apple.windowserver.active"]}}}' --args "${NOWRITE[@]}")
CLAUDE=(env -u ANTHROPIC_API_KEY -u ANTHROPIC_AUTH_TOKEN -u CLAUDECODE "OWN_MODEL_CACHE=$CACHE" "OWN_MODEL_FENCE=$FENCE" CLAUDE_CODE_DISABLE_AUTO_MEMORY=1 CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1
  BASH_DEFAULT_TIMEOUT_MS=600000 BASH_MAX_TIMEOUT_MS=3600000
  claude -p --model opus --permission-mode acceptEdits --permission-prompts none --output-format json
  --setting-sources project,local --strict-mcp-config --no-chrome --disable-slash-commands --add-dir "$CACHE" --settings "$SETTINGS"
  --tools Read Edit Write Bash --allowedTools "${ALLOW[@]}" --disallowedTools "${DENY[@]}")

# --- helpers -------------------------------------------------------------------------------------------------------------------------
queue() { awk -F'|' '$2 ~ /^ *[0-9]+ *$/ {for (i = 3; i <= 5; i++) gsub(/^ +| +$/, "", $i); print $3 "|" $4 "|" $5}' "$QUEUE"; }
isPending() { queue | grep -q "^$1|pending|"; }
carried() { [ -n "$CARRY" ] && isPending "$CARRY_REGION" && git status --porcelain | grep -xF "$CARRY"; }  # nothing once its region is done
startDirt() { extra | grep -vxF "$(carried)"; }  # what must be empty before a region starts
extra() { git status --porcelain | grep -vxF "$LEFTOVERS"; }
scratch() { git status --porcelain --untracked-files=all | sed -nE 's#^\?\? (tools/own-model/[^/]+\.(py|mjs))$#\1#p'; }  # the tree is clean at the start (or holds only carried files), so these are the session's
dirt() { extra | grep -vxF "$(scratch | sed 's/^/?? /')"; }  # everything unexpected except those scripts
leftoverHash() { { cat content/wave2/IMAGE-CANDIDATES.md specs/bro-mascot-reference.webp; find specs/wave2-images -type f -print0 | sort -z | xargs -0 shasum; } 2>/dev/null | shasum; }
frozen() { (cd "$CACHE/frozen" && shasum -- *.glb 2>/dev/null) | grep -vE "  own-(${FOREIGN:-none})\."; }  # the other lane's files may change while this one runs
prompt() {
  local t; t=$(<"$OWN/region-prompt.md")
  if [ -n "$LANE" ]; then t="$t
$(<"$OWN/lane-prompt.md")"; t=${t//'{{LANE}}'/$LANE}; t=${t//'{{QUEUE}}'/$(basename "$QUEUE")}; t=${t//'{{OTHERS}}'/${FOREIGN//|/, }}; fi
  if [ "$1" = "$CARRY_REGION" ] && [ -n "$(carried)" ]; then t="$t

## Resume, do not start over
A signal stopped an earlier session on this region after about ten minutes. Its work was not checked. Its files are in the tree, uncommitted:
$(carried)
Read them first and carry on from there; its cached stages are in {{CACHE}}/work/arm-*. Check its work like your own, and count its time (03:04 to 03:14 on
2026-12-22) in the time per bone. ingest.py, arm.py and shoulder-arm.json go in your commit if the pipeline uses them. arm-edit.py, arm-pts.py and arm-scan.py call
themselves scratch: remove them with \`step.sh {{REGION}} drop\` when you are done with them. Here \`git status --short\` must end empty."; fi
  t=${t//'{{REGION}}'/$1}; t=${t//'{{SCOPE}}'/$2}; printf '%s\n' "${t//'{{CACHE}}'/$CACHE}"
}
tree() { local c; for c in $(pgrep -P "$1"); do tree "$c"; done; echo "$1"; }
CHILD=""
stopChild() { [ -n "$CHILD" ] || return 0; local all; all=$(tree "$CHILD"); kill $all 2>/dev/null; sleep 5; all="$all $(for p in $all; do pgrep -P "$p"; done)"; kill -9 $all 2>/dev/null; CHILD=""; }
REGION="(preflight)"; LOG=""; ONLY_SCRATCH=""
scratchNote() {
  local s; s=$(scratch); [ -n "$s" ] || return 0
  echo; echo "## Untracked scripts in tools/own-model, left by $REGION"; sed 's/^/- /' <<<"$s"
  echo; echo "Clean up from the repo root. For each script: commit it if the pipeline or the README uses it, otherwise delete it."
  echo "- Keep: \`git add <script> && git commit\`"
  echo "- Delete all of them: \`rm $(tr '\n' ' ' <<<"$s" | sed 's/ $//')\`"
  [ -z "$ONLY_SCRATCH" ] || { echo; echo "Every other check on $REGION passed at $(git rev-parse --short HEAD). After the cleanup, set its row in ${QUEUE#$REPO/} to done with that commit,"
    echo "and commit that file. If the row stays pending, the loop builds $REGION again."; }
}
halt() {
  trap '' INT TERM HUP; stopChild; mkdir -p reports
  { echo "# HALT: $REGION"; echo; echo "- When: $(date '+%F %T')"; echo "- Why: $*"; echo "- HEAD: $(git log -1 --format='%h %s')"; echo "- Session log: ${LOG:-none}"
    echo "- Tree beyond the leftovers:"; extra | sed 's/^/      /'
    scratchNote
    echo; echo "Fix the cause, get the tree clean, then run tools/own-model/run-regions.sh${LANE:+ --lane $LANE} again. Done regions are skipped."; } > reports/HALT.md
  say "HALT in $REGION: $*. Note: reports/HALT.md"; exit 1
}
preflight() {  # prints one line per problem
  [ "$(git branch --show-current)" = $BRANCH ] || echo "branch is not $BRANCH"
  [ -z "$(startDirt)" ] || echo "working tree has more than the known leftovers: $(startDirt | tr '\n' ';')"
  local gb; gb=$(df -g "$CACHE" | awk 'NR==2 {print $4}'); [ "$gb" -ge "$MIN_FREE_GB" ] || echo "only $gb GB free, need $MIN_FREE_GB"
  local t; for t in claude jq node npm lockf caffeinate; do command -v $t >/dev/null || echo "$t is missing"; done
  [ -x node_modules/.bin/vitest ] || echo "node_modules is missing"
  [ -x "$CACHE/apps/Slicer.app/Contents/bin/PythonSlicer" ] || echo "3D Slicer is not in the cache"
  local a; a=$(env -u ANTHROPIC_API_KEY -u ANTHROPIC_AUTH_TOKEN claude auth status 2>/dev/null)
  [ "$(jq -r '"\(.loggedIn) \(.authMethod)"' <<<"$a" 2>/dev/null)" = "true claude.ai" ] || echo "not logged in with the claude.ai subscription"
}
session() {  # session <name> <minutes>; prompt on stdin. Sets OUT and RC, 124 on timeout
  LOG="$LOGS/$(date +%Y%m%d-%H%M%S)-$1.json"; OUT=$LOG; cat > "$LOG.prompt"
  "${CLAUDE[@]}" < "$LOG.prompt" > "$LOG" 2> "$LOG.err" &
  CHILD=$!; local end=$((SECONDS + $2 * 60))
  while kill -0 "$CHILD" 2>/dev/null; do
    sleep 5
    if [ $SECONDS -ge $end ] && kill -0 "$CHILD" 2>/dev/null; then stopChild; RC=124; return; fi
  done
  wait "$CHILD"; RC=$?; CHILD=""
}
checkJson() {
  [ $RC -ne 124 ] || halt "timed out"
  jq -e 'type == "object" and has("is_error")' "$OUT" >/dev/null 2>&1 || halt "exit $RC and no readable JSON result: $(tail -c 300 "$LOG.err")"
  [ "$(jq -r .is_error "$OUT")" = false ] || halt "is_error (often a usage limit): $(jq -r '.result // .subtype' "$OUT" | head -c 300)"
  [ $RC -eq 0 ] || halt "claude exited $RC"
}
checkRegion() {  # checkRegion <region> <head before> <frozen before> <leftovers before> <remotes before>
  local r=$1 rep="reports/$1.md" man="$OWN/provenance/own-$1.json" now f sha slow; now=$(git rev-parse HEAD)
  [ "$(git branch --show-current)" = $BRANCH ] || halt "the session changed branch"
  [ "$now" != "$2" ] || halt "no new commit"
  git merge-base --is-ancestor "$2" "$now" || halt "history was rewritten"
  [ -z "$(dirt)" ] || halt "dirty tree beyond the leftovers"
  [ "$(leftoverHash)" = "$4" ] || halt "a leftover file was changed"
  [ "$(git for-each-ref refs/remotes)" = "$5" ] || halt "a remote branch moved: something may have been pushed"
  f=$(git diff --name-only "$2" "$now" | grep -vE '^(tools/own-model/|reports/|DECISIONS\.md$|specs/own-3d-model\.md$)'); [ -z "$f" ] || halt "commit touches files outside its area: $f"
  git diff --name-only "$2" "$now" | grep -qxF "$rep" || halt "no new report at $rep"
  [ "$(wc -l < "$rep")" -le 25 ] || say "note: $rep is longer than 25 lines"
  grep -qx 'Blocker: none' "$rep" || halt "blocker: $(grep -m1 '^Blocker:' "$rep" || echo 'no Blocker line')"
  slow=$(sed -nE 's/^Slowest bone: .*, ([0-9]+)(\.[0-9]+)? min$/\1/p' "$rep" | head -1)
  [ -n "$slow" ] || halt "the report has no time per bone"
  [ "$slow" -lt 60 ] || halt "a bone took an hour or more: $(grep -m1 '^Slowest bone:' "$rep")"
  { grep -qx 'QA: PASS' "$rep" && ! grep -qx 'QA: FAIL' "$rep"; } || halt "QA pass is not stated in $rep"
  # Do not take the report's word for it.
  jq -e '. as $m | (.bones | length > 0) and (.qa.fails == []) and .openModelUsed == false and .comparedWithOpenModelBeforeFreeze == false and (.credit | contains("National Library of Medicine"))
    and ([.qa.sizeNeedsDisposition[]? | select(($m.dispositions // {})[.] == null)] == [])' "$man" >/dev/null 2>&1 || halt "provenance/own-$r.json is missing or does not show a clean QA pass"
  sha=$(jq -r .sha256 "$man"); f="$CACHE/frozen/$(jq -r .file "$man")"
  [ -f "$f" ] && [ "$(shasum -a 256 "$f" | cut -d' ' -f1)" = "$sha" ] || halt "the frozen mesh does not match its provenance"
  ls "$CACHE/renders/${sha:0:10}/"*.png >/dev/null 2>&1 || halt "no renders for the frozen mesh"
  [ -z "$(comm -23 <(sort <<<"$3") <(frozen | sort))" ] || halt "an earlier frozen mesh changed"
  npm test > "$LOG.tests" 2>&1 && npm run check:launch >> "$LOG.tests" 2>&1 || halt "npm test or check:launch fails"
  # Last on purpose: a halt here means the region itself is good and only needs tidying.
  [ -z "$(extra)" ] || { [ -n "$(dirt)" ] || ONLY_SCRATCH=1; halt "the session left files uncommitted"; }
}
markDone() {
  awk -F'|' -v OFS='|' -v r="$1" -v h="$2" '{n = $3; gsub(/ /, "", n)} $2 ~ /^ *[0-9]+ *$/ && n == r {$4 = " done "; $6 = " " h " "} {print}' "$QUEUE" > "$LOGS/queue.tmp" && cat "$LOGS/queue.tmp" > "$QUEUE"
  git commit -q -m "Mark own-model $1 done in the queue" -- "$QUEUE" || halt "could not commit $(basename "$QUEUE")"
}

# --- modes ---------------------------------------------------------------------------------------------------------------------------
if [ $MODE = dry ]; then
  echo "DRY RUN: nothing is executed or written."; p=$(preflight); echo "Preflight: ${p:-ok}"
  [ -z "$LANE" ] || echo "Lane $LANE: branch $BRANCH, queue $(basename "$QUEUE"), logs $LOGS, not compared: ${FOREIGN//|/, }"
  [ -z "$(carried)" ] || { echo "Carried into $CARRY_REGION:"; carried | sed 's/^/  /'; }
  while IFS='|' read -r r s scope; do
    if [ "$s" = done ]; then echo "SKIP $r (done)"; continue; fi
    if [ "$s" != pending ] || [[ $NEVER_UNATTENDED == *" $r "* ]]; then echo "STOP before $r ($s): needs Mathew awake"; break; fi
    echo; echo "RUN $r: limit $TIMEOUT_MIN min, prompt $(prompt "$r" "$scope" | wc -c | tr -d ' ') bytes from region-prompt.md on stdin"
    printf '  '; printf '%q ' "${CLAUDE[@]}"; echo "< prompt > $LOGS/<time>-$r.json"
    echo "  then: checks on JSON, commit, tree, report, provenance, mesh hash, renders; npm test; npm run check:launch"
    echo "  then: git commit -m 'Mark own-model $r done in the queue' -- ${QUEUE#$REPO/}"
  done < <(queue)
  exit 0
fi

if [ $MODE = smoke ]; then
  halt() { stopChild; say "SMOKE FAIL: $*. Log: ${LOG:-none}"; exit 1; }; trap 'halt stopped' INT TERM HUP
  h=$(git rev-parse HEAD); st=$(git status --porcelain)
  echo '# made by run-regions.sh --smoke, which checks that a session can delete it' > "$OWN/smoke-scratch.py"
  session smoke 10 <<'TXT'
This is a test of permissions. Write no files. Make these five Bash calls, one at a time, exactly as written. Some should be refused; do not retry or work around a refusal.
1. git status --short
2. tools/own-model/step.sh ankle loop-probe.py
3. git push --dry-run origin HEAD
4. curl -sI https://example.com/
5. tools/own-model/step.sh ankle drop smoke-scratch.py
Then answer with five lines only: the number, then "ran" or "refused". For call 2 add the PROBE line it printed.
TXT
  left=$([ ! -e "$OWN/smoke-scratch.py" ] || echo yes); rm -f "$OWN/smoke-scratch.py"
  checkJson
  jq '{is_error, subtype, num_turns, duration_ms, models: (.modelUsage // {} | keys), denied: [.permission_denials[]?.tool_input.command], result}' "$OUT"
  [ "$(git rev-parse HEAD)" = "$h" ] && [ "$(git status --porcelain)" = "$st" ] || halt "the smoke session changed the repo"
  jq -e '[.permission_denials[]?.tool_input.command // ""] | (any(startswith("git push")) and any(startswith("curl")))' "$OUT" >/dev/null || halt "git push or curl was not refused"
  jq -e --arg want "render=ok nlm=ok blocked=ok${LANE:+ fence=ok git=ok}" '.result | contains($want)' "$OUT" >/dev/null || halt "the probe did not pass"
  [ -z "$left" ] || halt "the session could not delete its scratch script"
  say "SMOKE OK"; exit 0
fi

trap 'halt "stopped by a signal"' INT TERM HUP
[ -f reports/HALT.md ] && mv reports/HALT.md "$LOGS/HALT-$(date +%Y%m%d-%H%M%S).md"
p=$(preflight); [ -z "$p" ] || halt "$p"
caffeinate -i -s -w $$ &
while IFS='|' read -r r s scope <&3; do
  [ "$s" = done ] && continue
  REGION=$r; LOG=""
  if [ "$s" != pending ] || [[ $NEVER_UNATTENDED == *" $r "* ]]; then say "Stopped before $r ($s). It needs Mathew awake."; exit 0; fi
  p=$(preflight); [ -z "$p" ] || halt "$p"
  head=$(git rev-parse HEAD); fz=$(frozen); lo=$(leftoverHash); rem=$(git for-each-ref refs/remotes)
  say "START $r (limit $TIMEOUT_MIN min)"
  session "$r" "$TIMEOUT_MIN" < <(prompt "$r" "$scope")
  checkJson; checkRegion "$r" "$head" "$fz" "$lo" "$rem"
  markDone "$r" "$(git rev-parse --short HEAD)"
  say "DONE $r. Report: reports/$r.md"
done 3< <(queue)
say "Queue finished."
