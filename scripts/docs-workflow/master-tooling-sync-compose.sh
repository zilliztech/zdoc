# Sourced before switching to dev so the reviewed controller composes both
# local candidates identically. Only the final branch is ever pushed.
compose_sync_candidate() {
  local short_sha
  local paths_file="$RUNNER_TEMP/sync-authoritative-paths"
  short_sha=${TOOLING_SHA:0:12}
  SYNC_BRANCH="${SYNC_BRANCH_PREFIX}/${short_sha}-${GITHUB_RUN_ID}-${GITHUB_RUN_ATTEMPT}"
  git switch --detach "$DEV_SHA"
  git switch -c "$SYNC_BRANCH"
  git merge --no-ff --no-commit "$TOOLING_SHA"
  # Master-authoritative files may have an older dev-side copy. Resolve
  # those paths explicitly to the exact reviewed master/tooling version
  # before candidate verification; ordinary dev-owned publication state
  # remains at the dev baseline.
  node -e 'const c = require("./deploy/contracts/master-tooling-sync.json")
    for (const p of c.masterAuthoritativePaths) process.stdout.write(p + "\0")' > "$paths_file"
  if [[ -s "$paths_file" ]]; then
    git --literal-pathspecs checkout "$TOOLING_SHA" --pathspec-from-file="$paths_file" --pathspec-file-nul
  fi
  git commit -m "chore(dev): sync master tooling ${short_sha}" \
    -m "Tooling-SHA: ${TOOLING_SHA}" \
    -m "Dev-Baseline-SHA: ${DEV_SHA}" \
    -m "Workflow-Run: ${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}"
  test "$(git show -s --format=%P HEAD)" = "$DEV_SHA $TOOLING_SHA"
}
