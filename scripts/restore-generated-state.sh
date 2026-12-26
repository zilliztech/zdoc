#!/usr/bin/env bash
set -euo pipefail

usage() {
  echo "Usage: $0 [--exact] [branch] | [--exact] --ref <git-ref-or-sha> [--except <managed-path[,managed-path...]>]" >&2
}

target_branch="dev"
target_ref=""
except_list=""
exact=false

positional=()
while (( "$#" )); do
  case "$1" in
    --exact)
      if [ "$exact" = true ]; then usage; exit 2; fi
      exact=true
      shift
      ;;
    --ref)
      if [ -n "$target_ref" ] || (( "$#" < 2 )) || [ -z "$2" ]; then usage; exit 2; fi
      target_ref="$2"
      shift 2
      ;;
    --except)
      if [ -n "$except_list" ] || (( "$#" < 2 )) || [ -z "$2" ]; then usage; exit 2; fi
      except_list="$2"
      shift 2
      ;;
    --*)
      usage
      exit 2
      ;;
    *)
      positional+=("$1")
      shift
      ;;
  esac
done

if (( "${#positional[@]}" > 1 )) || { [ -n "$target_ref" ] && (( "${#positional[@]}" )); }; then
  usage
  exit 2
fi
if (( "${#positional[@]}" == 1 )); then
  if [ -z "${positional[0]}" ] || [[ "${positional[0]}" == -* ]]; then
    usage
    exit 2
  fi
  target_branch="${positional[0]}"
fi
if [ "$exact" = true ] && [ -z "$target_ref" ] && (( "${#positional[@]}" == 0 )); then
  usage
  exit 2
fi

if [[ "${target_branch}${target_ref}" == *$'\n'* || "${target_branch}${target_ref}" == *$'\r'* ]]; then
  echo "[restore-generated-state] branch and ref values must not contain newlines" >&2
  usage
  exit 2
fi

if [ -z "${target_ref}" ]; then
  if [[ "${target_branch}" == *:* ]] || ! git check-ref-format --branch "${target_branch}" >/dev/null 2>&1; then
    echo "[restore-generated-state] invalid branch name: ${target_branch}" >&2
    usage
    exit 2
  fi
fi

repo_root="$(git rev-parse --show-toplevel)"
if [ "$(pwd -P)" != "$(cd "$repo_root" && pwd -P)" ]; then
  echo "[restore-generated-state] must run from the Git repository top-level" >&2
  exit 2
fi

if [ -n "${target_ref}" ]; then
  if [[ "${target_ref}" =~ ^[0-9a-f]{40}$ ]] && git cat-file -e "${target_ref}^{commit}" 2>/dev/null; then
    resolved_ref="${target_ref}"
  else
    git fetch --depth=1 origin -- "${target_ref}"
    resolved_ref="FETCH_HEAD"
  fi
else
  git fetch origin "${target_branch}" --depth=1
  resolved_ref="origin/${target_branch}"
fi

paths=(
  "docs"
  "docs-byoc"
  "reference"
  "i18n"
  "content/en"
  "content/zh-CN"
  "deploy/contracts/localization-inputs.inventory.json"
  ".translation-cache"
  "config/generated"
  "generated/en/sidebars/guides.sidebar.js"
  "generated/en/sidebars/guides-byoc.sidebar.js"
  "generated/en/sidebars/releases.sidebar.js"
  "generated/en/sidebars/python.sidebar.js"
  "generated/en/sidebars/java.sidebar.js"
  "generated/en/sidebars/node.sidebar.js"
  "generated/en/sidebars/go.sidebar.js"
  "generated/en/sidebars/cli.sidebar.js"
  "generated/en/sidebars/cpp.sidebar.js"
  "generated/en/sidebars/rust.sidebar.js"
  "generated/en/sidebars/restful.sidebar.js"
  "generated/en/sidebars/terraform.sidebar.js"
  "generated/en/sidebars/cloud-sdk.sidebar.js"
  "generated/en/manifests/reference.json"
  "generated/en/manifests/lark-revisions"
  "generated/en/manifests/cli-derivation.json"
  "generated/en/manifests/rest-derivation.json"
  "generated/en/manifests/terraform-derivation.json"
  "generated/en/manifests/cloud-sdk-derivation.json"
  "generated/ja-JP/manifests/cli-derivation.json"
  "generated/ja-JP/manifests/rest-derivation.json"
  "generated/ja-JP/manifests/terraform-derivation.json"
  "generated/ja-JP/manifests/cloud-sdk-derivation.json"
  "generated/zh-CN"
  "packages/docs-tooling/src/lark/meta/snapshots"
  "packages/docs-tooling/src/lark/meta/assembly"
  "packages/docs-tooling/src/lark/meta/reports"
)

# --except removes entries from the managed list: the paths are neither
# removed nor restored, so the workspace keeps whatever the checkout already
# holds. Translation lanes use this to keep target-side state (already
# published translations of other groups) on the target baseline instead of
# rewinding it to the source checkpoint; the fixed list above stays shared
# with the Fetch/verification lanes that restore it wholesale.
if [ -n "$except_list" ]; then
  if ! [[ "$except_list" =~ ^[^,]+(,[^,]+)*$ ]]; then
    echo "[restore-generated-state] --except must be non-empty comma-separated managed paths" >&2
    usage
    exit 2
  fi
  IFS=',' read -r -a excepted_paths <<< "$except_list"
  for excepted_path in "${excepted_paths[@]}"; do
    known=false
    for managed_path in "${paths[@]}"; do
      if [ "$managed_path" = "$excepted_path" ]; then known=true; fi
    done
    if [ "$known" = false ]; then
      echo "[restore-generated-state] --except path is not managed: ${excepted_path}" >&2
      usage
      exit 2
    fi
  done
  restored_paths=()
  for managed_path in "${paths[@]}"; do
    excepted=false
    for excepted_path in "${excepted_paths[@]}"; do
      if [ "$managed_path" = "$excepted_path" ]; then excepted=true; fi
    done
    if [ "$excepted" = false ]; then restored_paths+=("$managed_path"); fi
  done
  if [ "${#restored_paths[@]}" -eq 0 ]; then
    echo "[restore-generated-state] --except must not cover every managed path" >&2
    usage
    exit 2
  fi
  paths=("${restored_paths[@]}")
fi

for restore_path in "${paths[@]}"; do
  source_has_path=false
  if git ls-tree --name-only "${resolved_ref}" -- "${restore_path}" | grep -Fxq "${restore_path}"; then
    source_has_path=true
  fi

  if [ "$exact" = true ]; then
    rm -rf -- "$restore_path"
    if [ "$source_has_path" = true ] || git ls-files --error-unmatch -- "$restore_path" >/dev/null 2>&1; then
      git restore --source="${resolved_ref}" --staged --worktree -- "$restore_path"
    else
      echo "[restore-generated-state] ${restore_path} not found on ${resolved_ref}; skipping"
    fi
  elif [ "$source_has_path" = true ]; then
    git checkout "${resolved_ref}" -- "${restore_path}"
  else
    echo "[restore-generated-state] ${restore_path} not found on ${resolved_ref}; skipping"
  fi
done
