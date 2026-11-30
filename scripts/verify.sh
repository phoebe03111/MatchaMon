#!/usr/bin/env bash
# Verification gate for AI-assisted changes.
# Usage: ./scripts/verify.sh [--full] [--guards-only]
#   --full         also run `npm run build`
#   --guards-only  skip typecheck/lint/tests and run only the change guards
# Limits can be overridden: VERIFY_MAX_FILES (default 15), VERIFY_MAX_LINES (default 500)

set -uo pipefail
cd "$(dirname "$0")/.."

FULL=0
GUARDS_ONLY=0
for arg in "$@"; do
  case "$arg" in
    --full) FULL=1 ;;
    --guards-only) GUARDS_ONLY=1 ;;
    *) echo "Unknown option: $arg"; exit 2 ;;
  esac
done

MAX_FILES="${VERIFY_MAX_FILES:-15}"
MAX_LINES="${VERIFY_MAX_LINES:-500}"
FAILED=0
RESULTS=""

record() { RESULTS="${RESULTS}$1\n"; }
pass() { record "PASS  $1"; }
fail() { record "FAIL  $1"; FAILED=1; }
warn() { record "WARN  $1"; }

run_step() {
  local name="$1"; shift
  echo ""
  echo "==> $name"
  if "$@"; then pass "$name"; else fail "$name"; fi
}

# ---------- checks ----------
if [ "$GUARDS_ONLY" -eq 0 ]; then
  run_step "typecheck" npm run --silent typecheck
  run_step "lint" npm run --silent lint
  run_step "tests" npm test --silent
  if [ "$FULL" -eq 1 ]; then
    run_step "build" npm run --silent build
  fi
fi

# ---------- guards ----------
echo ""
echo "==> change guards"

TRACKED=$(git diff --name-only HEAD 2>/dev/null)
UNTRACKED=$(git ls-files --others --exclude-standard 2>/dev/null)
CHANGED=$(printf "%s\n%s\n" "$TRACKED" "$UNTRACKED" | sed '/^$/d' | sort -u)

# 1. Environment files must not be part of the change (.env.example is allowed).
ENV_HITS=$(printf "%s\n" "$CHANGED" | grep -E '(^|/)\.env' | grep -v '\.env\.example$' || true)
if [ -n "$ENV_HITS" ]; then
  fail "secrets guard: environment file in the change: $(echo "$ENV_HITS" | tr '\n' ' ')"
else
  pass "secrets guard: no environment files in the change"
fi

# 2. Added lines must not look like real credentials.
PATTERN='((PUSHOVER_APP_TOKEN|PUSHOVER_USER_KEY|MONITOR_SECRET|BROWSERLESS_API_TOKEN)[[:space:]]*[=:][[:space:]]*["'"'"']?[A-Za-z0-9_./+-]{12,})|(postgres(ql)?://[^[:space:]:]+:[^[:space:]@]+@)|(Bearer[[:space:]]+[A-Za-z0-9._-]{20,})'
LEAKS=$(git diff HEAD -U0 -- . ':!.env.example' ':!package-lock.json' 2>/dev/null | grep -E '^\+' | grep -vE '^\+\+\+' | grep -E "$PATTERN" || true)
for f in $UNTRACKED; do
  case "$f" in .env.example|package-lock.json) continue ;; esac
  if [ -f "$f" ]; then
    HIT=$(grep -EI "$PATTERN" "$f" 2>/dev/null | head -1 || true)
    [ -n "$HIT" ] && LEAKS="${LEAKS}${f}: [match hidden]\n"
  fi
done
if [ -n "$LEAKS" ]; then
  fail "secrets guard: added lines look like credentials (values hidden; inspect with git diff)"
else
  pass "secrets guard: no credential-like lines added"
fi

# 3. Scope guard: keep the change small and reviewable.
FILE_COUNT=$(printf "%s\n" "$CHANGED" | sed '/^$/d' | wc -l | tr -d ' ')
LINE_COUNT=$(git diff --numstat HEAD -- . ':!package-lock.json' 2>/dev/null | awk '{a+=$1; d+=$2} END {print a+d+0}')
if [ "$FILE_COUNT" -gt "$MAX_FILES" ] || [ "$LINE_COUNT" -gt "$MAX_LINES" ]; then
  fail "scope guard: $FILE_COUNT files, $LINE_COUNT changed lines (limits: $MAX_FILES files, $MAX_LINES lines)"
else
  pass "scope guard: $FILE_COUNT files, $LINE_COUNT changed lines"
fi

# 4. Schema changes need a migration.
if printf "%s\n" "$CHANGED" | grep -q '^src/db/schema\.ts$'; then
  if printf "%s\n" "$CHANGED" | grep -qE '^drizzle/.*\.sql$'; then
    pass "migration guard: schema change comes with a migration"
  else
    warn "migration guard: src/db/schema.ts changed but no new drizzle/*.sql file (run npm run db:generate)"
  fi
fi

# ---------- summary ----------
echo ""
echo "=============== verify summary ==============="
printf "%b" "$RESULTS"
echo "=============================================="
if [ "$FAILED" -eq 0 ]; then
  echo "RESULT: PASS"
  exit 0
else
  echo "RESULT: FAIL"
  exit 1
fi
