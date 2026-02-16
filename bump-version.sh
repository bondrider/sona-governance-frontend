#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# SONA Sprint Tracker — Version Bump Script
# Syncs version between shared/version.ts and package.json
#
# Usage:
#   ./bump-version.sh patch   → 0.2.43 → 0.2.44
#   ./bump-version.sh minor   → 0.2.43 → 0.3.0
#   ./bump-version.sh major   → 0.2.43 → 1.0.0
#   ./bump-version.sh         → defaults to "patch"
#
# ST1-T32: CI/CD safety net for auto-versioning
# ─────────────────────────────────────────────────────────────

set -euo pipefail

BUMP_TYPE="${1:-patch}"
VERSION_FILE="shared/version.ts"
PACKAGE_FILE="package.json"

# ── Extract current version from version.ts ──────────────────
CURRENT_RAW=$(grep 'TRACKER_VERSION_TAG' "$VERSION_FILE" | sed 's/.*"\(.*\)".*/\1/' | sed 's/^v//' | sed 's/-alpha$//')
if [[ -z "$CURRENT_RAW" ]]; then
  echo "ERROR: Could not extract version from $VERSION_FILE"
  exit 1
fi

IFS='.' read -r MAJOR MINOR PATCH <<< "$CURRENT_RAW"

# ── Compute new version ──────────────────────────────────────
case "$BUMP_TYPE" in
  major)
    MAJOR=$((MAJOR + 1))
    MINOR=0
    PATCH=0
    ;;
  minor)
    MINOR=$((MINOR + 1))
    PATCH=0
    ;;
  patch)
    PATCH=$((PATCH + 1))
    ;;
  *)
    echo "ERROR: Invalid bump type '$BUMP_TYPE'. Use: major, minor, or patch"
    exit 1
    ;;
esac

NEW_VERSION="${MAJOR}.${MINOR}.${PATCH}"
NEW_TAG="v${NEW_VERSION}-alpha"
NEW_DISPLAY="V${NEW_VERSION}"
TODAY=$(date +%Y-%m-%d)

echo "Bumping version: $CURRENT_RAW → $NEW_VERSION ($BUMP_TYPE)"

# ── Update shared/version.ts ────────────────────────────────
sed -i "s/TRACKER_VERSION = \"V[0-9.]*\"/TRACKER_VERSION = \"${NEW_DISPLAY}\"/" "$VERSION_FILE"
sed -i "s/TRACKER_VERSION_DATE = \"[0-9-]*\"/TRACKER_VERSION_DATE = \"${TODAY}\"/" "$VERSION_FILE"
sed -i "s/TRACKER_VERSION_TAG = \"v[0-9.]*-alpha\"/TRACKER_VERSION_TAG = \"${NEW_TAG}\"/" "$VERSION_FILE"

# ── Update package.json ──────────────────────────────────────
# Use node for safe JSON manipulation
node -e "
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('${PACKAGE_FILE}', 'utf-8'));
pkg.version = '${NEW_VERSION}';
fs.writeFileSync('${PACKAGE_FILE}', JSON.stringify(pkg, null, 2) + '\\n');
"

echo "✓ Updated $VERSION_FILE → $NEW_DISPLAY ($NEW_TAG)"
echo "✓ Updated $PACKAGE_FILE → $NEW_VERSION"
echo ""
echo "New version: $NEW_DISPLAY"
