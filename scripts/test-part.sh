#!/bin/sh
# test-part.sh — run the specs for every id in one catalogue part file.
#
#   sh scripts/test-part.sh catalogue-part15.mjs --no-shots
#
# Handy while adding tools in batches: one call proves the batch, and only the
# ids in that part are asserted.
set -e
cd "$(dirname "$0")/.."
part="$1"
shift
ids=$(node -e "import('./data/$part').then(m=>console.log(m.CATALOGUE_RAW.map(r=>r[0]).join(',')))")
echo "ids: $(echo "$ids" | tr ',' '\n' | wc -l) from $part"
node tests/run.mjs --only="$ids" "$@"
