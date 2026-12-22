#!/bin/bash
# One pipeline step for one region: tools/own-model/step.sh <region> <script.py|script.mjs> [args]
# The only way a headless region session may run Python or Node, so the permission rule stays one line. Scripts must sit in this folder.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
[[ ${1:-} =~ ^[a-z][a-z-]*$ ]] || { echo "bad region name: ${1:-none}" >&2; exit 2; }
[[ ${2:-} =~ ^[a-z][a-z0-9_-]*\.(py|mjs)$ && -f $2 && ! -L $2 ]] || { echo "no such script in tools/own-model: ${2:-none}" >&2; exit 2; }
export OWN_MODEL_REGION=$1
shift
case $1 in
  *.py) exec ./slicer-python.sh "$@" ;;
  *) exec node "$@" ;;
esac
