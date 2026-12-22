#!/bin/bash
# Runs a script with the Python bundled in 3D Slicer (numpy, scipy, VTK, SimpleITK), so no other package is needed.
# Slicer's own PythonSlicer launcher refuses to start on this Mac; this sets the same environment and skips it.
set -euo pipefail
CACHE="${OWN_MODEL_CACHE:-$HOME/Desktop/fracturely-own-model-cache}"
BIN="$CACHE/apps/Slicer.app/Contents/bin"
eval "$("$BIN/PythonSlicer" --launcher-show-set-environment-commands | grep -E '^declare -x "?(DYLD_LIBRARY_PATH|ITK_AUTOLOAD_PATH|PYTHONHOME|PYTHONPATH|PYTHONNOUSERSITE|PYTHONUTF8|SLICER_HOME)"?=')"
exec "$BIN/python-real" "$@"
