#!/bin/bash
# One pipeline step for one region: tools/own-model/step.sh <region> <script.py|script.mjs> [args]
#   tools/own-model/step.sh <region> drop <script> [script ...]   delete scratch scripts. Refuses anything git tracks or has staged.
# The only way a headless region session may run Python or Node, so the permission rule stays one line. Scripts must sit in this folder.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
[[ ${1:-} =~ ^[a-z][a-z-]*$ ]] || { echo "bad region name: ${1:-none}" >&2; exit 2; }
if [[ ${2:-} == drop ]]; then
  shift 2; [ $# -gt 0 ] || { echo "drop what?" >&2; exit 2; }
  for f in "$@"; do  # check them all before deleting any
    f=${f#tools/own-model/}
    [[ $f =~ ^[a-z][a-z0-9_-]*\.(py|mjs)$ && -f $f && ! -L $f ]] || { echo "no such script in tools/own-model: $f. Nothing deleted." >&2; exit 2; }
    tracked=$(git ls-files -- "$f")  # if git itself fails, set -e stops here
    [ -z "$tracked" ] || { echo "$f is tracked by git, so it is not scratch. Nothing deleted." >&2; exit 2; }
  done
  for f in "$@"; do rm -- "${f#tools/own-model/}"; echo "deleted ${f#tools/own-model/}"; done
  exit 0
fi
[[ ${2:-} =~ ^[a-z][a-z0-9_-]*\.(py|mjs)$ && -f $2 && ! -L $2 ]] || { echo "no such script in tools/own-model: ${2:-none}" >&2; exit 2; }
export OWN_MODEL_REGION=$1
shift
case $1 in
  *.py) exec ./slicer-python.sh "$@" ;;
  *) exec node "$@" ;;
esac
