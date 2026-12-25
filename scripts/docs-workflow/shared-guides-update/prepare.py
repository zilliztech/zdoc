"""Prepare the single production Guides lock with the measured B2 coordinator."""
from datetime import datetime, timedelta, timezone
import hashlib
import json
import math
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import sys
import tempfile
import urllib.request
import urllib.parse
import zipfile
import io
import time

PAGE = "json-field-overview"
PAGE_ID = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
SUBJECT = {"kind": "guides-page", "group": "guides", "pageId": PAGE}
LOCK = f"shared-docs/guides/pages/{PAGE}/lock.yaml"
TRACK = "v3.0.x"


def valid_page(value):
    return isinstance(value, str) and 1 <= len(value) <= 128 and PAGE_ID.fullmatch(value) is not None


def page_subject(page_id):
    return {"kind": "guides-page", "group": "guides", "pageId": page_id}


def page_lock(page_id):
    return f"shared-docs/guides/pages/{page_id}/lock.yaml"
REPO_ID = 660446555
REPO = "zilliztech/zdoc"
SHA = re.compile(r"[0-9a-f]{40}")
DIGEST = re.compile(r"[0-9a-f]{64}")
CLEAN = {"LANG": "C", "LC_ALL": "C", "TZ": "UTC", "JITI_CACHE": "false",
         "PATH": "/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"}
PROFILE = Path("/Library/Preferences/OpenDirectory/Configurations/Search.plist")


class Hold(Exception):
    """A completed observation cannot authorize preparing this candidate."""

    def __init__(self, reason, diagnostic_codes=()):
        super().__init__(reason)
        self.diagnostic_codes = tuple(diagnostic_codes)


def require(condition, reason):
    if not condition:
        raise Hold(reason)


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def oid(value):
    return isinstance(value, str) and SHA.fullmatch(value) and value != "0" * 40


def read(path):
    return json.loads(path.read_bytes())


def write(path, value):
    path.write_text(json.dumps(value, indent=2) + "\n")


def output(key, value):
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf8") as stream:
        stream.write(f"{key}={value}\n")


def git(repo, *args, data=None):
    env = {**CLEAN, "GIT_CONFIG_NOSYSTEM": "1", "GIT_CONFIG_GLOBAL": "/dev/null",
           "GIT_TERMINAL_PROMPT": "0", "GIT_NO_REPLACE_OBJECTS": "1"}
    proc = subprocess.run(["/usr/bin/git", "-C", str(repo), *args], env=env, input=data,
                          capture_output=True, timeout=600)
    if proc.returncode:
        raise RuntimeError("Git failed during " + args[0])
    return proc.stdout


def rev(repo, ref):
    return git(repo, "rev-parse", "--verify", ref).decode().strip()


def profile_receipt():
    """Bind the active root-owned inode/bytes to the restricted helper's step receipt."""
    require(os.getuid() == os.geteuid() == 501, "WRONG_RUNNER_USER")
    flags = os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW
    with os.fdopen(os.open(os.environ["PROFILE_RECEIPT"], flags), "rb") as handle:
        require(stat.S_ISREG(os.fstat(handle.fileno()).st_mode), "PROFILE_RECEIPT_INVALID")
        raw = handle.read(4097)
    require(len(raw) <= 4096 and sha256(raw) == os.environ["PROFILE_SHA256"], "PROFILE_RECEIPT_INVALID")
    receipt = json.loads(raw)
    require(receipt["schemaVersion"] == 1 and receipt["result"] == "verified"
            and receipt["productionQualified"] is False, "PROFILE_UNVERIFIED")
    after = receipt["after"]
    with os.fdopen(os.open(PROFILE, flags), "rb") as handle:
        st = os.fstat(handle.fileno())
        require(stat.S_ISREG(st.st_mode) and st.st_uid == st.st_gid == 0 and st.st_nlink == 1
                and stat.S_IMODE(st.st_mode) == 0o644 and 0 < st.st_size <= 1024, "PROFILE_INODE_INVALID")
        raw = handle.read(1025)
        named = PROFILE.lstat()
        require((named.st_dev, named.st_ino, named.st_ctime_ns) == (st.st_dev, st.st_ino, st.st_ctime_ns)
                and (after["uid"], after["gid"], after["mode"], int(after["device"]), after["inode"], after["bytes"])
                == (0, 0, "0644", st.st_dev, str(st.st_ino), st.st_size)
                and len(raw) == st.st_size and sha256(raw) == after["sha256"], "PROFILE_DRIFT")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def metadata(path):
    request = urllib.request.Request(f"https://api.github.com/repos/{REPO}{path}", headers={
        "Accept": "application/vnd.github+json", "User-Agent": "zdoc-guides-preparation",
        "Authorization": "Bearer " + os.environ["GH_TOKEN"], "X-GitHub-Api-Version": "2022-11-28"})
    client = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
    with client.open(request, timeout=30) as response:
        raw = response.read(16 * 1024 * 1024 + 1)
    require(len(raw) <= 16 * 1024 * 1024, "METADATA_OVERSIZED")
    return json.loads(raw)


FETCH = 83360731
SYNC = 325883305
SYNC_JOB = "Merge exact master tooling into dev through a validated PR"
RESOLVE_STEP = "Resolve immutable master and dev identities"
PUBLISH_STEP = "Validate and publish Git Guides"
RETAIN_STEP = "Retain Git Guides publication evidence"
REQUESTED = 355332213
REQUESTED_RETIRED_AT = datetime(2026, 12, 19, 11, 10, 40, tzinfo=timezone.utc)
WORKFLOWS = {FETCH: "fetch-docs.yml", REQUESTED: "fetch-guides-requested.yml", SYNC: "sync-master-tooling-to-dev.yml"}


def positive(value):
    return type(value) is int and value > 0


def check_run(row, workflow):
    require(positive(row["id"]) and positive(row["run_attempt"]) and oid(row["head_sha"])
            and row["workflow_id"] == workflow and row["path"] == ".github/workflows/" + WORKFLOWS[workflow]
            and row["repository"]["id"] == row["head_repository"]["id"] == REPO_ID
            and row["head_branch"] == "master", "SCHEDULED_FETCH_UNAVAILABLE")
    if workflow == SYNC and row["event"] != "workflow_dispatch":
        require(row["event"] in ("push", "schedule") and row["run_attempt"] == 1
                and positive(row.get("actor", {}).get("id"))
                and row["actor"]["id"] == row.get("triggering_actor", {}).get("id"), "GIT_PUBLICATION_UNPROVEN")


def attempt_jobs(get, run):
    jobs = {}
    total = None
    for page in range(1, 21):
        data = get(f"/actions/runs/{run['id']}/attempts/{run['run_attempt']}/jobs?per_page=100&page={page}")
        count, rows = data["total_count"], data["jobs"]
        require(positive(count) and count <= 2000 and (total is None or total == count)
                and type(rows) is list and len(rows) == min(100, count - len(jobs)), "FETCH_JOBS_INCOMPLETE")
        total = count
        for job in rows:
            require(positive(job["id"]) and job["id"] not in jobs and job["run_id"] == run["id"]
                    and job["run_attempt"] == run["run_attempt"] and job["head_sha"] == run["head_sha"]
                    and type(job["name"]) is str and job["status"] == "completed", "FETCH_JOBS_INCOMPLETE")
            jobs[job["id"]] = job
        if len(jobs) == total:
            return list(jobs.values())
    raise Hold("FETCH_JOBS_INCOMPLETE")


def sync_steps(job):
    require(job["name"] == SYNC_JOB and job["conclusion"] == "success" and type(job["steps"]) is list,
            "GIT_PUBLICATION_UNPROVEN")
    steps = {}
    for step in job["steps"]:
        if step["name"] in (RESOLVE_STEP, PUBLISH_STEP, RETAIN_STEP):
            require(step["name"] not in steps, "GIT_PUBLICATION_UNPROVEN")
            steps[step["name"]] = step
    if PUBLISH_STEP not in steps and RETAIN_STEP not in steps:
        # Before the publisher existed, sync only resolved and merged tooling.
        require(steps.get(RESOLVE_STEP, {}).get("conclusion") == "success", "GIT_PUBLICATION_UNPROVEN")
        return None
    publish, retain = steps.get(PUBLISH_STEP), steps.get(RETAIN_STEP)
    require(publish and retain and publish["conclusion"] in ("skipped", "success"), "GIT_PUBLICATION_UNPROVEN")
    if retain["conclusion"] == "skipped":
        return None
    require(publish["conclusion"] == retain["conclusion"] == "success", "GIT_PUBLICATION_UNPROVEN")
    return publish, retain


# This is a closed signature of a manual Fetch rejected at selection.
# No producers or writers ran. Only setup, cleanup and terminal reporting
# may have executed. Unknown workflow shapes need a new observation.
REJECTED_FETCH_SKIPPED = {
    "finalize_card_fallback",
    "monitor_docs_progress",
    "produce_${{ matrix.group }}",
    "produce_guides",
    "produce_guides_sources",
    "produce_zh_guides",
    "produce_zh_guides_sources",
    "publish_cli_zh-CN",
    "publish_cloud-sdk_zh-CN",
    "publish_ready",
    "publish_rest_zh-CN",
    "publish_terraform_zh-CN",
    "reconcile_reference_state",
    "record_pending_reconciliation",
    "render_guides_tables / ${{ matrix.target_name }} / ${{ matrix.table_name }}",
    "render_zh_guides_tables / ${{ matrix.target_name }} / ${{ matrix.table_name }}",
    "verify",
}
REJECTED_FETCH_STEPS = {
    "prepare": [
        (1, "Set up job", "success"),
        (2, "Run actions/checkout@v5", "success"),
        (3, "Resolve immutable refs and selection", "failure"),
        (4, "Run pnpm/action-setup@v5", "skipped"),
        (5, "Run actions/setup-node@v5", "skipped"),
        (6, "Run pnpm install --frozen-lockfile", "skipped"),
        (7, "Compute selected SDK reference producer matrix", "skipped"),
        (8, "Validate selected publication groups", "skipped"),
        (9, "Detect whether the selected groups yield translation units", "skipped"),
        (10, "Verify publication readiness", "skipped"),
        (11, "Verify immutable target localization inventory", "skipped"),
        (12, "Create immutable Fetch publication selection", "skipped"),
        (13, "Qualify exact manual Guides dispatch inputs", "skipped"),
        (14, "Upload immutable Fetch publication selection", "skipped"),
        (15, "Create progress card", "skipped"),
        (30, "Post Run actions/checkout@v5", "success"),
        (31, "Complete job", "success"),
    ],
    "aggregate": [
        (1, "Set up job", "success"),
        (2, "Run actions/checkout@v5", "success"),
        (3, "Run pnpm/action-setup@v5", "success"),
        (4, "Run actions/setup-node@v5", "success"),
        (5, "Run pnpm install --frozen-lockfile", "success"),
        (6, "Download immutable Fetch publication selection", "success"),
        (7, "Download immutable Fetch publication results", "success"),
        (8, "Aggregate terminal source results", "failure"),
        (9, "Download current English Guides reports", "skipped"),
        (10, "Download current Chinese Guides reports", "skipped"),
        (11, "Resolve exact Guides report artifact links", "success"),
        (12, "Collect card report summaries", "success"),
        (13, "Create final card report artifact", "success"),
        (14, "Upload final card report artifact", "success"),
        (15, "Fail unsuccessful workflow", "skipped"),
        (28, "Post Run actions/setup-node@v5", "skipped"),
        (29, "Post Run pnpm/action-setup@v5", "success"),
        (30, "Post Run actions/checkout@v5", "success"),
        (31, "Complete job", "success"),
    ],
}


def check_rejected_manual_fetch(get, run):
    reason = "SCHEDULED_FETCH_UNAVAILABLE"
    require(all(isinstance(run.get(key), dict) and positive(run[key].get("id"))
                for key in ("actor", "triggering_actor", "head_repository")), reason)
    check_run(run, FETCH)
    require(run["event"] == "workflow_dispatch" and run["run_attempt"] == 1
            and run["status"] == "completed" and run["conclusion"] == "failure"
            and run["actor"]["id"] == run["triggering_actor"]["id"], reason)
    jobs = attempt_jobs(get, run)
    names = REJECTED_FETCH_SKIPPED | REJECTED_FETCH_STEPS.keys()
    require(len(jobs) == len(names) and {job["name"] for job in jobs} == names, reason)
    for job in jobs:
        require(positive(job["run_id"]) and positive(job["run_attempt"])
                and job.get("head_branch") == "master" and type(job.get("steps")) is list, reason)
        if job["name"] in REJECTED_FETCH_SKIPPED:
            require(job.get("conclusion") == "skipped" and not job["steps"], reason)
            continue
        require(job.get("conclusion") == "failure"
                and all(type(step) is dict and positive(step.get("number")) and step.get("status") == "completed"
                        for step in job["steps"])
                and [(step["number"], step.get("name"), step.get("conclusion")) for step in job["steps"]]
                == REJECTED_FETCH_STEPS[job["name"]], reason)


def publication_job(get, run):
    # Never bypass an unknown, failed or partial attempt to reach an older green run.
    check_run(run, run["workflow_id"])
    if run["workflow_id"] == SYNC and run["event"] == "workflow_dispatch":
        return None
    require(run["status"] == "completed" and run["conclusion"] == "success", "SCHEDULED_FETCH_UNAVAILABLE")
    jobs = attempt_jobs(get, run)
    if run["workflow_id"] == SYNC:
        require(len(jobs) == 1, "GIT_PUBLICATION_UNPROVEN")
        return jobs[0] if sync_steps(jobs[0]) else None
    guides = [job for job in jobs if re.match(r"^(produce_guides_sources|produce_guides|render_guides_tables)(?:\s|$)", job["name"])]
    if (run["run_attempt"] == 1 and all(job["conclusion"] == "skipped" for job in guides)
            and {"produce_guides_sources", "produce_guides"} <= {job["name"] for job in guides}):
        return None
    scans = [job for job in guides if job["name"] == "produce_guides_sources / fetch"]
    require(len(scans) == 1 and scans[0]["conclusion"] == "success", "SOURCE_JOB_DRIFT")
    return scans[0]


def skipped_publications(rows, selected_id, selected_artifacts):
    require(type(rows) is list and 1 <= len(rows) <= 20, "GIT_SKIP_INVALID")
    skipped = {}
    artifacts = set(selected_artifacts)
    for row in rows:
        require(type(row) is dict and set(row) == {"runId", "headSha", "event", "actorId", "artifact"},
                "GIT_SKIP_INVALID")
        run_id, ref = row["runId"], row["artifact"]
        require(positive(run_id) and run_id != selected_id and run_id not in skipped
                and oid(row["headSha"]) and row["event"] in ("push", "schedule") and positive(row["actorId"])
                and type(ref) is dict and set(ref) == {"id", "name", "sha256", "bytes"}
                and positive(ref["id"]) and ref["id"] not in artifacts and positive(ref["bytes"])
                and ref["bytes"] <= 1024**2 and ref["name"] == f"guides-git-publication-{run_id}-1"
                and type(ref["sha256"]) is str and DIGEST.fullmatch(ref["sha256"]), "GIT_SKIP_INVALID")
        skipped[run_id] = row
        artifacts.add(ref["id"])
    return skipped


def git_window(job):
    steps = sync_steps(job)
    require(steps, "SOURCE_JOB_DRIFT")
    scan, upload = steps
    require(instant(scan["started_at"]) <= instant(scan["completed_at"]) <= instant(upload["started_at"])
            <= instant(upload["completed_at"]), "SCAN_TIME_DRIFT")
    return scan, upload


def recheck_skip(get, run, job, skipped):
    # Only prepare can create this binding, after verifying the v1 archive and
    # comparing English Git objects. The writer rechecks the immutable evidence.
    require(job and run["workflow_id"] == SYNC and skipped["runId"] == run["id"]
            and skipped["headSha"] == run["head_sha"] and skipped["event"] == run["event"]
            and skipped["actorId"] == run["actor"]["id"], "GIT_SKIP_DRIFT")
    _, upload = git_window(job)
    ref = skipped["artifact"]
    actual = artifact(get, run, ref["id"], ref["name"], ref["sha256"], 1024**2, upload)
    require(actual["bytes"] == ref["bytes"], "GIT_SKIP_DRIFT")


def inspect_publication(root, tool, node, dev, run):
    command = [node, "scripts/docs-workflow/shared-guides-update/english-publication.mjs",
               str((root / "dev.git").resolve()), dev, str(run["id"])]
    result = subprocess.run(command, cwd=tool, env={**CLEAN, "GH_TOKEN": os.environ["GH_TOKEN"]},
                            capture_output=True, timeout=180)
    require(result.returncode == 0 and len(result.stdout) <= 4096, "GIT_PUBLICATION_UNPROVEN")
    value = batch_parse(result.stdout, canonical=False)
    require(type(value) is dict and set(value) == {"skip"}, "GIT_PUBLICATION_UNPROVEN")
    if value["skip"] is not None:
        skipped_publications([value["skip"]], None, ())
    return value["skip"]


def recent_publishers(get):
    # Keep the same bounded sync lookup as the batch preview. The pilot's
    # Fetch timeline remains schedule-only. Never fall back across a gap.
    ids = set()

    def read(workflow, page=1, expected_total=None, ceiling=None):
        filters = "event=schedule&" if workflow == FETCH else ""
        suffix = f"&page={page}" if page > 1 else ""
        data = get(f"/actions/workflows/{WORKFLOWS[workflow]}/runs?{filters}branch=master&per_page=20{suffix}")
        rows, total = data["workflow_runs"], data["total_count"]
        offset = (page - 1) * 20
        require(type(rows) is list and type(total) is int and total >= offset and len(rows) == min(20, total - offset)
                and (expected_total is None or expected_total == total), "FETCH_INVENTORY_INCOMPLETE")
        for run in rows:
            require(positive(run["id"]) and run["id"] not in ids and run["workflow_id"] == workflow
                    and run["path"] == ".github/workflows/" + WORKFLOWS[workflow]
                    and (ceiling is None or instant(run["updated_at"]) <= ceiling), "FETCH_INVENTORY_AMBIGUOUS")
            ids.add(run["id"])
            if workflow == SYNC and run["event"] == "workflow_dispatch":
                continue
            require(workflow == SYNC or run["event"] == "schedule", "SCHEDULED_FETCH_UNAVAILABLE")
            require(run["status"] == "completed", "FETCH_SUPERSEDED")
        return rows, total

    pending, _ = read(FETCH)
    total = ceiling = None
    for page in range(1, 6):
        rows, total = read(SYNC, page, total, ceiling)
        more = total > page * 20
        ceiling = min(instant(r["updated_at"]) for r in rows) if more else None
        recent = sorted(pending + rows, key=lambda r: instant(r["updated_at"]), reverse=True)
        pending = []
        for run in recent:
            if run["workflow_id"] == SYNC:
                if run["event"] != "workflow_dispatch":
                    yield run
            elif more and instant(run["updated_at"]) < ceiling:
                pending.append(run)
            else:
                yield run
        if not more:
            return
    raise Hold("FETCH_INVENTORY_INCOMPLETE")


def select_fetch(get, expected_job=None, *, inspect=None, skipped=None):
    # The full history is rechecked before every write.
    pending = dict(skipped or {})
    for run in recent_publishers(get):
        job = publication_job(get, run)
        if not job:
            continue
        if run["workflow_id"] == SYNC:
            proof = inspect(run) if inspect else pending.pop(run["id"], None)
            if proof is not None:
                recheck_skip(get, run, job, proof)
                continue
        require(not pending, "GIT_SKIP_DRIFT")
        require(expected_job is None or job["id"] == expected_job, "SOURCE_JOB_DRIFT")
        return run
    raise Hold("SCHEDULED_FETCH_MISSING")


def artifact(get, run, artifact_id, name, digest, maximum, upload=None):
    require(type(artifact_id) is int and artifact_id > 0 and DIGEST.fullmatch(digest), "ARTIFACT_ID_INVALID")
    if upload:
        # Bind both the ID and the unique name, including on the writer's second look.
        data = get(f"/actions/runs/{run['id']}/artifacts?name={name}&per_page=100")
        require(data["total_count"] == len(data["artifacts"]) == 1, "ARTIFACT_DRIFT")
        item = data["artifacts"][0]
    else:
        item = get(f"/actions/artifacts/{artifact_id}")
    owner = item["workflow_run"]
    require(item["id"] == artifact_id and item["name"] == name and item["expired"] is False
            and item["digest"] == "sha256:" + digest and type(item["size_in_bytes"]) is int
            and 0 < item["size_in_bytes"] <= maximum and owner["id"] == run["id"]
            and owner["head_sha"] == run["head_sha"] and owner["head_branch"] == "master"
            and owner["repository_id"] == owner["head_repository_id"] == REPO_ID, "ARTIFACT_DRIFT")
    if upload:
        require(instant(upload["started_at"]) <= instant(item["created_at"]) < instant(upload["completed_at"]) + timedelta(seconds=1),
                "ARTIFACT_DRIFT")
    return {"id": artifact_id, "bytes": item["size_in_bytes"], "sha256": digest}


def instant(value):
    result = datetime.fromisoformat(value.replace("Z", "+00:00"))
    require(result.tzinfo is not None, "FETCH_TIME_INVALID")
    return result


def dispatch_time(value):
    require(isinstance(value, str) and re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z", value, re.ASCII),
            "FETCH_TIME_INVALID")
    try:
        return instant(value)
    except ValueError as error:
        raise Hold("FETCH_TIME_INVALID") from error


def check_requested_history(get, observed, start, manual_fetches, rejected):
    """Mirror checkRequestedHistory. The retired lane accepted only workflow_dispatch."""
    ids = set()
    today = start.astimezone(timezone.utc).date()
    # Inclusive UTC dates, ending in an open interval for new dispatches.
    for days in range(70, 0, -7):
        first = today - timedelta(days=days)
        last = first + timedelta(days=6) if days > 7 else None
        dates = f"{first}..{last}" if last else f"%3E%3D{first}"
        total = None
        for page in range(1, 11):
            data = get(f"/actions/runs?event=workflow_dispatch&created={dates}"
                       f"&per_page=100&page={page}&exclude_pull_requests=true")
            require(isinstance(data, dict), "FETCH_INVENTORY_INCOMPLETE")
            count, rows = data.get("total_count"), data.get("workflow_runs")
            require(type(count) is int and 0 <= count < 1000 and (total is None or total == count)
                    and type(rows) is list and len(rows) == min(100, count - 100 * (page - 1)),
                    "FETCH_INVENTORY_INCOMPLETE")
            total = count
            for row in rows:
                require(isinstance(row, dict) and all(positive(row.get(key)) and row[key] <= 2**53 - 1
                                                     for key in ("id", "workflow_id", "run_attempt"))
                        and row["id"] not in ids
                        and isinstance(row.get("repository"), dict) and row["repository"].get("id") == REPO_ID
                        and row["repository"].get("full_name") == REPO and row.get("event") == "workflow_dispatch"
                        and isinstance(row.get("path"), str)
                        and re.fullmatch(r"\.github/workflows/[\w.-]+\.ya?ml", row["path"], re.ASCII),
                        "FETCH_INVENTORY_AMBIGUOUS")
                ids.add(row["id"])
                created, updated = dispatch_time(row.get("created_at")), dispatch_time(row.get("updated_at"))
                require(created <= updated and first <= created.date() and (not last or created.date() <= last),
                        "FETCH_TIME_INVALID")
                if row["id"] == observed["id"]:
                    require(observed["event"] == "workflow_dispatch" and row.get("status") == "completed"
                            and row.get("conclusion") == "success"
                            and all(row.get(key) == observed[key] for key in
                                    ("workflow_id", "run_attempt", "head_sha", "path", "head_branch")), "FETCH_ATTEMPT_DRIFT")
                requested = row["workflow_id"] == REQUESTED
                require(requested == (row["path"] == ".github/workflows/" + WORKFLOWS[REQUESTED]),
                        "FETCH_INVENTORY_AMBIGUOUS")
                if requested:
                    require(row.get("status") == "completed" and updated < start, "FETCH_SUPERSEDED")
                # Do not reuse a non-Guides decision if a manual Fetch started
                # or changed between the workflow and repository inventories.
                fetch = row["workflow_id"] == FETCH
                require(fetch == (row["path"] == ".github/workflows/" + WORKFLOWS[FETCH]), "FETCH_INVENTORY_AMBIGUOUS")
                if fetch:
                    prior = manual_fetches.pop(row["id"], None)
                    require(prior and all(prior.get(key) == row.get(key) for key in (
                        "run_attempt", "path", "head_branch", "head_sha", "status", "conclusion", "created_at", "updated_at"))
                        and (prior.get("actor") or {}).get("id") == (row.get("actor") or {}).get("id"), "FETCH_ATTEMPT_DRIFT")
                    if row["id"] in rejected:
                        require(all(isinstance(row.get(key), dict) and positive(row[key].get("id"))
                                    and row[key]["id"] == prior[key]["id"]
                                    for key in ("actor", "triggering_actor", "head_repository")), "FETCH_ATTEMPT_DRIFT")
            if page * 100 >= count:
                break
    require(not manual_fetches and (observed["event"] != "workflow_dispatch" or observed["id"] in ids),
            "FETCH_INVENTORY_INCOMPLETE")


def check_histories(get, run, start, skipped=None):
    pending = dict(skipped or {})
    manual_fetches = {}
    rejected = set()
    matched = False
    checked = 0
    for workflow, filename in WORKFLOWS.items():
        # Keep sealed pre-retirement observations on their original request sequence.
        if workflow == REQUESTED and start >= REQUESTED_RETIRED_AT:
            check_requested_history(get, run, start, manual_fetches, rejected)
            continue
        # Fetch reruns count for 70 days. Sync can only publish on attempt 1,
        # so one full workflow lifetime covers it without GitHub's 1000-run cap.
        earliest = (start - timedelta(days=35 if workflow == SYNC else 70)).date().isoformat()
        ids = set()
        total = None
        for page in range(1, 11):
            data = get(f"/actions/workflows/{filename}/runs?created=%3E%3D{earliest}&per_page=100&page={page}")
            count, rows = data["total_count"], data["workflow_runs"]
            require(type(count) is int and 0 <= count < 1000 and (total is None or total == count)
                    and type(rows) is list and len(rows) == min(100, count - len(ids)), "FETCH_INVENTORY_INCOMPLETE")
            total = count
            for row in rows:
                require(positive(row["id"]) and row["id"] not in ids
                        and row["repository"]["id"] == REPO_ID and row["workflow_id"] == workflow,
                        "FETCH_INVENTORY_AMBIGUOUS")
                ids.add(row["id"])
                updated = instant(row["updated_at"])
                if workflow == FETCH and start >= REQUESTED_RETIRED_AT and row.get("event") == "workflow_dispatch":
                    manual_fetches[row["id"]] = row
                if row["id"] == run["id"]:
                    check_run(row, workflow)
                    require(not matched and workflow == run["workflow_id"] and row["run_attempt"] == run["run_attempt"]
                            and row["head_sha"] == run["head_sha"] and row["status"] == "completed"
                            and row["event"] == run["event"] and row["conclusion"] == "success"
                            and (workflow != SYNC or row["actor"]["id"] == run["actor"]["id"]), "FETCH_ATTEMPT_DRIFT")
                    matched = True
                elif row["id"] in pending:
                    require(workflow == SYNC and updated >= start, "GIT_SKIP_DRIFT")
                    recheck_skip(get, row, publication_job(get, row), pending.pop(row["id"]))
                elif row["status"] != "completed" or updated >= start:
                    if workflow == FETCH:
                        checked += 1
                    require(workflow in (SYNC, FETCH) and checked <= 20
                            and (workflow == SYNC or row["status"] == "completed"), "FETCH_SUPERSEDED")
                    if (run["workflow_id"] == SYNC and start >= REQUESTED_RETIRED_AT and workflow == FETCH
                            and row.get("event") == "workflow_dispatch" and row.get("conclusion") == "failure"):
                        # History only. Never select a failed run as publication evidence.
                        check_rejected_manual_fetch(get, row)
                        rejected.add(row["id"])
                    else:
                        require(publication_job(get, row) is None, "FETCH_SUPERSEDED")
            if len(ids) == count:
                break
        require(len(ids) == total, "FETCH_INVENTORY_INCOMPLETE")
    require(not pending, "GIT_SKIP_DRIFT")
    require(matched, "FETCH_NOT_IN_INVENTORY")


def publication_zips(run):
    run_id, attempt = run["id"], run["run_attempt"]
    if run["workflow_id"] == SYNC:
        return (("publicationZip", f"guides-git-publication-{run_id}-{attempt}", 1024**2),)
    return (("sourceZip", f"guides-sources-en-{run_id}", 256 * 1024**2),
            ("publicationZip", f"publication-results-fetch-{run_id}-{attempt}", 1024**2))


def fetch_scan(job):
    # The pre-upstream synthesis is not the final scan. The other control plane
    # may be absent on older runs, or explicitly skipped on current runs.
    scan_names = ("Synthesize Git TOC Guides fetch inputs", "Fetch shared guides sources")
    steps = [s for s in job["steps"] if s["name"] in scan_names]
    successful = [s for s in steps if s.get("conclusion") == "success"]
    require(len(successful) == 1 and len({s["name"] for s in steps}) == len(steps)
            and all(s.get("conclusion") in ("success", "skipped") for s in steps),
            "SCAN_TIME_DRIFT")
    return successful[0]


def verify_fetch(record, get, now):
    method = record.get("producerAuthentication")
    require(not (isinstance(method, dict) and method.get("kind") == "fetch-producer-profile-v2")
            and not ("producerAuthentication" in record and "producerInventorySha256" in record)
            and record.get("kind") not in ("guides-batch-collection-index-v1", "guides-batch-qualification-v1"),
            "BATCH_WRITER_INPUT_REJECTED")
    skipped = {}
    if "skipped" in record:
        skipped = skipped_publications(record["skipped"], record["fetchRun"],
                                       (record["sourceZip"]["id"], record["publicationZip"]["id"]))
    run = select_fetch(get, record["sourceJob"], skipped=skipped)
    run_id, attempt = run["id"], run["run_attempt"]
    git_publication = run["workflow_id"] == SYNC
    require(valid_page(record.get("page")) and record["status"] == "prepared"
            and (record["fetchRun"], record["fetchAttempt"]) == (run_id, attempt), "FETCH_SUPERSEDED")
    if git_publication or skipped:
        master = get("/branches/master")
        require(master.get("name") == "master" and master.get("protected") is True, "GIT_PUBLICATION_UNPROVEN")
    if git_publication:
        require(record.get("workflowHeadSha") == run["head_sha"] and oid(record["fetchProducer"])
                and record.get("workflowEvent") == run["event"] and record.get("workflowActor") == run["actor"]["id"]
                and record["sourceZip"] == record["publicationZip"] and oid(record.get("publicationResultSha"))
                and isinstance(method, dict) and set(method) == {"kind", "trustedTools", "producer", "profileSha256"}
                and method.get("kind") == "fetch-producer-profile-v1" and oid(record.get("master"))
                and method.get("producer") == record["fetchProducer"] and method.get("trustedTools") == record["master"]
                and isinstance(method.get("profileSha256"), str) and DIGEST.fullmatch(method["profileSha256"]),
                "GIT_PUBLICATION_UNPROVEN")
    else:
        require("workflowHeadSha" not in record and record["fetchProducer"] == run["head_sha"], "FETCH_SUPERSEDED")
    job_id = record["sourceJob"]
    require(positive(job_id), "INVALID_SOURCE_JOB")
    job = get(f"/actions/jobs/{job_id}")
    name = SYNC_JOB if git_publication else "produce_guides_sources / fetch"
    require((job["id"], job["run_id"], job["run_attempt"], job["head_sha"], job["name"], job["status"], job["conclusion"])
            == (job_id, run_id, attempt, run["head_sha"], name, "completed", "success"), "SOURCE_JOB_DRIFT")
    upload = None
    if git_publication:
        scan, upload = git_window(job)
    else:
        scan = fetch_scan(job)
    started_at = scan.get("started_at")
    require(isinstance(started_at, str) and isinstance(record.get("scanStart"), str), "SCAN_TIME_DRIFT")
    start = instant(record["scanStart"])
    require(instant(started_at) == start, "SCAN_TIME_DRIFT")
    require(now - timedelta(hours=36) <= start <= now + timedelta(minutes=5), "FETCH_OBSERVATION_EXPIRED")
    for key, name, limit in publication_zips(run):
        previous = record[key]
        require(artifact(get, run, previous["id"], name, previous["sha256"], limit, upload) == previous,
                "ARTIFACT_DRIFT")
    check_histories(get, run, start, skipped)


def lock_bytes(current, next_sha):
    return f"schema_version: 1\ncurrent: {current}\nnext: {next_sha}\n".encode()


def discovery_pins(discovery, expected_page=None, expected_source_sha=None):
    target_page = expected_page if expected_page else PAGE
    require(valid_page(target_page), "DISCOVERY_INPUT_INVALID")
    if expected_source_sha:
        require(oid(expected_source_sha), "DISCOVERY_INPUT_INVALID")
    target_matches = (
        discovery.get("sourceTarget") == expected_source_sha
        if expected_source_sha
        else discovery.get("sourceTarget") == discovery.get("sourceHead")
    )
    require(discovery["status"] == "candidate" and discovery["page"] == target_page and discovery["sourceTrack"] == TRACK
            and all(oid(discovery[key]) for key in ("master", "dev", "sourceHead", "sourceTarget", "current", "next"))
            and target_matches and discovery["sourceTarget"] != discovery["next"],
            "DISCOVERY_INPUT_INVALID")
    return {"page": target_page, "master": discovery["master"], "dev": discovery["dev"], "source": discovery["sourceTarget"],
            "sourceTrackHead": discovery["sourceHead"], "current": discovery["current"], "next": discovery["next"]}


def setup_dev(root, tool, pins):
    page_id = pins.get("page", PAGE)
    require(valid_page(page_id), "DISCOVERY_INPUT_INVALID")
    lock_path = page_lock(page_id)
    require(pins["master"] == os.environ["GITHUB_SHA"] == rev(tool, "HEAD")
            and git(tool, "show", pins["master"] + ":" + lock_path) == lock_bytes(pins["current"], pins["next"]),
            "TOOLING_OR_LOCK_DRIFT")
    git(root, "clone", "-q", "--bare", "--single-branch", "--no-tags", "--branch", "dev",
        "https://github.com/zilliztech/zdoc.git", "dev.git")
    require(rev(root / "dev.git", "HEAD") == pins["dev"], "DISCOVERED_TIP_MOVED")


def setup(root, tool, pins, fetch):
    subject = page_subject(pins["page"])
    git(root, "clone", "-q", "--bare", "--single-branch", "--no-tags", "--branch", TRACK,
        "https://github.com/milvus-io/milvus-docs.git", "source.git")
    require(rev(root / "source.git", "HEAD") == pins["sourceTrackHead"], "DISCOVERED_TIP_MOVED")
    if pins["source"] != pins["sourceTrackHead"]:
        try:
            git(root / "source.git", "merge-base", "--is-ancestor", pins["source"], pins["sourceTrackHead"])
        except RuntimeError:
            raise Hold("SOURCE_HISTORY_NOT_FORWARD")
    # The B2 coordinator independently verifies retained evidence and passes only
    # staged data plus its read-only metadata broker to the isolated worker.
    write(root / "request.json", {
        "kind": "shared-update-local-request", "schemaVersion": 1, "repository": str(tool),
        "devRepository": str(root / "dev.git"), "sourceRepository": str(root / "source.git"),
        "master": pins["master"], "dev": pins["dev"], "sourceTarget": pins["source"], "comparisonConfig": None,
        "subjects": [subject], "existing": None, "lifecycle": {"runId": fetch["id"], "archive": None}})


def _guides_toc_source_env(environ=None):
    source = os.environ if environ is None else environ
    raw = source.get("GUIDES_TOC_SOURCE")
    if raw is None:
        return {}
    normalized = str(raw).strip()
    if not normalized:
        return {}
    if normalized not in ("git", "feishu"):
        raise RuntimeError("INVALID_GUIDES_TOC_SOURCE")
    return {"GUIDES_TOC_SOURCE": normalized}


def run_b2(root, tool, node, phase, extra=(), page_id=PAGE):
    proc = subprocess.run([node, "scripts/docs-tooling.js", "shared-docs", "update-" + phase,
                           "--request", str(root / "request.json"), "--out", str(root / phase), *extra],
                          cwd=tool, env={**CLEAN, **_guides_toc_source_env(), "GH_TOKEN": os.environ["GH_TOKEN"]},
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=35 * 60)
    path = root / phase / "result.json"
    if proc.returncode:
        raise RuntimeError("B2_" + phase.upper() + "_FAILED")
    result = read(path) if path.exists() else json.loads(proc.stdout)
    write(root / "evidence" / (phase + ".json"), result)
    require(result.get("operations") == [], "UNEXPECTED_B2_OPERATIONS")
    if result.get("status") != {"plan": "planned", "prepare": "prepared"}[phase]:
        reasons = reason_codes(result.get("reasons", []), closed=False)
        diagnostics = held_diagnostic_codes(root / phase, page_id=page_id) if phase == "plan" else []
        raise Hold(" / ".join(["B2_" + phase.upper() + "_HELD", *reasons]), [*reasons, *diagnostics])
    return result


def blob(directory, ref, maximum=None):
    digest, size = ref["sha256"], ref["bytes"]
    require(DIGEST.fullmatch(digest) and ref["path"] == "blobs/" + digest, "INVALID_BLOB_REFERENCE")
    require(type(size) is int and size >= 0 and (maximum is None or size <= maximum), "B2_BLOB_SIZE_INVALID")
    with os.fdopen(os.open(directory / ref["path"], os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW), "rb") as handle:
        info = os.fstat(handle.fileno())
        require(stat.S_ISREG(info.st_mode) and info.st_size == size, "B2_BLOB_MISMATCH")
        raw = handle.read(size + 1)
    require(len(raw) == size and sha256(raw) == digest, "B2_BLOB_MISMATCH")
    return raw


def unit_status(unit, page_id=PAGE):
    require(unit["subjects"] == [page_subject(page_id)], "MULTI_PAGE_PLAN")
    if unit["disposition"] in ("report-only", "noop") and unit["nextEdits"] == [] and not unit["holdReasons"]:
        return "unchanged"
    require(unit["disposition"] == "candidate" and len(unit["nextEdits"]) == 1 and not unit["holdReasons"],
            "B2_UNIT_HELD")
    return "candidate"


def report_material(directory, unit, page_id=PAGE):
    # The canonical B2 envelope is also a remote producer member (1 MiB limit).
    # The larger B1 impact detail is review evidence in its own artifact.
    subject = page_subject(page_id)
    require(len(unit["reports"]) == 1, "AMBIGUOUS_UNIT_REPORT")
    report_raw = blob(directory, unit["reports"][0], 1024**2)
    report = json.loads(report_raw)
    require(report["subject"] == report["authority"]["subject"] == subject
            and report["detail"]["kind"] == "guides-impact-v1"
            and report["authority"]["provider"] == "guides-retained-source", "UNEXPECTED_REPORT_SUBJECT")
    detail = report["detail"]["file"]
    refs = report["authority"]["evidence"]
    detail_refs = [ref for ref in refs if ref["sha256"] == detail["sha256"] and ref["bytes"] == detail["bytes"]]
    pin_refs = [ref for ref in refs if ref["sha256"] != detail["sha256"]]
    require(len(refs) == 2 and len(detail_refs) == len(pin_refs) == 1, "UNEXPECTED_AUTHORITY_EVIDENCE")
    impact_raw = blob(directory, detail_refs[0], 16 * 1024**2)
    pins_raw = blob(directory, pin_refs[0], 1024**2)
    impact = json.loads(impact_raw)
    require(impact["offlineReplay"] is False and any(row["pageId"] == page_id and row["selected"] is True
            for row in impact["pages"]), "MISSING_PAGE_IMPACT")
    return report_raw, impact_raw, pins_raw


# A closed vocabulary keeps malformed retained data from becoming log text.
DIAGNOSTIC_REASONS = frozenset("""
AUTHORITY_UNKNOWN AUTHORITY_RETIRED LIFECYCLE_UNAVAILABLE NO_RETAINED_EVIDENCE EVIDENCE_INFRASTRUCTURE_FAILURE
ANALYSIS_INFRASTRUCTURE_FAILURE PAGE_CONFIGURATION_INVALID GROUP_CONFIGURATION_INVALID
PRODUCER_ANCESTRY_UNPROVEN BASE_IDENTITY_UNPROVEN COLLECTION_MODE_UNPROVEN LATEST_OBSERVATION_UNPROVEN
PRODUCER_NOT_SUCCESSFUL RECORD_FRESHNESS_COMPLETENESS_UNPROVEN SOURCE_STAGE_UNPROVEN
SOURCE_TIME_BINDING_UNPROVEN SOURCE_WORKFLOW_UNPROVEN TABLE_RECORD_BINDING_UNPROVEN
FETCH_PROFILE_CONTEXT_UNAVAILABLE FETCH_PROFILE_MISMATCH FETCH_PROFILE_ANCESTRY_UNPROVEN
BASE_SCAN_ATTEMPT_UNPROVEN BASE_SCAN_CENSUS_UNPROVEN BASE_SCAN_PRODUCER_UNPROVEN BASE_SCAN_RECORD_UNPROVEN
DEV_TIP_CHANGED GUIDES_PUBLICATION_UNPROVEN PUBLICATION_ANCESTRY_UNPROVEN PUBLICATION_ARCHIVE_OVERSIZED
PUBLICATION_ATTEMPT_UNPROVEN PUBLICATION_RECEIPT_IDENTITY_MISMATCH PUBLISHED_OUTPUT_MISMATCH PUBLISHED_RECORD_MISMATCH
AMBIGUOUS_RECORD FUTURE_OBSERVATION MISSING_OBSERVATION_TIME NO_RECORD_NOT_DELETION OUTPUT_IDENTITY_MISMATCH
RECORD_IDENTITY_MISMATCH STALE_OBSERVATION UNACTIVATED_SHARED_RECORD UNKNOWN_CHANNEL
CROSS_UNIT_DEPENDENCY_UNAVAILABLE GUIDES_INPUT_UNAVAILABLE GUIDES_ENVELOPE_UNAVAILABLE
INPUT_UNAVAILABLE MATERIAL_UNAVAILABLE SOURCE_HISTORY_UNAVAILABLE NON_FORWARD_HISTORY
PREPARED_NEXT_MATERIAL_REQUIRED CROSS_REPOSITORY_OR_EXECUTION_PINS EXISTING_UNIT_AUTHENTICATION_REQUIRED
SUBJECT_OBSERVATION_UNAVAILABLE UPDATE_OBSERVATION_UNAVAILABLE
CONFIGURATION_ONLY NO_FORWARD_RELEVANT_DELTA LIFECYCLE_UNKNOWN LIFECYCLE_RETIRE RETIRE_IN_NEXT RECORD_DELETED CONTENT_FAILURE_REQUIRES_REVIEW
STAGED_ARCHIVE_UNAVAILABLE METADATA_BROKER_FAILED SOURCE_ARCHIVE_EXTRACT_FAILED SOURCE_BUNDLE_INVALID
LIFECYCLE_INFRA_DIAGNOSTIC_UNAVAILABLE
""".split())


def reason_codes(values, closed=True):
    if not isinstance(values, list) or len(values) > 128:
        return []
    secrets = [os.environ.get(key) for key in ("GH_TOKEN", "GITHUB_TOKEN") if os.environ.get(key)]
    codes = [code for code in values if isinstance(code, str) and len(code) <= 100
             and (not closed and re.fullmatch(r"[A-Z0-9_]{1,100}", code)
                  or code in DIAGNOSTIC_REASONS
                  or re.fullmatch(r"LIFECYCLE_METADATA_HTTP_[1-5][0-9]{2}", code))
             and not any(secret in code for secret in secrets)]
    return list(dict.fromkeys(codes))


def child_reason_codes(values):
    return [code for code in reason_codes(values, closed=False) if not code.startswith("LIFECYCLE_ACQUIRE_")]


BROKER_ERRORS = frozenset({
    "Guides metadata request limit exceeded", "Invalid Guides metadata frame size", "Guides metadata channel closed",
    "Guides metadata read failed", "Unexpected Guides metadata response sequence", "Unexpected Guides metadata operation",
    "Guides metadata channel does not serve archives",
})


def infrastructure_codes(errors):
    unavailable = "LIFECYCLE_INFRA_DIAGNOSTIC_UNAVAILABLE"
    if not isinstance(errors, list) or len(errors) > 128:
        return [unavailable]
    codes = []
    for error in errors:
        message = error.get("message") if isinstance(error, dict) else None
        if not isinstance(message, str) or len(message) > 16384:
            codes.append(unavailable)
            continue
        prefix = "Lifecycle infrastructure: "
        if not message.startswith(prefix):
            continue
        failure = message[len(prefix):]
        literal = failure.removeprefix("Error: ")
        http = re.fullmatch(r"(?:Public )?GitHub lifecycle read failed \(HTTP ([1-5][0-9]{2})\)", literal)
        if literal == "Authenticated lifecycle archive unavailable":
            codes.append("STAGED_ARCHIVE_UNAVAILABLE")
        elif http:
            codes.append("LIFECYCLE_METADATA_HTTP_" + http[1])
        elif literal in BROKER_ERRORS:
            codes.append("METADATA_BROKER_FAILED")
        elif failure.startswith("Error: Command failed: python3 "):
            codes.append("SOURCE_ARCHIVE_EXTRACT_FAILED")
        elif failure.startswith("Error: Invalid shared source bundle:"):
            codes.append("SOURCE_BUNDLE_INVALID")
        else:
            codes.append(unavailable)
    return reason_codes(codes)


def _read_bounded_regular(path, limit):
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW), "rb") as handle:
        info = os.fstat(handle.fileno())
        require(stat.S_ISREG(info.st_mode) and 0 < info.st_size <= limit, "B2_DIAGNOSTICS_UNAVAILABLE")
        raw = handle.read(limit + 1)
    require(len(raw) == info.st_size, "B2_DIAGNOSTICS_UNAVAILABLE")
    return raw


def _read_detail_blob(directory, ref, maximum):
    require(isinstance(ref, dict), "B2_DIAGNOSTICS_UNAVAILABLE")
    digest, size, rel = ref.get("sha256"), ref.get("bytes"), ref.get("path", "")
    require(isinstance(digest, str) and DIGEST.fullmatch(digest) and type(size) is int and 0 < size <= maximum, "B2_DIAGNOSTICS_UNAVAILABLE")
    if rel == "blobs/" + digest:
        return blob(directory, ref, maximum)
    require(isinstance(rel, str) and re.fullmatch(
        r"launcher-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/guides-impact-v1/report\.json", rel), "B2_DIAGNOSTICS_UNAVAILABLE")
    parts = rel.split("/")
    current = directory
    for part in parts[:-1]:
        current = current / part
        require(not current.is_symlink() and current.resolve(strict=True) == current
                and stat.S_ISDIR(current.lstat().st_mode), "B2_DIAGNOSTICS_UNAVAILABLE")
    raw = _read_bounded_regular(directory / rel, maximum)
    require(len(raw) == size and sha256(raw) == digest, "B2_DIAGNOSTICS_UNAVAILABLE")
    return raw


def _retired_diagnostic_codes(directory, page_id=PAGE):
    subject = page_subject(page_id)
    snapshot = json.loads(_read_bounded_regular(directory / "snapshot.json", 4 * 1024**2))
    retired_subjects = snapshot.get("retiredSubjects", [])
    require(isinstance(retired_subjects, list) and subject in retired_subjects, "B2_DIAGNOSTICS_UNAVAILABLE")
    evidence = snapshot.get("collectionEvidence", [])
    require(isinstance(evidence, list) and len(evidence) >= 1, "B2_DIAGNOSTICS_UNAVAILABLE")
    observation = json.loads(blob(directory, evidence[0], 4 * 1024**2))
    require(observation.get("kind") == "guides-local-collection-observation", "B2_DIAGNOSTICS_UNAVAILABLE")
    groups = [["AUTHORITY_RETIRED"]]
    for hold in observation.get("holds", []):
        if isinstance(hold, dict) and hold.get("subject") == subject:
            groups.append([d.get("code") for d in hold.get("diagnostics", []) if isinstance(d, dict)])
    for detail in observation.get("detailFiles", []):
        if not isinstance(detail, dict):
            continue
        if detail.get("path") == "guides-impact-v1/report.json":
            impact = json.loads(_read_detail_blob(directory, detail.get("blob"), 16 * 1024**2))
            pilots = [row for row in impact.get("pages", []) if isinstance(row, dict) and row.get("pageId") == page_id]
            if len(pilots) == 1 and pilots[0].get("selected") is True:
                groups.append(pilots[0].get("reasons", []))
                lifecycle = pilots[0].get("lifecycle", {})
                if isinstance(lifecycle, dict):
                    groups.append(lifecycle.get("reasons", []))
                    retire_reason = lifecycle.get("retireReason")
                    if retire_reason == "retire-in-next":
                        groups.append(["LIFECYCLE_RETIRE", "RETIRE_IN_NEXT"])
                    elif retire_reason == "record-deleted":
                        groups.append(["LIFECYCLE_RETIRE", "RECORD_DELETED"])
    return sorted(set(code for values in groups for code in reason_codes(values)))[:128]


def held_diagnostic_codes(directory, page_id=PAGE):
    """Best-effort measured reasons only. Missing diagnostics never alter the original hold."""
    try:
        subject = page_subject(page_id)
        # Reject aliased ancestors as well as leaf symlinks before any retained reads.
        for path in (directory, directory / "blobs"):
            require(path.resolve(strict=True) == path and stat.S_ISDIR(path.lstat().st_mode), "B2_DIAGNOSTICS_UNAVAILABLE")
        units = directory / "units"
        require(not units.is_symlink(), "B2_DIAGNOSTICS_UNAVAILABLE")
        if not units.exists():
            return _retired_diagnostic_codes(directory, page_id=page_id)
        require(units.resolve(strict=True) == units and stat.S_ISDIR(units.lstat().st_mode), "B2_DIAGNOSTICS_UNAVAILABLE")
        paths = []
        with os.scandir(units) as entries:
            for entry in entries:
                paths.append(units / entry.name)
                require(len(paths) == 1, "B2_DIAGNOSTICS_UNAVAILABLE")
        if len(paths) == 0:
            return _retired_diagnostic_codes(directory, page_id=page_id)
        require(len(paths) == 1, "B2_DIAGNOSTICS_UNAVAILABLE")
        raw = _read_bounded_regular(paths[0], 1024**2)
        unit = json.loads(raw)
        canonical = lambda value: json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()
        key = "guides:" + sha256(canonical([subject]))
        require(unit["kind"] == "shared-update-unit" and type(unit["schemaVersion"]) is int and unit["schemaVersion"] == 1
                and unit["subjects"] == [subject] and unit["unitKey"] == key
                and paths[0].name == sha256(canonical(key)) + ".json", "B2_DIAGNOSTICS_UNAVAILABLE")
        report_raw, impact_raw, pins_raw = report_material(directory, unit, page_id=page_id)
        report, impact, pins = (json.loads(raw) for raw in (report_raw, impact_raw, pins_raw))
        require(type(report["detail"]["file"]["bytes"]) is int and report["detail"]["file"]["bytes"] >= 0
                and re.fullmatch(r"launcher-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/guides-impact-v1/report\.json",
                             report["detail"]["file"]["path"]), "B2_DIAGNOSTICS_UNAVAILABLE")
        pilots = [row for row in impact["pages"] if row["pageId"] == page_id]
        require(len(pilots) == 1 and pilots[0]["selected"] is True and pins["offlineReplay"] is False
                and oid(pins["master"]) and oid(pins["dev"])
                and pins["master"] == report["pins"]["configSnapshot"] and pins["dev"] == report["pins"]["dev"]
                and pins["lifecycle"].get("observedPage", page_id) == page_id, "B2_DIAGNOSTICS_UNAVAILABLE")
        groups = [unit["holdReasons"], report["authority"]["reasons"], pins["lifecycle"]["reasons"],
                  pilots[0].get("reasons", []), pilots[0]["lifecycle"]["reasons"],
                  infrastructure_codes(impact["infrastructureErrors"])]
        require(all(isinstance(values, list) and len(values) <= 128 for values in groups), "B2_DIAGNOSTICS_UNAVAILABLE")
        return sorted(set(code for values in groups for code in reason_codes(values)))[:128]
    except Exception:
        # Never retain file names, response bodies, exception text or credentials here.
        return reason_codes(["B2_DIAGNOSTICS_UNAVAILABLE"], closed=False)


def authority(root, unit, pins, run):
    page_id = pins.get("page", PAGE)
    subject = page_subject(page_id)
    report_raw, _, pins_raw = report_material(root / "plan", unit, page_id=page_id)
    report = json.loads(report_raw)
    source = report["pins"]["source"]
    require(report["subject"] == subject and source["track"] == TRACK
            and source["target"] == pins["source"] and source["observedTrackHead"] == pins.get("sourceTrackHead", pins["source"])
            and source["current"] == pins["current"] and source["oldNext"] == pins["next"]
            and report["authority"]["updateState"] == "eligible-to-propose"
            and report["authority"]["reasons"] == []
            and any(axis["axis"] == "old-next-to-target" and axis["sourceChanged"] is True for axis in report["axes"]),
            "NO_ELIGIBLE_SOURCE_CHANGE")
    # The exact B1 pins blob inside the authenticated B2 report identifies
    # what the measured collection used, independent of the discovery result.
    observed = json.loads(pins_raw)
    require(observed.get("offlineReplay") is False and observed.get("master") == pins["master"]
            and observed.get("dev") == pins["dev"] and "lifecycle" in observed, "MISSING_LIFECYCLE_PINS")
    row = observed["lifecycle"]
    git_publication = run["workflow_id"] == SYNC
    require(row["runId"] == row["latestRunId"] == run["id"] and row["attempt"] == run["run_attempt"]
            and oid(row["masterSha"]) and row["sampledDev"] == pins["dev"]
            and row["observedPage"] == page_id and row["reasons"] == [], "REVIEWED_FETCH_EVIDENCE_MISSING")
    evidence = {"fetchRun": run["id"], "fetchAttempt": run["run_attempt"], "fetchProducer": row["masterSha"],
                "sourceJob": row["sourceJobId"], "scanStart": row["generatedAt"]}
    if git_publication:
        # The workflow head may precede the reviewed master used by a batched
        # sync. B1 binds the producer to that master and the receipt to en_commit_sha.
        require(row.get("workflowHeadSha") == run["head_sha"] and oid(row.get("publicationResultSha"))
                and "producerAuthentication" in row and row["artifactId"] == row["publicationArtifactId"]
                and row["zipSha256"] == row["publicationZipSha256"], "GIT_PUBLICATION_UNPROVEN")
        evidence.update(workflowHeadSha=run["head_sha"], publicationResultSha=row["publicationResultSha"],
                        workflowActor=run["actor"]["id"], workflowEvent=run["event"])
    else:
        require("workflowHeadSha" not in row and row["masterSha"] == run["head_sha"], "REVIEWED_FETCH_EVIDENCE_MISSING")
    if "producerAuthentication" in row:
        method = row["producerAuthentication"]
        require(isinstance(method, dict) and set(method) == {"kind", "trustedTools", "producer", "profileSha256"}
                and method["kind"] == "fetch-producer-profile-v1" and "producerInventorySha256" not in row
                and oid(method["trustedTools"]) and oid(method["producer"])
                and isinstance(observed.get("tools"), dict)
                and method["trustedTools"] == pins["master"] == observed["tools"].get("zdoc") == report["pins"].get("trustedTools")
                and method["producer"] == row["masterSha"]
                and isinstance(method["profileSha256"], str) and DIGEST.fullmatch(method["profileSha256"]),
                "REVIEWED_FETCH_EVIDENCE_MISSING")
        evidence["producerAuthentication"] = method
    else:
        inventory = row.get("producerInventorySha256")
        require(isinstance(inventory, str) and DIGEST.fullmatch(inventory), "REVIEWED_FETCH_EVIDENCE_MISSING")
        evidence["producerInventorySha256"] = inventory
    for key, name, limit in publication_zips(run):
        aid, digest = ("artifactId", "zipSha256") if key == "sourceZip" else ("publicationArtifactId", "publicationZipSha256")
        evidence[key] = artifact(metadata, run, row[aid], name, row[digest], limit)
    if git_publication:
        evidence["sourceZip"] = evidence["publicationZip"]
    return evidence


def verify_candidate(root, tool, unit, pins, result):
    page_id = pins.get("page", PAGE)
    subject = page_subject(page_id)
    lock_path = page_lock(page_id)
    directory = root / "prepare"
    evidence = root / "evidence"
    journal = read(directory / "journal.json")
    proof_raw = blob(directory, result["proof"])
    proof = json.loads(proof_raw)
    plan_raw = blob(directory, journal["plan"])
    candidate, master = result["candidate"], pins["master"]
    require(oid(candidate) and journal["phase"] == "installed" and json.loads(plan_raw) == unit
            and journal["unitKey"] == result["unitKey"] == unit["unitKey"]
            and sha256(b"shared-update/plan/v1\n" + plan_raw) == journal["planSha256"] == result["planSha256"]
            and proof_raw == (directory / "proof.json").read_bytes() and journal["proof"] == result["proof"]
            and journal["candidate"] == proof["candidate"] == candidate, "B2_JOURNAL_MISMATCH")
    planned = read(root / "plan" / "pins.json")
    require(planned["master"] == planned["trustedTools"] == master and planned["dev"] == pins["dev"]
            and planned["prepared"] == proof["prepared"] and proof["prepared"]["base"] == master
            and planned["toolsetSha256"] == proof["trustedToolsetSha256"]
            and [s["target"] for s in planned["source"]] == [pins["source"]], "B2_PIN_MISMATCH")
    repo = directory / "scratch.git"
    before, after = lock_bytes(pins["current"], pins["next"]), lock_bytes(pins["current"], pins["source"])
    require(rev(repo, "refs/shared-update/local/" + result["planSha256"]) == candidate
            and git(repo, "show", "-s", "--format=%P", candidate).decode().strip() == master
            and rev(repo, candidate + "^{tree}") == proof["candidateTree"]
            and git(repo, "diff", "--name-only", "-z", master, candidate) == lock_path.encode() + b"\0"
            and git(repo, "show", master + ":" + lock_path) == before and git(repo, "show", candidate + ":" + lock_path) == after
            and all(git(repo, "ls-tree", sha, "--", lock_path).startswith(b"100644 blob ") for sha in (master, candidate)),
            "UNEXPECTED_CANDIDATE_TREE")
    edit = unit["nextEdits"][0]
    raw_patch = blob(directory, proof["patch"], 1024**2)
    require(proof["nextEdits"] == [edit] and edit["subject"] == subject and edit["target"] == pins["source"]
            and edit["before"] == {"current": pins["current"], "next": pins["next"], "path": lock_path, "sha256": sha256(before)}
            and edit["afterBlob"]["sha256"] == sha256(after)
            and raw_patch == git(repo, "diff", "--raw", "--no-abbrev", "-z", master, candidate),
            "B2_PATCH_MISMATCH")
    patch = git(repo, "diff", "--no-ext-diff", master, candidate)
    git(tool, "apply", "--check", "-", data=patch)
    report_raw, impact_raw, pins_raw = report_material(directory, unit, page_id=page_id)
    report_directory = root / "report-evidence"
    report_directory.mkdir(mode=0o700)
    (report_directory / "reports").mkdir()
    (report_directory / "guides-impact-v1").mkdir()
    for name, raw in (("reports/" + unit["reports"][0]["sha256"] + ".json", report_raw), ("patch.raw", raw_patch),
                      ("guides-impact-v1/pins.json", pins_raw), ("guides-impact-v1/report.json", impact_raw)):
        (report_directory / name).write_bytes(raw)
    for name, raw in (("report.json", report_raw), ("before.lock", before), ("after.lock", after), ("unit-plan.json", plan_raw),
                      ("candidate.commit", git(repo, "cat-file", "commit", candidate)),
                      ("lock.next.patch", patch), ("proof.json", proof_raw)):
        (evidence / name).write_bytes(raw)
    return {"candidate": candidate, "proofSha256": sha256(proof_raw), "patchSha256": sha256(patch)}


def prepare(root, tool, record):
    require(os.environ["GITHUB_REPOSITORY"] == REPO and os.environ["GITHUB_REPOSITORY_ID"] == str(REPO_ID)
            and os.environ["GITHUB_REF"] == "refs/heads/master" and record["runAttempt"] == 1, "INVALID_WORKFLOW_ORIGIN")
    pins = discovery_pins(
        json.loads(os.environ["DISCOVERY_JSON"]),
        expected_page=os.environ.get("PILOT_PAGE") or None,
        expected_source_sha=os.environ.get("PILOT_SOURCE_SHA") or None,
    )
    page_id = pins["page"]
    record.update(pins)
    node = shutil.which("node")
    require(node and subprocess.check_output([node, "-p", "process.version"], env=CLEAN, text=True).strip() == "v22.23.4",
            "UNSUPPORTED_NODE")
    profile_receipt()
    setup_dev(root, tool, pins)
    skipped = []

    def inspect(candidate):
        proof = inspect_publication(root, tool, node, pins["dev"], candidate)
        if proof is not None:
            skipped.append(proof)
        return proof

    run = select_fetch(metadata, inspect=inspect)
    if skipped:
        skipped_publications(skipped, run["id"], ())
        record["skipped"] = skipped
    record.update(fetchRun=run["id"], fetchAttempt=run["run_attempt"], fetchProducer=run["head_sha"])
    setup(root, tool, pins, run)
    run_b2(root, tool, node, "plan", page_id=page_id)
    units = list((root / "plan" / "units").glob("*.json"))
    require(len(units) == 1, "SINGLE_UNIT_UNAVAILABLE")
    unit = read(units[0])
    # Persist actionable product reasons even if the unit cannot be prepared.
    record["reasons"] = child_reason_codes(unit["holdReasons"])
    for path in (root / "plan").glob("launcher-*/guides-impact-v1/pins.json"):
        reasons = read(path).get("lifecycle", {}).get("reasons", [])
        record["reasons"].extend(child_reason_codes(reasons))
    if unit_status(unit, page_id=page_id) == "unchanged":
        record["status"] = "unchanged"
        return
    record.update(authority(root, unit, pins, run))
    result = run_b2(root, tool, node, "prepare", ["--plan", str(root / "plan"), "--unit", unit["unitKey"]], page_id=page_id)
    profile_receipt()
    verify_fetch({**record, "status": "prepared"}, metadata, datetime.now(timezone.utc))
    for repo, url, branch, expected in (
            (tool, "https://github.com/zilliztech/zdoc.git", "master", pins["master"]),
            (root / "dev.git", "origin", "dev", pins["dev"]),
            (root / "source.git", "origin", TRACK, pins["sourceTrackHead"])):
        ref = "refs/heads/" + branch
        require(git(repo, "ls-remote", "--exit-code", "--refs", url, ref) == f"{expected}\t{ref}\n".encode(),
                "DISCOVERED_TIP_MOVED")
    record.update(verify_candidate(root, tool, unit, pins, result))
    record["status"] = "prepared"


def main():
    os.umask(0o077)
    cache = Path.home() / ".cache"
    cache.mkdir(mode=0o700, exist_ok=True)
    require(cache.resolve() == cache, "ALIASED_CACHE")
    root = Path(tempfile.mkdtemp(prefix="shared-guides-update-", dir=cache))
    evidence = root / "evidence"
    evidence.mkdir(mode=0o700)
    output("evidence", evidence)
    record = {"schemaVersion": 1, "page": PAGE, "status": "held", "candidate": None, "reasons": [],
              "runId": int(os.environ["GITHUB_RUN_ID"]), "runAttempt": int(os.environ["GITHUB_RUN_ATTEMPT"])}
    code = 0
    try:
        prepare(root, Path(os.environ["GITHUB_WORKSPACE"]).resolve(strict=True), record)
    except Hold as error:
        record["reasons"] = list(dict.fromkeys([*record["reasons"], *error.diagnostic_codes, str(error)]))
    except Exception as error:
        # Never log an authenticated HTTP response, request URL, environment or child stderr.
        record["reasons"].append(str(error) if isinstance(error, RuntimeError) else type(error).__name__)
        code = 1
    write(evidence / "preparation.json", record)
    output("status", record["status"])
    if record["status"] == "prepared":
        output("candidate", record["candidate"])
        output("report_evidence", root / "report-evidence")
    print(json.dumps({"status": record["status"], "reasons": record["reasons"]}))
    return code


_BATCH_MAX = 64 * 1024**2
_BATCH_TAGS = {"discovery", "material", "materials", "closure", "scope", "qualifier", "index", "control"}


def batch_exact(value, fields):
    require(type(value) is dict and set(value) == set(fields.split()), "BATCH_SCHEMA_INVALID")
    return value


_BATCH_RARE_CTRL_RE = re.compile(r'[\x00-\x08\x0b\x0c\x0e-\x1f]')
_BATCH_RARE_CTRL_MAP = {chr(i): f'\\u{i:04x}' for i in range(32) if i not in (9, 10, 13)}


def batch_canonical(value):
    def quote(text):
        require(type(text) is str, "BATCH_UNICODE_INVALID")
        if '\\' in text:
            text = text.replace('\\', '\\\\')
        if '"' in text:
            text = text.replace('"', '\\"')
        if '\n' in text:
            text = text.replace('\n', '\\u000a')
        if '\r' in text:
            text = text.replace('\r', '\\u000d')
        if '\t' in text:
            text = text.replace('\t', '\\u0009')
        if _BATCH_RARE_CTRL_RE.search(text) is not None:
            text = _BATCH_RARE_CTRL_RE.sub(lambda match: _BATCH_RARE_CTRL_MAP[match.group(0)], text)
        return '"' + text + '"'

    def encode(item):
        item_type = type(item)
        if item is None:
            return "null"
        if item_type is bool:
            return "true" if item else "false"
        if item_type is int:
            require(abs(item) <= 9007199254740991, "BATCH_NUMBER_INVALID")
            return str(item)
        if item_type is str:
            return quote(item)
        if item_type is list:
            return '[' + ','.join(encode(v) for v in item) + ']'
        require(item_type is dict and all(type(k) is str for k in item), "BATCH_SCHEMA_INVALID")
        return '{' + ','.join(quote(k) + ':' + encode(item[k]) for k in sorted(item)) + '}'
    try:
        return encode(value).encode('utf-8')
    except UnicodeEncodeError:
        raise Hold("BATCH_UNICODE_INVALID")
    except (UnicodeError, RecursionError):
        raise Hold("BATCH_CANONICAL_INVALID")


def batch_parse(raw, canonical=True):
    def pairs(items):
        result = {}
        for key, value in items:
            require(key not in result, "BATCH_DUPLICATE_KEY")
            result[key] = value
        return result

    def integer(text):
        require(text != "-0" and abs(int(text)) <= 9007199254740991, "BATCH_NUMBER_INVALID")
        return int(text)

    def forbidden(_text):
        raise Hold("BATCH_NUMBER_INVALID")

    def original_float(text):
        value = float(text)
        require(math.isfinite(value), "BATCH_NUMBER_INVALID")
        return value

    def original_unicode(value):
        if type(value) is str:
            try:
                value.encode('utf-8')
            except UnicodeEncodeError:
                raise Hold("BATCH_UNICODE_INVALID")
        elif type(value) is dict:
            for key, child in value.items():
                original_unicode(key)
                original_unicode(child)
        elif type(value) is list:
            for child in value:
                original_unicode(child)
    try:
        require(not raw.startswith(b'\xef\xbb\xbf'), "BATCH_CANONICAL_INVALID")
        value = json.loads(raw.decode('utf-8'), object_pairs_hook=pairs, parse_int=integer if canonical else int,
                           parse_float=forbidden if canonical else original_float, parse_constant=forbidden)
        if not canonical:
            original_unicode(value)
            return value
        encoded = batch_canonical(value)
        require(not canonical or encoded == raw, "BATCH_CANONICAL_INVALID")
        return value
    except (ValueError, UnicodeError, RecursionError):
        raise Hold("BATCH_CANONICAL_INVALID")


def batch_digest(tag, value):
    require(tag in _BATCH_TAGS, "BATCH_DIGEST_TAG_INVALID")
    return sha256(f"zdoc/guides-batch/{tag}/v1\n".encode() + batch_canonical(value))


def validate_profile_method(row, *, expected_kind, master, producer, observed_tool, expected_digest):
    batch_exact(row, "kind trustedTools producer profileSha256")
    require(expected_kind in ("fetch-producer-profile-v1", "fetch-producer-profile-v2")
            and row["kind"] == expected_kind and oid(master) and oid(producer)
            and row["trustedTools"] == master == observed_tool and row["producer"] == producer
            and type(expected_digest) is str and DIGEST.fullmatch(expected_digest)
            and row["profileSha256"] == expected_digest, "BATCH_PROFILE_METHOD_INVALID")
    return row


def batch_sorted(values, key=lambda value: value):
    require(type(values) is list, "BATCH_SCHEMA_INVALID")
    keys = [key(v).encode('utf-8') for v in values]
    require(all(a < b for a, b in zip(keys, keys[1:])), "BATCH_MEMBER_SET_INVALID")
    return values


def batch_path(path):
    require(type(path) is str and path and not path.startswith('/') and '\\' not in path
            and not any(c in path for c in '\0\r\n') and all(p not in ('', '.', '..') for p in path.split('/')),
            "BATCH_PATH_INVALID")
    return path


def batch_ref(ref):
    batch_exact(ref, "path sha256 bytes")
    require(type(ref["sha256"]) is str and DIGEST.fullmatch(ref["sha256"])
            and ref["path"] == 'blobs/' + ref["sha256"] and type(ref["bytes"]) is int
            and 0 <= ref["bytes"] <= _BATCH_MAX, "BATCH_REF_INVALID")
    return ref


class _BatchReader:
    """Held directory descriptors only; hash each distinct raw blob once.

    Cache small typed projections, never the full raw/source/output byte set.
    """
    def __init__(self, root_fd, blobs_fd, control):
        self.root_fd, self.blobs_fd = root_fd, blobs_fd
        self.seen, self.objects, self.total = {}, {}, 0
        self.root_identity = self.identity(root_fd)
        self.blobs_identity = self.identity(blobs_fd)
        require(self.root_identity == control["rootIdentity"] and self.blobs_identity == control["blobsIdentity"],
                "BATCH_ROOT_IDENTITY_INVALID")
        check = os.open('blobs', os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=root_fd)
        try:
            require(self.identity(check) == self.blobs_identity, "BATCH_ROOT_IDENTITY_INVALID")
        finally:
            os.close(check)

    @staticmethod
    def identity(fd):
        info = os.fstat(fd)
        require(stat.S_ISDIR(info.st_mode), "BATCH_ROOT_IDENTITY_INVALID")
        return {"dev": str(info.st_dev), "ino": str(info.st_ino)}

    def blob(self, ref, parse=False, original=False, git_kind=None, git_oid=None, transient=False, raw_bytes=False):
        batch_ref(ref)
        digest = ref["sha256"]
        if digest in self.seen:
            require(self.seen[digest][0] == ref["bytes"], "BATCH_BLOB_BINDING_INVALID")
            if git_kind is None and not transient and not raw_bytes:
                if parse:
                    require(digest in self.objects, "BATCH_TYPED_ALIAS_INVALID")
                    return self.objects[digest]
                return self.seen[digest]
        fd = os.open(digest, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=self.blobs_fd)
        chunks = [] if parse or git_kind is not None or raw_bytes else None
        try:
            before = os.fstat(fd)
            require(stat.S_ISREG(before.st_mode) and before.st_nlink == 1 and before.st_size == ref["bytes"], "BATCH_BLOB_TYPE_INVALID")
            sha, git_sha = hashlib.sha256(), hashlib.sha1(f'blob {before.st_size}\0'.encode())
            size = 0
            while True:
                chunk = os.read(fd, min(65536, ref["bytes"] + 1 - size))
                if not chunk:
                    break
                size += len(chunk)
                require(size <= ref["bytes"], "BATCH_BLOB_EXTENT_INVALID")
                sha.update(chunk)
                git_sha.update(chunk)
                if chunks is not None:
                    chunks.append(chunk)
            after = os.fstat(fd)
            signature = lambda st: (st.st_dev, st.st_ino, st.st_size, st.st_mtime_ns, st.st_ctime_ns, st.st_nlink, st.st_mode)
            require(signature(before) == signature(after) and size == ref["bytes"] and sha.hexdigest() == digest,
                    "BATCH_BLOB_BINDING_INVALID")
            if digest not in self.seen:
                self.total += size
                require(self.total <= 12 * 1024**3 + 640 * 1024**2, "BATCH_CAS_INPUT_LIMIT")
                self.seen[digest] = (size, git_sha.hexdigest())
            if git_kind is not None:
                raw = b''.join(chunks)
                require(hashlib.sha1(f'{git_kind} {size}\0'.encode() + raw).hexdigest() == git_oid,
                        'BATCH_SOURCE_GIT_IDENTITY_INVALID')
                return _batch_git_commit(raw) if git_kind == 'commit' else _batch_git_tree(raw)
            if raw_bytes:
                return b''.join(chunks)
            if parse:
                result = batch_parse(b''.join(chunks), canonical=not original)
                if not transient:
                    self.objects[digest] = result
                return result
            return self.seen[digest]
        finally:
            os.close(fd)

    def object(self, ref, fields, transient=False):
        return batch_exact(self.blob(ref, parse=True, transient=transient), fields)

    def finish(self):
        require(self.identity(self.root_fd) == self.root_identity and self.identity(self.blobs_fd) == self.blobs_identity,
                "BATCH_ROOT_IDENTITY_INVALID")


def _batch_base(base):
    batch_exact(base, 'origin session pins')
    require(type(base['session']) is str and DIGEST.fullmatch(base['session']), 'BATCH_BASE_INVALID')
    pins = batch_exact(base['pins'], 'master dev source trustedTools toolsetSha256')
    require(all(oid(pins[k]) for k in ('master', 'dev', 'source', 'trustedTools'))
            and pins['master'] == pins['trustedTools'] and DIGEST.fullmatch(pins['toolsetSha256']), 'BATCH_BASE_INVALID')
    origin = base['origin']
    if origin.get('kind') == 'observed':
        batch_exact(origin, 'kind purpose' if 'purpose' in origin else 'kind')
        require('purpose' not in origin or origin['purpose'] == 'isolated-candidate', 'BATCH_BASE_INVALID')
    else:
        batch_exact(origin, 'kind fixtureSha256 replayClockMs')
        require(origin['kind'] == 'replay' and DIGEST.fullmatch(origin['fixtureSha256'])
                and type(origin['replayClockMs']) is int and origin['replayClockMs'] >= 0, 'BATCH_BASE_INVALID')
    return pins


def _batch_targets(targets):
    batch_sorted(targets, lambda t: t['manual'])
    require(targets, 'BATCH_TARGETS_INVALID')
    for target in targets:
        batch_exact(target, 'manual path')
        require(target['manual'] in ('guides', 'guides-byoc'), 'BATCH_TARGETS_INVALID')
        batch_path(target['path'])
    return targets


def _batch_output_target(output, targets):
    matches = [target for target in targets if target['manual'] == output['manual']]
    require(len(matches) == 1, 'BATCH_OUTPUT_INVALID')
    return matches[0]


def _batch_receipt_outputs(outputs):
    for output in outputs:
        batch_exact(output, 'manual path sha256')
    return sorted(outputs, key=lambda output: (output['manual'] + ':' + output['path']).encode('utf-8'))


def _batch_git_commit(raw):
    header, separator, _ = raw.partition(b'\n\n')
    lines = header.split(b'\n')
    match = re.fullmatch(rb'tree ([0-9a-f]{40})', lines[0])
    require(separator and match, 'BATCH_SOURCE_GIT_IDENTITY_INVALID')
    parents = []
    for index, line in enumerate(lines[1:], 1):
        require(not line.startswith(b'tree '), 'BATCH_SOURCE_GIT_IDENTITY_INVALID')
        if line.startswith(b'parent '):
            match_parent = re.fullmatch(rb'parent ([0-9a-f]{40})', line)
            require(index == len(parents) + 1 and match_parent, 'BATCH_SOURCE_GIT_IDENTITY_INVALID')
            parents.append(match_parent[1].decode('ascii'))
    return match[1].decode('ascii'), parents


def _batch_git_tree(raw):
    values = {}
    previous = b''
    offset = 0
    while offset < len(raw):
        space = raw.find(b' ', offset)
        end = raw.find(b'\0', space + 1)
        require(offset < space < end - 1 and end + 21 <= len(raw), 'BATCH_SOURCE_INVENTORY_INVALID')
        mode = raw[offset:space]
        try:
            name = raw[space + 1:end].decode('utf-8')
        except UnicodeDecodeError:
            raise Hold('BATCH_SOURCE_INVENTORY_INVALID') from None
        require(mode in (b'40000', b'100644', b'100755', b'120000', b'160000') and '/' not in name
                and name not in values, 'BATCH_SOURCE_INVENTORY_INVALID')
        _batch_inventory_path(name)
        key = raw[space + 1:end] + (b'/' if mode == b'40000' else b'')
        require(previous < key, 'BATCH_SOURCE_INVENTORY_INVALID')
        values[name] = mode, raw[end + 1:end + 21].hex()
        previous = key
        offset = end + 21
    return values


def _batch_inventory_path(path):
    batch_path(path)
    require(not re.match('^[a-zA-Z]:', path) and all(ord(c) >= 32 and not 127 <= ord(c) <= 159 for c in path),
            'BATCH_SOURCE_INVENTORY_INVALID')
    return path


# Exact path classification used by the renderer's Milvus discovery.
_BATCH_DISCOVERY_IGNORED = frozenset(('README.md', 'Variables.json', '.DS_Store', 'fragments', 'menuStructure',
                                     '.git', 'home', 'template', '_md2md_demo', 'release_notes', 'Tips.json'))


class _BatchGitInventory:
    def __init__(self, reader, proof, parents):
        self.reader, self.parents = reader, parents
        self.refs, self.trees, self.counts, self.commits = {}, {}, {}, {}
        self.metadata, self.reached_metadata = set(), set()
        for row in batch_sorted(proof['trees'], lambda row: row['oid']):
            batch_exact(row, 'oid ref')
            require(oid(row['oid']), 'BATCH_SOURCE_INVENTORY_INVALID')
            self.refs[row['oid']] = batch_ref(row['ref'])
        for row in batch_sorted(proof['discovery'], lambda row: row['oid']):
            batch_exact(row, 'oid metadata')
            require(oid(row['oid']), 'BATCH_SOURCE_INVENTORY_INVALID')
            if row['metadata'] is not None:
                metadata = batch_exact(row['metadata'], 'id title')
                require(type(metadata['id']) is str and type(metadata['title']) is str, 'BATCH_SOURCE_INVENTORY_INVALID')
            self.metadata.add(row['oid'])

    def tree(self, key):
        if key not in self.trees:
            require(key in self.refs, 'BATCH_INVENTORY_TREE_MISSING')
            self.trees[key] = self.reader.blob(self.refs[key], git_kind='tree', git_oid=key)
        return self.trees[key]

    def verify_subtree(self, key, discoverable, visiting):
        state = key, discoverable
        if state in self.counts:
            return self.counts[state]
        require(key not in visiting, 'BATCH_SOURCE_INVENTORY_INVALID')
        visiting.add(key)
        visits = 0
        for name, (mode, target) in self.tree(key).items():
            visits += 1
            eligible = discoverable and name not in _BATCH_DISCOVERY_IGNORED
            if mode == b'40000':
                visits += self.verify_subtree(target, eligible, visiting)
            else:
                require(mode in (b'100644', b'100755'), 'BATCH_SOURCE_INVENTORY_INVALID')
                if eligible and name.endswith('.md'):
                    require(target in self.metadata, 'BATCH_INVENTORY_DISCOVERY_MISSING')
                    self.reached_metadata.add(target)
            require(visits <= 50000, 'BATCH_SOURCE_INVENTORY_INVALID')
        visiting.remove(key)
        self.counts[state] = visits
        return visits

    def inventory(self, value, commit):
        batch_exact(value, 'kind commit treeOid commitRef absentPaths')
        require(value['kind'] == 'guides-batch-git-inventory-v1' and value['commit'] == commit and oid(commit)
                and oid(value['treeOid']), 'BATCH_SOURCE_INVALID')
        ref = batch_ref(value['commitRef'])
        key = commit, ref['sha256'], ref['bytes']
        if key not in self.commits:
            self.commits[key] = self.reader.blob(ref, git_kind='commit', git_oid=commit)
        expected_tree, parents = self.commits[key]
        require(expected_tree == value['treeOid'] and parents == self.parents.get(commit), 'BATCH_SOURCE_GIT_IDENTITY_INVALID')
        site = self.tree(expected_tree).get('site')
        require(site is None or site[0] == b'40000', 'BATCH_SOURCE_INVENTORY_INVALID')
        en = self.tree(site[1]).get('en') if site else None
        if en:
            require(en[0] == b'40000', 'BATCH_SOURCE_INVENTORY_INVALID')
            self.verify_subtree(en[1], True, set())

        def lookup(path):
            if path.startswith('site/en/'):
                if not en:
                    return None
                entry = en
                for name in path[len('site/en/'):].split('/'):
                    if not entry or entry[0] != b'40000':
                        return None
                    entry = self.tree(entry[1]).get(name)
                return entry[1] if entry and entry[0] in (b'100644', b'100755') else None
            entry = (b'40000', expected_tree)
            for name in path.split('/'):
                if not entry or entry[0] != b'40000' or entry[1] not in self.refs:
                    return None
                entry = self.tree(entry[1]).get(name)
            return entry[1] if entry and entry[0] in (b'100644', b'100755') else None

        return lookup

    def finish(self):
        require(len(self.trees) == len(self.refs) and self.reached_metadata == self.metadata, 'BATCH_INVENTORY_PROOF_ORPHAN')


def _batch_verify_commit_proof(proof, parents):
    offset = 0
    for commit, declared in parents.items():
        require(offset + 4 <= len(proof), 'BATCH_HISTORY_PROOF_INVALID')
        size = int.from_bytes(proof[offset:offset + 4], 'big')
        offset += 4
        require(size <= len(proof) - offset, 'BATCH_HISTORY_PROOF_INVALID')
        raw = proof[offset:offset + size]
        require(hashlib.sha1(f'commit {size}\0'.encode() + raw).hexdigest() == commit
                and _batch_git_commit(raw)[1] == declared, 'BATCH_HISTORY_PROOF_INVALID')
        offset += size
    require(offset == len(proof), 'BATCH_HISTORY_PROOF_INVALID')


def _batch_render_commits(parents, current, old_next, target, legacy=False):
    def reachable(tip):
        pending, visited = [tip], set()
        while pending:
            commit = pending.pop()
            if commit in visited:
                continue
            require(commit in parents, 'BATCH_HISTORY_INVALID')
            visited.add(commit)
            if not legacy or commit != current:
                pending.extend(parents[commit])
        return visited

    excluded = reachable(old_next)
    included = reachable(target)
    if not legacy:
        require(current in excluded and old_next in included, 'SOURCE_NOT_ANCESTOR')
        require(len(included) == len(parents), 'SOURCE_HISTORY_INCOMPLETE')
    interval = included - excluded
    return sorted((interval | {parent for point in interval for parent in parents[point]}) - {current, old_next, target})


_HISTORICAL_VARIABLE_EDITS = {
    ('Milvus', '{{var.product_name}}'),
    ('root:Milvus', '{{var.example_token}}'),
    ('localhost:19530', '{{var.example_endpoint}}'),
    ('http://localhost:19530', '{{var.example_endpoint}}'),
}


def _batch_historical_rules(raw):
    require(len(raw) <= 32768, 'BATCH_HISTORICAL_RULES_INVALID')
    table = batch_exact(batch_parse(raw, canonical=False), 'kind rules')
    require(table['kind'] == 'guides-historical-render-rules-v1' and type(table['rules']) is list and len(table['rules']) == 2,
            'BATCH_HISTORICAL_RULES_INVALID')
    index = {}
    previous_page = ''
    for rule in table['rules']:
        batch_exact(rule, 'pageId sourceFile rawOid rawSha256 commits markedOid renderSha256 edits')
        require(type(rule['pageId']) is str and re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', rule['pageId'])
                and previous_page < rule['pageId'] and _batch_inventory_path(rule['sourceFile']).startswith('site/en/')
                and rule['sourceFile'].endswith(('.md', '.mdx'))
                and oid(rule['rawOid']) and oid(rule['markedOid']) and rule['rawOid'] != rule['markedOid']
                and all(type(rule[k]) is str and DIGEST.fullmatch(rule[k]) for k in ('rawSha256', 'renderSha256')),
                'BATCH_HISTORICAL_RULES_INVALID')
        require(type(rule['edits']) is list and 0 < len(rule['edits']) <= 128, 'BATCH_HISTORICAL_RULES_INVALID')
        previous_offset, previous_end = -1, 0
        for edit in rule['edits']:
            batch_exact(edit, 'offset before after')
            offset = edit['offset']
            require(type(offset) is int and previous_offset < offset <= _BATCH_MAX and offset >= previous_end
                    and all(type(edit[k]) is str and len(edit[k].encode()) <= 128 for k in ('before', 'after')),
                    'BATCH_HISTORICAL_RULES_INVALID')
            marker = not edit['before'] and re.fullmatch(r'(?:<!-- doc:block:(?:start|end) id="[a-z0-9]+(?:-[a-z0-9]+)*" -->\n)+', edit['after'])
            require(marker or (edit['before'], edit['after']) in _HISTORICAL_VARIABLE_EDITS, 'BATCH_HISTORICAL_RULES_INVALID')
            previous_offset, previous_end = offset, offset + len(edit['before'].encode())
        commits = rule['commits']
        require(type(commits) is list and 0 < len(commits) <= 24 and all(oid(c) for c in commits),
                'BATCH_HISTORICAL_RULES_INVALID')
        for commit in batch_sorted(commits):
            key = (rule['pageId'], commit)
            require(key not in index, 'BATCH_HISTORICAL_RULES_INVALID')
            index[key] = rule
        previous_page = rule['pageId']
    require(len(index) == 24, 'BATCH_HISTORICAL_RULES_INVALID')
    return sha256(raw), index


def _batch_load_historical_rules():
    path = Path(__file__).with_name('historical-render-rules.json')
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), 'rb') as handle:
        before = os.fstat(handle.fileno())
        require(stat.S_ISREG(before.st_mode) and before.st_nlink == 1 and 0 < before.st_size <= 32768,
                'BATCH_HISTORICAL_RULES_INVALID')
        raw = handle.read(32769)
        identity = lambda st: (st.st_dev, st.st_ino, st.st_mode, st.st_size, st.st_mtime_ns, st.st_ctime_ns, st.st_nlink)
        require(len(raw) == before.st_size and identity(before) == identity(os.fstat(handle.fileno())) == identity(path.lstat()),
                'BATCH_HISTORICAL_RULES_INVALID')
    return _batch_historical_rules(raw)


def _batch_historical_metadata(content):
    # These two pinned Git blobs use a plain filename and a double-quoted title.
    # Accept only their unambiguous front-matter syntax.
    front = re.match(rb'---\r?\n(.*?)\r?\n---\r?\n', content, re.DOTALL)
    require(front, 'BATCH_HISTORICAL_METADATA_INVALID')
    ids = re.findall(rb'^id: ([A-Za-z0-9_-]+\.md)\r?$', front[1], re.MULTILINE)
    titles = re.findall(rb'^title: ("[^"\\\r\n]+")\r?$', front[1], re.MULTILINE)
    require(len(ids) == len(titles) == 1, 'BATCH_HISTORICAL_METADATA_INVALID')
    return dict(id=ids[0].decode(), title=json.loads(titles[0]))


def _batch_verify_historical_view(reader, registry, config, endpoints, observation, raw_tree, discovery_metadata):
    digest, rules = registry
    page, commit, source = config['pageId'], observation['commit'], config['sourceFile']
    rule = rules.get((page, commit))
    if commit in endpoints or rule is None:
        require('historicalView' not in observation, 'BATCH_HISTORICAL_VIEW_UNREGISTERED')
        return
    require(discovery_metadata is not None and 'historicalView' in observation and observation['sourceFile'] == source == rule['sourceFile']
            and observation['outputStatus'] == observation['imageStatus'] == 'observed', 'BATCH_HISTORICAL_VIEW_REQUIRED')
    witness = batch_exact(observation['historicalView'], 'rulesSha256 pageId sourceFile commit rawOid rawSha256 viewRef')
    ref = batch_ref(witness['viewRef'])
    require(witness == dict(rulesSha256=digest, pageId=page, sourceFile=source, commit=commit,
                            rawOid=rule['rawOid'], rawSha256=rule['rawSha256'], viewRef=ref)
            and ref['sha256'] == rule['renderSha256'], 'BATCH_HISTORICAL_VIEW_BINDING')
    roots = [entry for entry in raw_tree['entries'] if entry['path'] == source]
    require(len(roots) == 1 and roots[0]['oid'] == rule['rawOid'] and roots[0]['ref']['sha256'] == rule['rawSha256']
            and roots[0]['ref']['bytes'] <= 1024**2,
            'BATCH_HISTORICAL_VIEW_BINDING')
    # The caller has independently linked these raw entries to the commit's authenticated Git tree.
    original = reader.blob(roots[0]['ref'], raw_bytes=True)
    require(sha256(original) == rule['rawSha256'] and hashlib.sha1(f'blob {len(original)}\0'.encode() + original).hexdigest() == rule['rawOid'],
            'BATCH_HISTORICAL_VIEW_BINDING')
    projected = bytearray()
    cursor = 0
    for edit in rule['edits']:
        offset = edit['offset']
        before = edit['before'].encode()
        require(cursor <= offset <= len(original) and original.startswith(before, offset)
                and (before or not offset or original[offset - 1] == 10), 'BATCH_HISTORICAL_VIEW_EDIT')
        projected.extend(original[cursor:offset])
        projected.extend(edit['after'].encode())
        cursor = offset + len(before)
    projected.extend(original[cursor:])
    require(ref['bytes'] == len(projected) and sha256(projected) == rule['renderSha256']
            and reader.blob(ref, raw_bytes=True) == projected, 'BATCH_HISTORICAL_VIEW_BINDING')
    require(_batch_historical_metadata(original) == _batch_historical_metadata(projected) == discovery_metadata.get(rule['rawOid']),
            'BATCH_HISTORICAL_METADATA_INVALID')
    variables_candidates = [row for row in config['files'] if row['path'] in ('config/guides/en/Variables.json', 'shared-docs/guides/Variables.json')]
    require(len(variables_candidates) == 1, 'BATCH_HISTORICAL_DEPENDENCY_INVALID')
    variables_file = variables_candidates[0]
    variables = batch_parse(reader.blob(variables_file['ref'], raw_bytes=True), canonical=False)
    require(type(variables) is dict, 'BATCH_HISTORICAL_DEPENDENCY_INVALID')
    required = {value.decode() for value in re.findall(rb'\{\{var\.([a-z0-9_]+)\}\}', projected)}
    source_digests = {entry['path']: entry['ref']['sha256'] for entry in raw_tree['entries']}
    dependencies = observation['dependencies']
    for dep in batch_sorted(dependencies, lambda d: d['kind'] + ':' + d['identity']):
        batch_exact(dep, 'kind identity state sha256')
        require(dep['state'] == 'resolved' and type(dep['sha256']) is str and DIGEST.fullmatch(dep['sha256']),
                'BATCH_HISTORICAL_DEPENDENCY_INVALID')
        if dep['kind'] == 'fragment':
            require(source_digests.get(dep['identity']) == dep['sha256'], 'BATCH_HISTORICAL_DEPENDENCY_INVALID')
        else:
            require(dep['kind'] == 'variable', 'BATCH_HISTORICAL_DEPENDENCY_INVALID')
            if dep['identity'] in required:
                values = [v for k, v in variables.items() if k.lower() == dep['identity']]
                require(len(values) == 1 and type(values[0]) is str and sha256(json.dumps(
                    values[0], ensure_ascii=False).encode()) == dep['sha256'], 'BATCH_HISTORICAL_DEPENDENCY_INVALID')
                required.remove(dep['identity'])
    require(not required, 'BATCH_HISTORICAL_DEPENDENCY_INVALID')


_EQUIVALENCE_ERROR = 'BATCH_HISTORY_EQUIVALENCE_INVALID'
# ECMAScript whitespace for the same nonempty source/output check as the wire verifier.
_JS_TRIM = '\t\n\v\f\r \u00a0\u1680' + ''.join(map(chr, range(0x2000, 0x200b))) + '\u2028\u2029\u202f\u205f\u3000\ufeff'


def _batch_equivalent_source(raw, variables, dependencies):
    try:
        source = raw.decode('utf-8')
    except UnicodeDecodeError:
        raise Hold(_EQUIVALENCE_ERROR)
    require(source.strip(_JS_TRIM) and '\ufffd' not in source, _EQUIVALENCE_ERROR)
    used = {}

    def expand(match):
        key = match[1].lower()
        matches = [value for name, value in variables.items() if name.lower() == key]
        require(len(matches) == 1 and type(matches[0]) is str and re.fullmatch(r'[A-Za-z0-9_. -]{1,256}', matches[0]),
                _EQUIVALENCE_ERROR)
        value = matches[0]
        used[key] = dict(kind='variable', identity=key, state='resolved', sha256=sha256(json.dumps(value).encode()))
        return value

    expanded = re.sub(r'\{\{var\.([A-Za-z0-9_]+)\}\}', expand, source)
    require(dependencies == [used[key] for key in sorted(used)] and '{{' not in expanded
            and not re.search(r'!\[|<img', expanded, re.IGNORECASE | re.ASCII), _EQUIVALENCE_ERROR)


def _batch_verify_equivalent_intervals(reader, config, targets, endpoints, history, rules):
    aliases = [row for row in history['interval'] if 'equivalentTo' in row]
    if not aliases:
        return
    require('inventoryProofRef' in history and 'commitProofRef' in history, _EQUIVALENCE_ERROR)
    files = {row['path']: row for row in config['files']}
    prefix = 'shared-docs/guides/pages/' + config['pageId'] + '/'
    source = config['sourceFile']
    canonical_variables = 'config/guides/en/Variables.json'
    legacy_variables = 'shared-docs/guides/Variables.json'
    require(not (canonical_variables in files and legacy_variables in files), _EQUIVALENCE_ERROR)
    variables_path = canonical_variables if canonical_variables in files else legacy_variables
    require({name[len(prefix):] for name in files if name.startswith(prefix)} == {'lock.yaml', 'page.yaml'}
            and variables_path in files and all(re.fullmatch(r'[A-Za-z0-9_./-]+', path)
            for path in [source] + [target['path'] for target in targets]), _EQUIVALENCE_ERROR)
    expected = ['schema_version: 1', 'source:', '  file: ' + source, 'publish:']
    for target in targets:
        expected.extend(['  - manual: ' + target['manual'], '    path: ' + target['path']])
    yaml_bytes = reader.blob(files[prefix + 'page.yaml']['ref'], raw_bytes=True)
    require([line for line in yaml_bytes.split(b'\n') if line] == [s.encode() for s in expected], _EQUIVALENCE_ERROR)
    variables = batch_parse(reader.blob(files[variables_path]['ref'], raw_bytes=True), canonical=False)
    require(type(variables) is dict, _EQUIVALENCE_ERROR)
    natives = {row['commit']: row for row in history['interval'] if 'equivalentTo' not in row}
    verified = set()

    def root(row):
        # The main interval loop authenticates each of these root OIDs against the
        # Git commit object and verifies its inventory and all raw source entries.
        return reader.object(row['inventoryRef'], 'kind commit treeOid commitRef absentPaths')['treeOid']

    def measured(row):
        return {k: v for k, v in row.items() if k not in ('commit', 'equivalentTo', 'inventoryRef', 'rawRef')}

    for alias in aliases:
        require(oid(alias['equivalentTo']), _EQUIVALENCE_ERROR)
        native = natives.get(alias['equivalentTo'])
        require(native is not None and all(row['commit'] not in endpoints and 'historicalView' not in row
                and (config['pageId'], row['commit']) not in rules for row in (alias, native))
                and root(alias) == root(native), _EQUIVALENCE_ERROR)
        entries = reader.object(alias['rawRef'], 'commit entries')['entries']
        require(batch_canonical(measured(alias)) == batch_canonical(measured(native))
                and batch_canonical(entries) == batch_canonical(reader.object(native['rawRef'], 'commit entries')['entries']),
                _EQUIVALENCE_ERROR)
        if native['commit'] in verified:
            continue
        require(alias['sourceFile'] == source and len(entries) == 1 and entries[0]['path'] == source
                and alias['outputStatus'] == alias['imageStatus'] == 'observed'
                and sorted((m['manual'], m['path']) for m in alias['manuals']) ==
                    sorted((m['manual'], m['path']) for m in targets), _EQUIVALENCE_ERROR)
        _batch_equivalent_source(reader.blob(entries[0]['ref'], raw_bytes=True), variables, alias['dependencies'])
        require(reader.blob(alias['imagesRef'], parse=True) == [dict(role=role, images=[]) for role in ('current', 'oldNext', 'target')]
                and reader.object(alias['diagnosticsRef'], 'errors rawErrors reasons') == dict(errors=[], rawErrors=[], reasons=[]),
                _EQUIVALENCE_ERROR)
        verified.add(native['commit'])


_POST_PREPROCESS_RENDER_ERRORS = frozenset({
    'PRODUCT_NAME_FOUND',
    'ANCHOR_NOT_FOUND',
    'LINK_UNRESOLVED',
    'LINK_UNKNOWN_FORM',
    'TABS_REQUIRED_MISSING',
    'TABS_UNKNOWN_LANGUAGE',
    'IMAGE_FETCH_FAILED',
})
_COLLATERAL_RENDER_ERRORS = _POST_PREPROCESS_RENDER_ERRORS | frozenset({'TRANSFORM_TARGET_NOT_FOUND'})


def _batch_non_consumable_repo_path(path):
    # Shared-docs reads Variables.json exclusively from zdoc (config/guides/en/Variables.json, or legacy shared-docs/guides/Variables.json),
    # never from upstream milvus-docs (site/en/Variables.json, also ignored by Milvus discovery).
    # Upstream root scripts, manifests, and editor/agent config directories are never consumed by page builds.
    return (path.startswith(('.github/', '.skills/', '.agents/', '.claude/', '.codex/', '.opencode/',
                             'scripts/', 'site/zh-CN/', 'site/en/menuStructure/'))
            or path in ('site/en/Variables.json', '.gitignore', 'AGENTS.md', 'CONTRIBUTING.md', 'LICENSE', 'README.md',
                        'check-link.js', 'package.json', 'package-lock.json', 'replace-image-paths.js',
                        'replace-paths.sh', 'version.json'))


def _batch_old_absence(parents, old, roots, absent):
    earlier, todo = set(), [old]
    while todo:
        commit = todo.pop()
        if commit not in earlier:
            earlier.add(commit)
            require(commit in parents, 'BATCH_HISTORY_INPUT_INVALID')
            todo.extend(parents[commit])
    joins = set()
    for commit, ps in parents.items():
        if commit in earlier:
            continue
        if commit in absent:
            if not ps or not all(p in absent for p in ps):
                return set()
        elif absent.intersection(ps):
            if len(ps) != 2 or ps[1] not in absent or not roots.get(commit) or roots[commit] != roots.get(ps[0]):
                return set()
            joins.add(commit)
    return joins if roots.get(old) else set()


def _batch_closed_mdx_inputs(reader, config, raw, dependencies):
    reason = 'BATCH_HISTORY_INPUT_INVALID'
    entries = {e['path']: e for e in raw['entries']}
    prefix = 'shared-docs/guides/pages/' + config['pageId'] + '/'
    files = {f['path']: f['ref'] for f in config['files']}
    variables = [files[k] for k in ('config/guides/en/Variables.json', 'shared-docs/guides/Variables.json') if k in files]
    require(len(variables) == 1, reason)
    values = batch_parse(reader.blob(variables[0], raw_bytes=True), canonical=False)
    require(type(values) is dict, reason)
    token = re.compile(r'\{\{(fragments/[a-zA-Z0-9_./-]+\.md|var\.[a-zA-Z0-9_]+)\}\}')

    def text(ref):
        source = reader.blob(ref, raw_bytes=True).decode('utf-8', errors='replace')
        rust = False
        for line in re.split(r'\r?\n', source):
            if re.fullmatch(r'```rust[ \t]*', line):
                rust = True
            if re.fullmatch(r'```[ \t]*', line):
                rust = False
            stripped = re.sub(r'\bvec!\[(?![^\]\n]*\]\s*[(\[])', '', line, flags=re.ASCII) if rust else line
            require(not re.search(r'!\[|<\s*(?:img|image|picture|source)\b', stripped, re.IGNORECASE | re.ASCII), reason)
        return source

    def unsupported(source):
        return re.search(r'\{\{\s*(?:var\.|fragments)', source, re.IGNORECASE | re.ASCII)

    require(not any(unsupported(text(ref)) for path, ref in files.items() if path.startswith(prefix)), reason)
    root = config['sourceFile']
    seen, pending, expected = set(), [root], {}
    while pending:
        path = pending.pop()
        if path in seen:
            continue
        seen.add(path)
        require(path in entries, reason)
        source = text(entries[path]['ref'])
        require(source.strip(_JS_TRIM) and '\ufffd' not in source and not unsupported(token.sub('', source)), reason)
        for name in token.findall(source):
            if name.startswith('fragments/'):
                key = 'site/en/' + name
                require(key in entries and key != root, reason)
                expected['fragment:' + key] = dict(kind='fragment', identity=key, state='resolved', sha256=entries[key]['ref']['sha256'])
                pending.append(key)
            else:
                key = name[4:].lower()
                matches = [v for k, v in values.items() if k.lower() == key]
                require(len(matches) == 1 and isinstance(matches[0], str) and re.fullmatch(r'[a-zA-Z0-9_. -]{1,256}', matches[0]), reason)
                expected['variable:' + key] = dict(kind='variable', identity=key, state='resolved', sha256=sha256(json.dumps(matches[0]).encode()))
    require(seen == set(entries) and dependencies == [expected[k] for k in sorted(expected)], reason)


def _batch_material(reader, retained, base, *, collateral_history=None, pre_old_next_history=None, collateral_errors=None, source_traces=None, historical_rules=None, namespace_sources=None, source_ledger=None):
    batch_exact(retained, 'pageId requestSha256 requestBytes responseSha256 responseBytes materialRef materialDigest')
    header = reader.blob(retained['materialRef'], parse=True)
    fields = 'kind base pageId configRef lockRef targets current oldNext rawMaterialRefs inventoryRefs historyRef renderedManualRefs imagesRef projectionRef diagnosticsRef'
    origin = base['origin']
    isolated_candidate = origin['kind'] == 'observed' and origin.get('purpose') == 'isolated-candidate'
    if isolated_candidate or (origin['kind'] == 'replay' and 'detailRef' in header):
        fields += ' detailRef'
    batch_exact(header, fields)
    require(header['kind'] == 'guides-batch-material-v1' and header['base'] == base
            and header['pageId'] == retained['pageId'] and batch_digest('material', header) == retained['materialDigest'], 'BATCH_MATERIAL_BINDING_INVALID')
    for key, maximum in (('requestBytes', 32 * 1024**2), ('responseBytes', 128 * 1024**2)):
        require(type(retained[key]) is int and 0 < retained[key] <= maximum, 'BATCH_LAUNCH_BINDING_INVALID')
    require(all(DIGEST.fullmatch(retained[k]) for k in ('requestSha256', 'responseSha256')), 'BATCH_LAUNCH_BINDING_INVALID')
    _batch_targets(header['targets'])
    config = reader.object(header['configRef'], 'pageId sourceFile repository track registry files namespaceRef')
    require(config['pageId'] == header['pageId'] and config['repository'] == 'https://github.com/milvus-io/milvus-docs'
            and config['track'] == 'v3.0.x', 'BATCH_CONFIG_INVALID')
    batch_sorted(config['registry'], lambda p: p['pageId'])
    for page in config['registry']:
        batch_exact(page, 'pageId sourceFile targets current oldNext')
        _batch_targets(page['targets'])
        require(oid(page['current']) and oid(page['oldNext']), 'BATCH_CONFIG_INVALID')
    configured = [p for p in config['registry'] if p['pageId'] == header['pageId']]
    require(len(configured) == 1 and configured[0]['current'] == header['current'] and configured[0]['oldNext'] == header['oldNext']
            and configured[0]['targets'] == header['targets'] and configured[0]['sourceFile'] == config['sourceFile'], 'BATCH_CONFIG_INVALID')
    batch_sorted(config['files'], lambda f: f['path'])
    for file in config['files']:
        batch_exact(file, 'path oid ref')
        batch_path(file['path'])
        require(reader.blob(file['ref'])[1] == file['oid'], 'BATCH_CONFIG_INVALID')
    lock = next((f for f in config['files'] if f['path'] == f"shared-docs/guides/pages/{header['pageId']}/lock.yaml"), None)
    require(lock and lock['ref'] == header['lockRef'], 'BATCH_CONFIG_INVALID')
    reader.blob(header['lockRef'])
    namespace = reader.blob(config['namespaceRef'], parse=True)
    require(type(namespace) is dict, 'BATCH_NAMESPACE_INVALID')
    ns_opt = ' controlPlaneSource' if 'controlPlaneSource' in namespace else ''
    batch_exact(namespace, 'commit activeRef snapshotRef outputs' + ns_opt)
    if ns_opt:
        require(namespace['controlPlaneSource'] in ('git-toc', 'feishu-snapshot'), 'BATCH_NAMESPACE_INVALID')
    if namespace_sources is not None:
        namespace_sources[header['pageId']] = namespace.get('controlPlaneSource')
    require(namespace['commit'] == base['pins']['dev'], 'BATCH_NAMESPACE_INVALID')
    reader.blob(namespace['activeRef'])
    reader.blob(namespace['snapshotRef'])
    batch_sorted(namespace['outputs'], lambda o: o['manual'] + ':' + o['path'])
    for output in namespace['outputs']:
        batch_exact(output, 'manual path oid ref')
        require(reader.blob(output['ref'])[1] == output['oid'], 'BATCH_NAMESPACE_INVALID')

    def raw_tree(ref, commit):
        tree = reader.object(ref, 'commit entries')
        require(tree['commit'] == commit, 'BATCH_SOURCE_INVALID')
        batch_sorted(tree['entries'], lambda e: e['path'])
        for entry in tree['entries']:
            batch_exact(entry, 'path oid ref')
            batch_path(entry['path'])
            require(reader.blob(entry['ref'])[1] == entry['oid'], 'BATCH_SOURCE_INVALID')
        if source_traces is not None:
            paths = {entry['path']: entry['oid'] for entry in tree['entries']}
            prior = source_traces.setdefault(commit, {})
            require(all(path not in prior or prior[path] == value for path, value in paths.items()), 'BATCH_SOURCE_INVALID')
            prior.update(paths)
        return tree

    # Histories and their tree index can be large. Keep their parsed forms only
    # for this page and revalidate the original CAS bytes if another page needs them.
    history = reader.blob(header['historyRef'], parse=True, transient=True)
    compact = 'inventoryProofRef' in history
    exact_history = 'commitProofRef' in history
    if exact_history:
        require(compact, 'BATCH_HISTORY_PROOF_INVALID')
    else:
        require(base['origin']['kind'] == 'replay', 'BATCH_HISTORY_PROOF_REQUIRED')
    fields = 'commits interval'
    if compact:
        fields += ' inventoryProofRef'
    if exact_history:
        fields += ' commitProofRef'
    batch_exact(history, fields)
    require(type(history['commits']) is list and len(history['commits']) <= 50000, 'BATCH_HISTORY_INVALID')
    parents = {}
    for commit in batch_sorted(history['commits'], lambda c: c['oid']):
        batch_exact(commit, 'oid parents')
        require(oid(commit['oid']) and len(set(commit['parents'])) == len(commit['parents']) and all(oid(v) for v in commit['parents']), 'BATCH_HISTORY_INVALID')
        parents[commit['oid']] = commit['parents']
    if exact_history:
        _batch_verify_commit_proof(reader.blob(history['commitProofRef'], raw_bytes=True), parents)
    git_inventory = None
    if historical_rules is None:
        historical_rules = _batch_load_historical_rules()
    discovery_metadata = None
    if compact:
        proof = reader.object(history['inventoryProofRef'], 'trees discovery', transient=True)
        git_inventory = _BatchGitInventory(reader, proof, parents)
        if exact_history:
            roots = {r['rawOid'] for (page, _), r in historical_rules[1].items() if page == header['pageId']}
            discovery_metadata = {r['oid']: r['metadata'] for r in proof['discovery'] if r['oid'] in roots}
        del proof
    inventories = {}
    consumed = {config['sourceFile']} if config['sourceFile'].startswith('site/en/') else set()

    def inventory(ref, commit):
        if git_inventory:
            value = reader.object(ref, 'kind commit treeOid commitRef absentPaths')
            lookup = git_inventory.inventory(value, commit)
        else:
            value = reader.object(ref, 'commit treeOid entries absentPaths discoveryRef')
            require(value['commit'] == commit and oid(value['treeOid']), 'BATCH_SOURCE_INVALID')
            batch_sorted(value['entries'], lambda e: e['path'])
            for entry in value['entries']:
                batch_exact(entry, 'path oid mode')
                require(oid(entry['oid']) and entry['mode'] in ('100644', '100755'), 'BATCH_SOURCE_INVALID')
            lookup = {e['path']: e['oid'] for e in value['entries']}.get
            reader.blob(value['discoveryRef'])
        batch_sorted(value['absentPaths'])
        verify_path = _batch_inventory_path if git_inventory else batch_path
        require(all(lookup(verify_path(path)) is None for path in value['absentPaths']), 'BATCH_SOURCE_ABSENCE_INVALID')
        inventories[ref['sha256']] = lookup, value['absentPaths']
        return lookup

    nonempty_manuals = set()

    def manual(ref, expected, nonempty_error=None):
        fields = 'manual path markdown output headings references'
        value = reader.object(ref, fields)
        cache_key = (ref['sha256'], nonempty_error)
        check_text = nonempty_error and cache_key not in nonempty_manuals
        if check_text and (not value['markdown'] or not value['output']):
            # Earlier references can already have released the cached text below.
            value = reader.object(ref, fields, transient=True)
        require(value['manual'] == expected['manual'] and value['path'] == expected['path'] and type(value['output']) is str
                and type(value['markdown']) is str and type(value['headings']) is list and type(value['references']) is list, 'BATCH_MANUAL_INVALID')
        if check_text:
            trim = _JS_TRIM if nonempty_error == _EQUIVALENCE_ERROR else None
            require(value['markdown'].strip(trim) and value['output'].strip(trim), nonempty_error)
            nonempty_manuals.add(cache_key)
        # Only identity/extent is reused after this validation. Drop large text.
        value['markdown'], value['output'] = '', ''

    def images(ref, historical_commit=None, git_lookup=None, endpoint_lookups=None, allow_missing_external=False):
        value = reader.blob(ref, parse=True)
        require(type(value) is list and len(value) == 3, 'BATCH_IMAGE_INVALID')
        for index, group in enumerate(value):
            batch_exact(group, 'role images')
            require(group['role'] == ('current', 'oldNext', 'target')[index], 'BATCH_IMAGE_INVALID')
            seen_images = set()
            for image in group['images']:
                batch_exact(image, 'original origin observed emitted uses ref')
                key = batch_canonical([image['original'], image['origin']])
                require(key not in seen_images, 'BATCH_IMAGE_INVALID')
                seen_images.add(key)
                if allow_missing_external and image['origin'].get('kind') == 'external' and image['ref'] is None and image['observed'] is None:
                    continue
                require(image['ref'] and image['observed'], 'BATCH_IMAGE_INVALID')
                require(image['ref']['sha256'] == image['observed']['sha256'] == image['emitted']['sha256']
                        and image['ref']['bytes'] == image['observed']['bytes'], 'BATCH_IMAGE_INVALID')
                if historical_commit is not None:
                    origin = image['origin']
                    if origin['kind'] == 'repository':
                        batch_exact(origin, 'kind commit path')
                        require(origin['commit'] == historical_commit
                                and git_lookup(batch_path(origin['path'])) == reader.blob(image['ref'])[1], 'BATCH_IMAGE_INVALID')
                    else:
                        batch_exact(origin, 'kind uri policy')
                        require(origin['kind'] == 'external' and origin['policy'] == 'paired-read', 'BATCH_IMAGE_INVALID')
                elif endpoint_lookups is not None and image['origin'].get('kind') == 'repository':
                    origin = image['origin']
                    batch_exact(origin, 'kind commit path')
                    require(origin['commit'] == commits[index]
                            and endpoint_lookups[index](batch_path(origin['path'])) == reader.blob(image['ref'])[1], 'BATCH_IMAGE_GIT_IDENTITY_INVALID')
                reader.blob(image['ref'])

    page_prefix = f"shared-docs/guides/pages/{header['pageId']}/"
    local_transform_uses_fragment = any(
        b'{{fragments/' in reader.blob(file['ref'], raw_bytes=True)
        for file in config['files']
        if file['path'].startswith(page_prefix) and not file['path'].endswith(('/page.yaml', '/lock.yaml'))
    )
    commits = [header['current'], header['oldNext'], base['pins']['source']]
    trees = []
    endpoint_lookups = []
    raw_by_commit = {}
    for index, role in enumerate(('current', 'oldNext', 'target')):
        edge, inv = header['rawMaterialRefs'][index], header['inventoryRefs'][index]
        batch_exact(edge, 'role commit ref')
        batch_exact(inv, 'role commit ref')
        require(edge['role'] == inv['role'] == role and edge['commit'] == inv['commit'] == commits[index], 'BATCH_SOURCE_INVALID')
        tree, listing = raw_tree(edge['ref'], commits[index]), inventory(inv['ref'], commits[index])
        require(all(listing(f['path']) == f['oid'] for f in tree['entries']), 'BATCH_SOURCE_INVALID')
        consumed.update(f['path'] for f in tree['entries'])
        raw_by_commit[commits[index]] = [(f['path'], f['oid']) for f in tree['entries']]
        trees.append(tree)
        endpoint_lookups.append(listing)
    batch_sorted(history['interval'], lambda o: o['commit'])
    _batch_verify_equivalent_intervals(reader, config, header['targets'], commits, history, historical_rules[1])
    interval_raws = []
    for observation in history['interval']:
        fields = 'commit sourceFile rawRef inventoryRef manuals imagesRef diagnosticsRef dependencies outputStatus imageStatus'
        if 'inputProof' in observation:
            fields += ' inputProof'
        if 'equivalentTo' in observation:
            fields += ' equivalentTo'
        batch_exact(observation, fields + (' historicalView' if 'historicalView' in observation else ''))
        raw = raw_tree(observation['rawRef'], observation['commit'])
        raw_by_commit[observation['commit']] = [(f['path'], f['oid']) for f in raw['entries']]
        interval_raws.append((observation, raw))
    def is_ancestor(ancestor, descendant):
        pending, seen = [descendant], set()
        while pending:
            current = pending.pop()
            if current == ancestor and current in parents:
                return True
            if current in seen:
                continue
            seen.add(current)
            if current not in parents:
                return False
            pending.extend(parents[current])
        return False

    missing = {o['commit'] for o, _ in interval_raws if o.get('inputProof', {}).get('kind') == 'absent-root-v1'}
    joins = set()
    if missing:
        roots = {c: dict(entries).get(config['sourceFile']) for c, entries in raw_by_commit.items()}
        joins = _batch_old_absence(parents, commits[1], roots, missing)
        require((joins or collateral_history is not None) and source_ledger is not None, 'BATCH_HISTORY_INPUT_INVALID')
        for edge in source_ledger:
            if edge['commit'] not in joins or header['pageId'] not in edge['rangeIds']:
                continue
            for path in (edge['oldPath'], edge['newPath']):
                if path is None:
                    continue
                require(path != config['sourceFile'] and not path.startswith('site/en/fragments/')
                        and (path.startswith('site/en/') and path.endswith(('.md', '.mdx')) or _batch_non_consumable_repo_path(path)),
                        'OLD_BRANCH_MERGE_INPUT_UNPROVEN')
    for observation, raw in interval_raws:
        listing = inventory(observation['inventoryRef'], observation['commit'])
        if git_inventory:
            require(all(listing(f['path']) == f['oid'] for f in raw['entries']), 'BATCH_SOURCE_INVALID')
            consumed.update(f['path'] for f in raw['entries'])
        _batch_verify_historical_view(reader, historical_rules, config, commits, observation, raw, discovery_metadata)
        historical_view = 'historicalView' in observation
        if historical_view:
            targets = sorted((row['manual'], row['path']) for row in header['targets'])
            require(len(targets) == 2 and [row[0] for row in targets] == ['guides', 'guides-byoc']
                    and sorted((row['manual'], row['path']) for row in observation['manuals']) == targets,
                    'BATCH_HISTORICAL_VIEW_BINDING')
        diagnostics = reader.object(observation['diagnosticsRef'], 'errors rawErrors reasons')
        errors = diagnostics['errors'] + diagnostics['rawErrors']
        has_image_fetch_failed = any(e['code'] == 'IMAGE_FETCH_FAILED' for e in diagnostics['errors'])
        pre_old_next_commit = not is_ancestor(commits[1], observation['commit'])
        pre_old_next_side_branch = pre_old_next_history is not None and pre_old_next_commit
        collateral_interval = ((collateral_history is not None or pre_old_next_side_branch)
                               and observation['sourceFile'] == config['sourceFile']
                               and any(entry['path'] == config['sourceFile'] for entry in raw['entries'])
                               and not diagnostics['rawErrors'] and not diagnostics['reasons'] and diagnostics['errors']
                               and all(e['code'] in _COLLATERAL_RENDER_ERRORS for e in diagnostics['errors'])
                               and all(d['state'] == 'resolved' for d in observation['dependencies'])
                               and (observation['outputStatus'] == 'error' and observation['imageStatus'] == 'unavailable'
                                    or has_image_fetch_failed and observation['outputStatus'] == 'observed' and observation['imageStatus'] == 'unavailable'))
        recovered = False
        if 'inputProof' in observation:
            proof = batch_exact(observation['inputProof'], 'kind reads')
            absent = proof['kind'] == 'absent-root-v1'
            expected = 'CONFIG_SOURCE_NOT_FOUND' if absent else 'ADAPT_MDX_INVALID'
            require(exact_history and proof['kind'] in ('absent-root-v1', 'mdx-inputs-v1')
                    and not historical_view and 'equivalentTo' not in observation and observation['sourceFile'] == config['sourceFile']
                    and observation['outputStatus'] == 'error' and observation['imageStatus'] == 'unavailable'
                    and not diagnostics['rawErrors'] and not diagnostics['reasons'] and diagnostics['errors']
                    and all(e['code'] == expected for e in diagnostics['errors'])
                    and all(entry in proof['reads'] for entry in raw['entries']), 'BATCH_HISTORY_INPUT_INVALID')
            batch_sorted(proof['reads'], lambda f: f['path'])
            for entry in proof['reads']:
                batch_exact(entry, 'path oid ref')
                path = batch_path(entry['path'])
                require(path.startswith('site/en/') and listing(path) == entry['oid'] == reader.blob(entry['ref'])[1],
                        'BATCH_HISTORY_INPUT_INVALID')
            if absent:
                require(not proof['reads'] and not raw['entries'] and not observation['dependencies'] and (pre_old_next_commit or collateral_history is not None)
                        and config['sourceFile'] in inventories[observation['inventoryRef']['sha256']][1]
                        and (collateral_history is not None or pre_old_next_history is not None), 'BATCH_HISTORY_INPUT_INVALID')
            else:
                _batch_closed_mdx_inputs(reader, config, raw, observation['dependencies'])
                require(all(any(entry['path'] == config['sourceFile'] for entry in tree['entries']) for tree in trees),
                        'BATCH_HISTORY_INPUT_INVALID')
                recovered = True
            collateral_interval = True
        if collateral_interval:
            if observation['outputStatus'] == 'error':
                require(sorted((row['manual'], row['path']) for row in observation['manuals']) ==
                        sorted((row['manual'], row['path']) for row in header['targets']),
                        'BATCH_COLLATERAL_HISTORY_INVALID')
                for row in observation['manuals']:
                    batch_exact(row, 'manual path ref')
                    leaf = reader.object(row['ref'], 'manual path markdown output headings references')
                    require(leaf == dict(manual=row['manual'], path=row['path'], markdown='', output=None,
                                         headings=[], references=[]), 'BATCH_COLLATERAL_HISTORY_INVALID')
            else:
                for output in observation['manuals']:
                    batch_exact(output, 'manual path ref')
                    manual(output['ref'], output)
            if not has_image_fetch_failed:
                require(reader.blob(observation['imagesRef'], parse=True) ==
                        [dict(role=role, images=[]) for role in ('current', 'oldNext', 'target')], 'BATCH_COLLATERAL_HISTORY_INVALID')
            first_parent = (parents.get(observation['commit']) or [None])[0]
            same_raw_as_first_parent = (not local_transform_uses_fragment and first_parent is not None
                                        and first_parent in raw_by_commit
                                        and raw_by_commit[first_parent] == raw_by_commit[observation['commit']])
            if recovered:
                # Endpoint diagnostics are checked independently below.
                pass
            elif pre_old_next_commit or observation['commit'] in missing:
                if collateral_history is not None:
                    collateral_history.add(observation['commit'])
                else:
                    pre_old_next_history.add(observation['commit'])
            elif same_raw_as_first_parent and collateral_errors is not None:
                collateral_errors.extend(e['code'] for e in diagnostics['errors'])
            else:
                collateral_history.add(observation['commit'])
        else:
            require(observation['outputStatus'] == observation['imageStatus'] == 'observed'
                    and not errors and not diagnostics['reasons']
                    and all(d['state'] == 'resolved' for d in observation['dependencies']), 'BATCH_INTERVAL_OBSERVATION_INVALID')
            for output in observation['manuals']:
                batch_exact(output, 'manual path ref')
                manual(output['ref'], output, _EQUIVALENCE_ERROR if 'equivalentTo' in observation else
                       'BATCH_HISTORICAL_VIEW_BINDING' if historical_view else None)
        images(observation['imagesRef'], observation['commit'] if historical_view else None, listing,
               allow_missing_external=collateral_interval and has_image_fetch_failed)
    if git_inventory:
        require([o['commit'] for o in history['interval']] == _batch_render_commits(parents, *commits, legacy=not exact_history),
                'BATCH_HISTORY_INVALID')
        paths = sorted(consumed, key=lambda path: path.encode('utf-8'))
        for lookup, absent in inventories.values():
            require(absent == [path for path in paths if lookup(path) is None], 'BATCH_SOURCE_ABSENCE_INVALID')
    diagnostics = reader.object(header['diagnosticsRef'], 'errors rawErrors reasons')
    projection = reader.object(header['projectionRef'], 'pageId observations promotionAnchors sourceAnchors')
    require(projection['pageId'] == header['pageId'] and len(projection['observations']) == 3, 'BATCH_PROJECTION_INVALID')
    target_missing = (exact_history and not trees[2]['entries'] and endpoint_lookups[2](config['sourceFile']) is None
                      and config['sourceFile'] in inventories[header['inventoryRefs'][2]['ref']['sha256']][1]
                      and projection['observations'][2]['outputStatus'] == 'error'
                      and any(e['code'] == 'CONFIG_SOURCE_NOT_FOUND' for e in diagnostics['errors']))
    def endpoint_error(error):
        return error['code'] in _COLLATERAL_RENDER_ERRORS or target_missing and error['code'] == 'CONFIG_SOURCE_NOT_FOUND'
    collateral_endpoint = (collateral_errors is not None and not local_transform_uses_fragment
                           and not diagnostics['rawErrors'] and not diagnostics['reasons'] and bool(diagnostics['errors'])
                           and all(endpoint_error(e) for e in diagnostics['errors']))
    endpoint_has_image_fetch_failed = collateral_endpoint and any(e['code'] == 'IMAGE_FETCH_FAILED' for e in diagnostics['errors'])
    if collateral_endpoint:
        collateral_errors.extend(e['code'] for e in diagnostics['errors'])
    else:
        require(diagnostics == {'errors': [], 'rawErrors': [], 'reasons': []}, 'BATCH_MATERIAL_DIAGNOSTICS')
    role_status = {}
    for index, observation in enumerate(projection['observations']):
        batch_exact(observation, 'role commit sourceFile consumed manuals dependencies outputStatus imageStatus hasChannelRules')
        role_name = ('current', 'oldNext', 'target')[index]
        require(observation['role'] == role_name and observation['commit'] == commits[index]
                and observation['consumed'] == trees[index]['entries'], 'BATCH_PROJECTION_INVALID')
        if collateral_endpoint:
            require((index == 2 and target_missing or any(entry['path'] == config['sourceFile'] for entry in trees[index]['entries']))
                    and all(d['state'] == 'resolved' for d in observation['dependencies'])
                    and (observation['outputStatus'] == observation['imageStatus'] == 'observed'
                         or observation['outputStatus'] == 'error' and observation['imageStatus'] == 'unavailable'
                         or endpoint_has_image_fetch_failed and observation['outputStatus'] == 'observed' and observation['imageStatus'] == 'unavailable'),
                    'BATCH_PROJECTION_INVALID')
        else:
            require(observation['outputStatus'] == observation['imageStatus'] == 'observed', 'BATCH_PROJECTION_INVALID')
        role_status[role_name] = observation['outputStatus']
        for output in observation['manuals']:
            require(any(r['role'] == observation['role'] and all(r[k] == output[k] for k in ('manual', 'path', 'ref')) for r in header['renderedManualRefs']), 'BATCH_PROJECTION_INVALID')
    for output in header['renderedManualRefs']:
        batch_exact(output, 'role manual path ref')
        if collateral_endpoint and role_status.get(output['role']) == 'error':
            leaf = reader.object(output['ref'], 'manual path markdown output headings references')
            require(leaf == dict(manual=output['manual'], path=output['path'], markdown='', output=None,
                                 headings=[], references=[]), 'BATCH_MANUAL_INVALID')
        else:
            manual(output['ref'], output)
    images(header['imagesRef'], endpoint_lookups=endpoint_lookups if git_inventory else None, allow_missing_external=endpoint_has_image_fetch_failed)
    if git_inventory:
        git_inventory.finish()
    if 'detailRef' in header:
        detail = reader.object(header['detailRef'], 'kind pageId configPaths targets observations')
        require(detail['kind'] == 'guides-batch-material-detail-v1' and detail['pageId'] == header['pageId']
                and sorted(detail['targets'], key=lambda t: t['manual']) == header['targets']
                and len(detail['observations']) == 3, 'BATCH_MATERIAL_DETAIL_INVALID')
        files = {file['path']: file['ref']['sha256'] for file in config['files']}
        batch_sorted(detail['configPaths'])
        require(detail['configPaths'] and all(p in files for p in detail['configPaths']), 'BATCH_MATERIAL_DETAIL_INVALID')
        for i, endpoint in enumerate(detail['observations']):
            batch_exact(endpoint, 'role commit buildLock engine localInputs blocks diagnosticsRef')
            missing_root = i == 2 and target_missing and collateral_endpoint
            if missing_root:
                require(endpoint['engine'] is None and not endpoint['blocks'], 'BATCH_MATERIAL_DETAIL_INVALID')
            else:
                engine = batch_exact(endpoint['engine'], 'name version')
                require(all(isinstance(v, str) and v for v in engine.values()), 'BATCH_MATERIAL_DETAIL_INVALID')
            require(endpoint['role'] == projection['observations'][i]['role'] and endpoint['commit'] == commits[i]
                    and endpoint['buildLock'] == {'current': commits[0], 'next': commits[1 if i == 1 else 2]}, 'BATCH_MATERIAL_DETAIL_INVALID')
            batch_sorted(endpoint['localInputs'], lambda f: f['file'])
            inputs = {batch_exact(f, 'file sha256')['file']: f['sha256'] for f in endpoint['localInputs']}
            require(set(detail['configPaths']) <= set(inputs) and all(files.get(p) == v for p, v in inputs.items()), 'BATCH_MATERIAL_DETAIL_INVALID')
            for block in endpoint['blocks']:
                batch_exact(block, 'id type startLine endLine languages summary')
                require(block['type'] in ('markdown', 'code-group') and 0 < block['startLine'] <= block['endLine']
                        and isinstance(block['summary'], str) and isinstance(block['languages'], list)
                        and all(v is None or isinstance(v, str) for v in block['languages']), 'BATCH_MATERIAL_DETAIL_INVALID')
            endpoint_diagnostics = reader.object(endpoint['diagnosticsRef'], 'errors rawErrors reasons')
            if collateral_endpoint:
                require(not endpoint_diagnostics['rawErrors'] and not endpoint_diagnostics['reasons']
                        and all(endpoint_error(e) for e in endpoint_diagnostics['errors']),
                        'BATCH_MATERIAL_DIAGNOSTICS')
            else:
                require(endpoint_diagnostics == {'errors': [], 'rawErrors': [], 'reasons': []}, 'BATCH_MATERIAL_DIAGNOSTICS')
    return header, [p['pageId'] for p in config['registry']]


def _batch_verify_source_edge_proofs(reader, report, ledger, history, *, rewrites=None):
    """Validate narrow merged feature exceptions from retained raw evidence."""
    pairs, copies, at_locks = {}, [], []
    fields = 'commit parent oldPath newPath oldOid newOid oldMode newMode rangeIds associationResult introductionOid seedKey evidenceRefs evidence reasons'
    for index, edge in enumerate(ledger):
        restored = edge.get('associationResult') == 'restored'
        copied = edge.get('associationResult') == 'copied'
        at_lock = 'atLockRef' in edge
        require(not at_lock or edge['associationResult'] == 'complete', 'BATCH_SOURCE_EDGE_PROOF_INVALID')
        batch_exact(edge, fields + (' restorationRef' if restored else ' copyRef' if copied else ' atLockRef' if at_lock else ''))
        if at_lock:
            at_locks.append((index, edge))
        for ref in edge['evidenceRefs']:
            reader.blob(ref)
        if restored:
            proof_ref = batch_ref(edge['restorationRef'])
            pairs.setdefault(proof_ref['sha256'], []).append((index, edge))
        if copied:
            copies.append((index, edge))
    at_lock_clues = [clue for clue in report['dependencies'] if any(e.startswith(('at-lock:', 'pr-path:')) for e in clue['evidence'])]
    if not pairs and not copies and not at_locks and not at_lock_clues:
        return {}

    def checked(condition):
        require(condition, 'BATCH_SOURCE_EDGE_PROOF_INVALID')

    checked(len(history) <= 50_000 and len(pairs) + len(copies) + len(at_locks) <= 1000)
    graph = {}
    for entry in batch_sorted(history, lambda row: row['oid']):
        batch_exact(entry, 'oid parents')
        checked(oid(entry['oid']) and type(entry['parents']) is list and all(oid(p) for p in entry['parents']))
        graph[entry['oid']] = entry['parents']
    git_indexes, commits, trees, ancestor_sets = {}, {}, {}, {}

    def git_ref(proof_ref, key, kind):
        digest = batch_ref(proof_ref)['sha256']
        if digest not in git_indexes:
            proof = reader.object(proof_ref, 'objects', transient=True)
            index = {}
            for item in batch_sorted(proof['objects'], lambda row: row['oid']):
                batch_exact(item, 'oid kind ref')
                checked(oid(item['oid']) and item['kind'] in ('tree', 'commit', 'blob'))
                index[item['oid']] = item['kind'], batch_ref(item['ref'])
            git_indexes[digest] = index
        item = git_indexes[digest].get(key)
        checked(item is not None and item[0] == kind)
        return item[1]

    def commit(git, key):
        cache_key = git['sha256'], key
        if cache_key not in commits:
            ref = git_ref(git, key, 'commit')
            value = reader.blob(ref, git_kind='commit', git_oid=key)
            checked(value[1] == graph.get(key))
            commits[cache_key] = value
        return commits[cache_key]

    def ancestors(git, tip):
        key = git['sha256'], tip
        if key not in ancestor_sets:
            seen, pending = set(), [tip]
            while pending:
                child = pending.pop()
                if child in seen:
                    continue
                seen.add(child)
                pending.extend(commit(git, child)[1])
            ancestor_sets[key] = seen
        return ancestor_sets[key]

    def tree_entries(git, oid_at_tree):
        key = git['sha256'], oid_at_tree
        if key not in trees:
            ref = git_ref(git, oid_at_tree, 'tree')
            trees[key] = reader.blob(ref, git_kind='tree', git_oid=oid_at_tree)
        return trees[key]

    def path_identity(git, c, path, source=True):
        if source:
            tree = commit(git, c)[0]
        else:
            tree = reader.blob(git_ref(git, c, 'commit'), git_kind='commit', git_oid=c)[0]
        identity = b'40000', tree
        for name in path.split('/'):
            checked(identity[0] == b'40000')
            identity = tree_entries(git, identity[1]).get(name)
            checked(identity is not None)
        return identity

    def file(git, c, path, source=True):
        identity = path_identity(git, c, path, source)
        checked(identity[0] in (b'100644', b'100755'))
        ref = git_ref(git, identity[1], 'blob')
        checked(reader.blob(ref)[1] == identity[1])
        return identity

    def reply(ref, suffix, evidence):
        ref = batch_ref(ref)
        checked(0 < ref['bytes'] <= 2 * 1024**2)
        request = sha256(f'GET /repos/milvus-io/milvus-docs{suffix}\n200\n'.encode())
        checked(f"api:{request}:{ref['sha256']}" in evidence)
        return batch_parse(reader.blob(ref, raw_bytes=True), canonical=False)

    def fixed_repository(pull):
        repo = pull['base']['repo']
        return repo['id'] == 267273319 and repo['full_name'] == 'milvus-io/milvus-docs'

    def related(pull, number, head):
        return (type(pull['number']) is int and pull['number'] == number and pull['state'] == 'closed'
                and type(pull['merged_at']) is str and bool(pull['merged_at']) and pull['head']['sha'] == head
                and pull['base']['ref'] == 'v3.0.x' and fixed_repository(pull))

    def pull_observation(proof, path, merge, head, earlier, edge, expected_blob=None):
        number = proof['number']
        direct = reply(proof['detailRef'], f'/pulls/{number}', edge['evidence'])
        files = reply(proof['filesRef'], f'/pulls/{number}/files?per_page=100&page=1', edge['evidence'])
        checked(related(direct, number, head) and direct['merged'] is True and direct['merge_commit_sha'] == merge and direct['base']['sha'] in earlier)
        checked(type(files) is list and type(direct['changed_files']) is int and len(files) == direct['changed_files'] < 100)
        names = [batch_path(item['filename']) for item in files]
        checked(len(set(names)) == len(names))
        if expected_blob is None:
            checked(path not in names)
        else:
            matched = [item for item in files if item['filename'] == path]
            checked(len(matched) == 1 and matched[0]['status'] == 'modified' and matched[0]['sha'] == expected_blob)
        for item in files:
            previous = item.get('previous_filename')
            if previous is not None:
                checked(batch_path(previous) != path and previous != item['filename'])
            status = item['status']
            checked(oid(item['sha']) and status in ('added', 'modified', 'removed', 'renamed', 'copied', 'changed', 'unchanged')
                    and (previous is not None) == (status in ('renamed', 'copied')))
        return direct

    def check_association(ref, edge, direct, head):
        found = reply(ref, f"/commits/{edge['commit']}/pulls?per_page=100&page=1", edge['evidence'])
        checked(type(found) is list and 0 < len(found) < 100)
        checked(all(fixed_repository(p) and type(p['number']) is int for p in found) and len({p['number'] for p in found}) == len(found))
        eligible = [p for p in found if p['base']['ref'] == 'v3.0.x' and p['state'] == 'closed' and p['merged_at']]
        checked(len(eligible) == 1 and related(eligible[0], direct['number'], head) and eligible[0]['base']['sha'] == direct['base']['sha'])

    split_files, linear_registries = {}, {}
    def verify_linear(proof, git, owner, restored):
        fields = 'kind path mode fork base head merge number steps detailRef filesRef'
        batch_exact(proof, fields if restored else fields + ' pageId associationRef')
        checked(proof['kind'] == ('guides-merged-restore-v2' if restored else 'guides-pr-path-v1'))
        path, number = batch_path(proof['path']), proof['number']
        checked(path.startswith('site/en/') and path.endswith(('.md', '.mdx')) and positive(number)
                and proof['mode'] in ('100644', '100755') and type(proof['steps']) is list and 0 < len(proof['steps']) <= 128)
        fork, base, head, merge = (proof[k] for k in ('fork', 'base', 'head', 'merge'))
        checked(all(oid(v) for v in (fork, base, head, merge)) and commit(git, merge)[1] == [base, head])
        reachable = ancestors(git, report['pins']['source'])
        earlier = ancestors(git, base)
        linear_registries[git['sha256']] = git
        checked(merge in reachable and head not in earlier)
        point, chain = head, []
        while point not in earlier:
            ps = commit(git, point)[1]
            checked(len(ps) == 1 and len(chain) < 128)
            chain.append(point)
            point = ps[0]
        checked(point == fork)
        mode = proof['mode'].encode()
        original = file(git, fork, path)
        final = file(git, head, path)
        checked(original[0] == mode and file(git, base, path) == original and file(git, merge, path) == final
                and (original == final) == restored)
        direct = pull_observation(proof, path, merge, head, earlier, owner, None if restored else final[1])
        seed = next((s for s in report['seeds'] if s['key'] == f'pr:{number}'), None)
        checked(seed is not None and seed['kind'] == 'pr' and seed['pr'] == dict(number=number, repository='milvus-io/milvus-docs',
                baseBranch='v3.0.x', base=direct['base']['sha'], head=head, mergeCommit=merge, merged=True))
        if not restored and number not in split_files:
            files = reply(proof['filesRef'], f'/pulls/{number}/files?per_page=100&page=1', owner['evidence'])
            split_files[number] = (git, merge, base, head,
                                   {f['filename']: f['sha'] for f in files if f['status'] == 'modified'})
        locks = {p['pageId']: p['oldNext'] for p in report['pages']}
        checked(len(locks) == len(report['pages']) and set(locks.values()) <= reachable)
        # Rebuild transitions from the entire side lineage, including the
        # unmodified suffix. Never infer order or coverage from the certificate.
        before, cursor, covered = original, 0, set()
        for child in reversed(chain):
            after = file(git, child, path)
            checked(after[0] == mode)
            if after != before:
                checked(cursor < len(proof['steps']))
                step = batch_exact(proof['steps'][cursor], 'commit parent before after rangeIds associationRef')
                cursor += 1
                ids = sorted(k for k, lock in locks.items() if child not in ancestors(git, lock))
                checked(step == dict(commit=child, parent=point, before=before[1], after=after[1],
                                     rangeIds=ids, associationRef=step['associationRef']))
                matches = [(i, e) for i, e in enumerate(ledger) if e['commit'] == child and path in (e['oldPath'], e['newPath'])]
                checked(len(matches) == int(bool(ids)))
                if ids:
                    index, row = matches[0]
                    checked(row['parent'] == point and row['oldPath'] == row['newPath'] == path and row['rangeIds'] == ids
                            and row['oldMode'] == row['newMode'] == proof['mode'] and row['oldOid'] == before[1] and row['newOid'] == after[1]
                            and row['evidenceRefs'] == [git] and row['seedKey'] == seed['key'] and row['introductionOid'] == merge
                            and not row['reasons'] and child in seed['commits'])
                    if restored:
                        checked(row['associationResult'] == 'restored' and row['restorationRef'] == owner['restorationRef'])
                    else:
                        checked(row['associationResult'] == 'complete' and proof['pageId'] in ids)
                    reply(proof['detailRef'], f'/pulls/{number}', row['evidence'])
                    reply(proof['filesRef'], f'/pulls/{number}/files?per_page=100&page=1', row['evidence'])
                    covered.add(index)
                else:
                    checked(restored)
                    row = dict(commit=child, evidence=owner['evidence'])
                check_association(step['associationRef'], row, direct, head)
            before, point = after, child
        checked(covered and cursor == len(proof['steps']))
        return covered

    obligations = {}
    for rows in pairs.values():
        _, one = rows[0]
        ref = one['restorationRef']
        proof = reader.blob(ref, parse=True)
        if proof.get('kind') == 'guides-merged-restore-v2':
            checked(len(one['evidenceRefs']) == 1)
            covered = verify_linear(proof, one['evidenceRefs'][0], one, True)
            checked(covered == {index for index, _ in rows})
            for index, row in rows:
                label = f"{index}:{row['parent']}:{row['commit']}:{proof['path']}"
                for page_id in row['rangeIds']:
                    obligations[(page_id, label)] = row
            continue
        checked(len(rows) == 2)
        batch_exact(proof, 'kind path mode original changed first prefix head base merge number rangeIds detailRef filesRef firstAssociationRef headAssociationRef')
        checked(proof['kind'] == 'guides-merged-restore-v1' and all(oid(proof[k]) for k in ('first', 'prefix', 'head', 'base', 'merge', 'original', 'changed')))
        path = batch_path(proof['path'])
        checked(path.startswith('site/en/') and path.endswith(('.md', '.mdx')) and proof['mode'] in ('100644', '100755') and proof['original'] != proof['changed'])
        checked(type(proof['number']) is int and proof['number'] > 0)
        checked(len(one['evidenceRefs']) == 1)
        git = one['evidenceRefs'][0]
        first, prefix, head, base, merge = (proof[k] for k in ('first', 'prefix', 'head', 'base', 'merge'))
        a, b = ((proof['mode'].encode(), proof[k]) for k in ('original', 'changed'))
        checked(commit(git, merge)[1] == [base, head] and commit(git, head)[1] == [first] and commit(git, first)[1] == [prefix])
        earlier = ancestors(git, base)
        reachable = ancestors(git, report['pins']['source'])
        checked(merge in reachable and first not in earlier and head not in earlier)
        checked(file(git, first, path) == b and all(file(git, edge, path) == a for edge in (base, head, merge)))
        point = prefix
        while True:
            checked(file(git, point, path) == a)
            if point in earlier:
                break
            parents = commit(git, point)[1]
            checked(len(parents) == 1)
            point = parents[0]
        range_ids = []
        for page in report['pages']:
            old = ancestors(git, page['oldNext'])
            checked((first not in old) == (head not in old))
            if first not in old:
                range_ids.append(page['pageId'])
        range_ids = sorted(range_ids)
        checked(range_ids and proof['rangeIds'] == range_ids and len(range_ids) == len(set(range_ids)))
        number = proof['number']
        direct = pull_observation(proof, path, merge, head, earlier, one)
        bindings = {first: (prefix, a[1], b[1], 'firstAssociationRef'), head: (first, b[1], a[1], 'headAssociationRef')}
        for index, row in rows:
            checked(row['commit'] in bindings)
            parent, old_oid, new_oid, association_ref = bindings.pop(row['commit'])
            checked(row['restorationRef'] == ref and row['evidenceRefs'] == [git] and row['rangeIds'] == range_ids and not row['reasons'])
            checked(row['parent'] == parent and row['oldPath'] == row['newPath'] == path and row['oldMode'] == row['newMode'] == proof['mode'])
            checked(row['oldOid'] == old_oid and row['newOid'] == new_oid and row['seedKey'] == f'pr:{number}' and row['introductionOid'] == merge)
            reply(proof['detailRef'], f'/pulls/{number}', row['evidence'])
            reply(proof['filesRef'], f'/pulls/{number}/files?per_page=100&page=1', row['evidence'])
            check_association(proof[association_ref], row, direct, head)
            label = f"{index}:{parent}:{row['commit']}:{path}"
            for page_id in range_ids:
                obligations[(page_id, label)] = row
        checked(not bindings)

    preferred_sides = {}
    first_parent_line = None
    target = report['pins']['source']

    def selected_sides(git, lock, old, ancestry):
        if lock not in preferred_sides:
            next_child = {}
            pending = [(target, target)]
            while pending:
                parent, child = pending.pop()
                if parent in next_child:
                    continue
                next_child[parent] = child
                if parent == lock:
                    break
                parents = commit(git, parent)[1]
                pending.extend((p, parent) for p in reversed(parents) if p == lock or p in ancestry and p not in old)
            sides = {}
            point = lock
            while point != target:
                child = next_child.get(point)
                checked(child is not None and child != point)
                if commit(git, child)[1][0] != point:
                    sides[child] = point
                point = child
            preferred_sides[lock] = sides
        return preferred_sides[lock]

    claimed_copies = set()
    seeds = {seed['key']: seed for seed in report['seeds']}
    checked(len(seeds) == len(report['seeds']))
    for index, edge in copies:
        ref = batch_ref(edge['copyRef'])
        checked(ref['sha256'] not in claimed_copies)
        claimed_copies.add(ref['sha256'])
        proof = reader.object(ref, 'kind path mode before after commit parent copiedParent origin originParent originBefore base head merge number coverage detailRef filesRef associationRef')
        lock_side = proof['kind'] == 'guides-pr-lock-side-copy-v1'
        checked(proof['kind'] in ('guides-pr-internal-copy-v1', 'guides-pr-lock-side-copy-v1') and all(oid(proof[k]) for k in ('before', 'after', 'commit', 'parent', 'copiedParent',
                    'origin', 'originParent', 'originBefore', 'base', 'head', 'merge')))
        path = batch_path(proof['path'])
        checked(path.startswith('site/en/') and not path.startswith('site/en/fragments/') and path.endswith(('.md', '.mdx')))
        checked(proof['mode'] in ('100644', '100755') and proof['before'] != proof['after'] and proof['originBefore'] != proof['after'])
        checked(type(proof['number']) is int and proof['number'] > 0)
        checked(len(edge['evidenceRefs']) == 1 and edge['seedKey'] is None and edge['introductionOid'] is None and not edge['reasons'])
        checked(edge['oldPath'] == edge['newPath'] == path and edge['oldMode'] == edge['newMode'] == proof['mode']
                and edge['oldOid'] == proof['before'] and edge['newOid'] == proof['after'] and edge['commit'] == proof['commit'] and edge['parent'] == proof['parent'])
        git = edge['evidenceRefs'][0]
        base, head, merge, imported = (proof[k] for k in ('base', 'head', 'merge', 'copiedParent'))
        checked(commit(git, merge)[1] == [base, head])
        earlier = ancestors(git, base)
        ancestry = ancestors(git, target)
        checked(merge in ancestry)
        if lock_side:
            if first_parent_line is None:
                first_parent_line = set()
                point = target
                while point:
                    first_parent_line.add(point)
                    parents = commit(git, point)[1]
                    point = parents[0] if parents else None
            checked(merge in first_parent_line and edge['commit'] == merge and edge['parent'] == head and imported == base)
        else:
            checked(commit(git, edge['commit'])[1] == [edge['parent'], imported]
                    and edge['commit'] in ancestors(git, head) and edge['commit'] not in earlier and imported in earlier)
        mode = proof['mode'].encode()
        carried = mode, proof['after']
        checked(file(git, edge['parent'], path) == (mode, proof['before']) and file(git, edge['commit'], path) == file(git, imported, path) == carried)
        outer = file(git, base, path)
        checked(outer[0] == mode and file(git, merge, path) == outer
                and file(git, head, path) == ((mode, proof['before']) if lock_side else outer))
        direct = pull_observation(proof, path, merge, head, earlier, edge)
        if lock_side:
            checked(direct['base']['sha'] == base)
        check_association(proof['associationRef'], edge, direct, head)
        origin = imported
        while True:
            parents = commit(git, origin)[1]
            checked(parents)
            p = parents[0]
            parent_value = file(git, p, path)
            checked(parent_value[0] == mode)
            if parent_value != carried:
                break
            origin = p
        checked(origin == proof['origin'] and p == proof['originParent'] and parent_value == (mode, proof['originBefore']))
        actual_origins = [row for row in ledger if row['commit'] == origin and row['parent'] == p and row['oldPath'] == row['newPath'] == path]
        checked(len(actual_origins) <= 1)
        actual_origin = actual_origins[0] if actual_origins else None
        coverage = []
        for page in report['pages']:
            old = ancestors(git, page['oldNext'])
            if edge['commit'] in old:
                continue
            if lock_side and selected_sides(git, page['oldNext'], old, ancestry).get(merge) != head:
                continue
            if origin in old:
                checked(file(git, page['oldNext'], path) == carried)
                kind = 'at-lock'
            else:
                checked(actual_origin is not None and actual_origin['associationResult'] == 'complete'
                        and actual_origin['oldMode'] == actual_origin['newMode'] == proof['mode']
                        and actual_origin['oldOid'] == proof['originBefore'] and actual_origin['newOid'] == proof['after']
                        and page['pageId'] in actual_origin['rangeIds'] and actual_origin['seedKey'] and actual_origin['introductionOid'] and actual_origin['evidence'])
                seed = seeds.get(actual_origin['seedKey'])
                checked(seed is not None and origin in seed['commits'])
                if seed['kind'] == 'commit':
                    checked(seed['pr'] is None and seed['key'] == f'commit:{origin}' and actual_origin['introductionOid'] == origin)
                else:
                    checked(seed['kind'] == 'pr' and seed['pr']['mergeCommit'] == actual_origin['introductionOid']
                            and seed['pr']['repository'] == 'milvus-io/milvus-docs' and seed['pr']['baseBranch'] == 'v3.0.x'
                            and seed['pr']['merged'] is True and origin in ancestors(git, actual_origin['introductionOid']))
                kind = 'ordinary-edge'
            coverage.append({'pageId': page['pageId'], 'oldNext': page['oldNext'], 'kind': kind})
        coverage.sort(key=lambda item: item['pageId'])
        checked(coverage and proof['coverage'] == coverage and edge['rangeIds'] == [c['pageId'] for c in coverage])
        label = f"{index}:{edge['parent']}:{edge['commit']}:{path}"
        for c in coverage:
            obligations[(c['pageId'], label)] = edge
    verified_registries = set()

    def verify_registry(git):
        key = git['sha256']
        if key in verified_registries:
            return
        master = report['pins']['master']
        root = 'shared-docs/guides/pages'
        mode, tree = path_identity(git, master, root, source=False)
        checked(mode == b'40000')
        configured = tree_entries(git, tree)
        checked(set(configured) == set(pages) and all(mode == b'40000' for mode, _ in configured.values()))
        for page_id, page in pages.items():
            checked(re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', page_id) and oid(page['current']) and oid(page['oldNext']))
            prefix = f'{root}/{page_id}/'
            def config_bytes(name):
                _, object_id = file(git, master, prefix + name, source=False)
                return reader.blob(git_ref(git, object_id, 'blob'), raw_bytes=True)
            lock = lock_bytes(page['current'], page['oldNext'])
            checked(config_bytes('lock.yaml') in (lock, lock[:-1]))
            # Only plain source stanzas can authorize this narrow proof.
            try:
                config = config_bytes('page.yaml').decode('utf-8', errors='strict')
            except UnicodeDecodeError:
                checked(False)
            body = [line for line in config.splitlines() if line.strip() and not line.lstrip().startswith('#')]
            top = [i for i, line in enumerate(body) if not line.startswith(' ')]
            names = []
            for i in top:
                match = re.fullmatch(r'(schema_version|source|metadata|publish|transforms):.*', body[i])
                checked(match is not None)
                names.append(match[1])
            checked(top and top[0] == 0 and len(names) == len(set(names)) and {'schema_version', 'source', 'publish'} <= set(names))
            idx = names.index('source')
            first, last = top[idx], top[idx+1] if idx+1 < len(top) else len(body)
            source_file = page['sourceFile']
            checked(batch_path(source_file).startswith('site/en/') and re.fullmatch(r'[A-Za-z0-9_./-]+', source_file)
                    and body[first:last] == ['source:', f'  file: {source_file}'])
        verified_registries.add(key)

    pages = {page['pageId']: page for page in report['pages']}
    checked(len(pages) == len(report['pages']) and len(at_lock_clues) == len(at_locks))
    for git in linear_registries.values():
        verify_registry(git)
    verified_copies = {}
    for (page_id, _), edge in obligations.items():
        if edge['associationResult'] == 'copied':
            key = (page_id, edge['commit'], edge['parent'], edge['newPath'])
            verified_copies.setdefault(key, []).append(edge)
    for index, edge in at_locks:
        ref = batch_ref(edge['atLockRef'])
        proof = reader.blob(ref, parse=True)
        split = 'kind' in proof
        if not split:
            batch_exact(proof, 'pageId detailRef filesRef associationRef')
        page = pages.get(proof['pageId'])
        checked(page is not None and proof['pageId'] in edge['rangeIds'] and len(edge['evidenceRefs']) == 1 and not edge['reasons'])
        path = batch_path(edge['newPath'])
        checked(path == page['sourceFile'] == edge['oldPath'] and edge['oldOid'] != edge['newOid']
                and edge['oldMode'] in ('100644', '100755') and edge['newMode'] in ('100644', '100755'))
        git = edge['evidenceRefs'][0]
        merge, base = edge['commit'], edge['parent']
        parents = commit(git, merge)[1]
        checked(len(parents) == 2 and parents[0] == base)
        head = parents[1]
        seed = seeds.get(edge['seedKey'])
        checked(seed is not None and seed['kind'] == 'pr' and seed['pr']['mergeCommit'] == edge['introductionOid'] == merge)
        number = seed['pr']['number']
        checked(type(number) is int and number > 0 and edge['seedKey'] == f'pr:{number}')
        verify_registry(git)
        reachable = ancestors(git, target)
        checked(all(row['oldNext'] in reachable and row['current'] in ancestors(git, row['oldNext']) for row in pages.values()))
        expected_range_ids = sorted(page_id for page_id, row in pages.items() if merge not in ancestors(git, row['oldNext']))
        checked(edge['rangeIds'] == expected_range_ids)
        old = page['oldNext']
        old_ancestors = ancestors(git, old)
        members = reachable - old_ancestors
        if split:
            checked(proof['path'] == path and proof['base'] == base and proof['merge'] == merge and proof['head'] == head
                    and proof['number'] == number and old in ancestors(git, base) and merge in members)
            verify_linear(proof, git, edge, False)
            carried = file(git, merge, path)
            checked((edge['oldMode'].encode(), edge['oldOid']) == file(git, base, path)
                    and (edge['newMode'].encode(), edge['newOid']) == carried)
            direct = pull_observation(proof, path, merge, head, ancestors(git, base), edge, carried[1])
            check_association(proof['associationRef'], edge, direct, head)
        else:
            pre_merge = ancestors(git, merge) - old_ancestors
            checked(old in reachable and merge in members and head in members
                    and 0 < len(pre_merge) <= 128
                    and old in ancestors(git, head) and old not in ancestors(git, base))
            carried = edge['newMode'].encode(), edge['newOid']
            values = {}
            def value(c):
                if c not in values:
                    values[c] = file(git, c, path)
                return values[c]
            checked(all(value(c) == carried for c in (old, head, merge))
                    and value(base) == (edge['oldMode'].encode(), edge['oldOid']))
            direct = pull_observation({**proof, 'number': number}, path, merge, head, {base}, edge, carried[1])
            check_association(proof['associationRef'], edge, direct, head)
            for child in pre_merge:
                parents = commit(git, child)[1]
                checked(parents)
                for parent in parents:
                    before, after = value(parent), value(child)
                    if before == after or (child, parent) == (merge, base):
                        continue
                    matches = verified_copies.get((proof['pageId'], child, parent, path), [])
                    checked(len(matches) == 1 and before == (matches[0]['oldMode'].encode(), matches[0]['oldOid'])
                            and after == (matches[0]['newMode'].encode(), matches[0]['newOid']))
        marker = 'pr-path:' if split else 'at-lock:'
        evidence = sorted([marker + ref['sha256'], f'pr-file:{number}:modified:{carried[1]}'])
        matching = [clue for clue in at_lock_clues if clue == {'pageIds': [proof['pageId']], 'seedKeys': [edge['seedKey']],
                    'paths': [path], 'evidence': evidence, 'reasons': ['PR_PATH_REQUIRES_COLLECTOR']}]
        checked(len(matching) == 1)
        at_lock_clues.remove(matching[0])
        # The certificate does not discharge the ordinary source transition.
        # Require the same per-page raw consumption obligations at verification.
        for page_id in edge['rangeIds']:
            label = f'{index}:{base}:{merge}:{path}'
            checked((page_id, label) not in obligations)
            obligations[(page_id, label)] = edge
    # Removing a clue together with its certificate must not make a sibling
    # file disappear from a split PR. Recompute pending roots from raw edges.
    for number, (git, merge, base, head, paths) in split_files.items():
        key = f'pr:{number}'
        for page_id, page in pages.items():
            path = page['sourceFile']
            if path not in paths:
                continue
            relevant = [e for e in ledger if e['seedKey'] == key and page_id in e['rangeIds']]
            touched = {e['commit'] for e in relevant if path in (e['oldPath'], e['newPath'])}
            if any(e['commit'] not in touched for e in relevant):
                clues = [c for c in report['dependencies'] if c['paths'] == [path] and c['seedKeys'] == [key]
                         and c['pageIds'] == [page_id] and c['reasons'] == ['PR_PATH_REQUIRES_COLLECTOR']]
                checked(len(clues) == 1)
                if rewrites is None or clues[0]['evidence'] != [f'pr-file:{number}:modified:{paths[path]}']:
                    continue
                # Only a positively identified merge rewrite can be held locally.
                # Losing a certificate for a clean merge must still stop the batch.
                branch, merged = file(git, head, path), file(git, merge, path)
                checked(branch[1] == paths[path] and merged[1] != branch[1] and not path.startswith('site/en/fragments/'))
                edits = [e for e in ledger if e['seedKey'] == key and path in (e['oldPath'], e['newPath'])]
                checked(any(e['commit'] == merge and e['parent'] == base for e in edits)
                        and any(e['commit'] != merge and e['newOid'] == branch[1] for e in edits))
                for edit in edits:
                    child, parent = edit['commit'], edit['parent']
                    checked(edit['associationResult'] == 'complete' and edit['introductionOid'] == merge
                            and edit['evidenceRefs'] == [git] and edit['evidence'] and not edit['reasons']
                            and edit['oldPath'] == edit['newPath'] == path and page_id in edit['rangeIds']
                            and child in seeds[key]['commits'] and commit(git, child)[1][0] == parent
                            and edit['oldMode'] == edit['newMode']
                            and file(git, child, path) == (edit['newMode'].encode(), edit['newOid'])
                            and file(git, parent, path) == (edit['oldMode'].encode(), edit['oldOid']))
                rewrites.add((page_id, key, path, paths[path]))
    checked(not at_lock_clues)
    return obligations


def _batch_require_pr_path_proofs(report, proved, *, rewrites=None, members=(), selected_seeds=()):
    reason = 'PR_PATH_REQUIRES_COLLECTOR'
    pending = [clue for clue in report['dependencies'] if reason in clue['reasons']]
    require(reason not in report['reasons'] or pending, 'BATCH_SOURCE_EDGE_PROOF_INVALID')
    certified = {edge['atLockRef']['sha256'] for edge in proved.values() if 'atLockRef' in edge}
    remaining = set(rewrites or ())
    for clue in pending:
        if remaining and all(len(clue[k]) == 1 for k in ('pageIds', 'seedKeys', 'paths', 'evidence')):
            page, seed, path = (clue[k][0] for k in ('pageIds', 'seedKeys', 'paths'))
            entry = (page, seed, path, clue['evidence'][0].split(':')[-1])
            if entry in remaining:
                require(members and page not in members and seed not in selected_seeds, 'BATCH_SOURCE_EDGE_PROOF_INVALID')
                remaining.remove(entry)
                continue
        markers = [entry for entry in clue['evidence'] if entry.startswith(('at-lock:', 'pr-path:'))]
        require(len(markers) == 1 and markers[0].split(':', 1)[1] in certified, 'BATCH_SOURCE_EDGE_PROOF_INVALID')
    require(not remaining, 'BATCH_SOURCE_EDGE_PROOF_INVALID')


def _batch_verify_proved_edge_obligation(reader, obligation, header, edge, deferred=False):
    reason = 'BATCH_SOURCE_EDGE_PROOF_INVALID'
    subtype = edge.get('restorationRef') or edge.get('copyRef') or edge['atLockRef']
    require(obligation['range'] == {'from': header['oldNext'], 'to': header['base']['pins']['source']}
            and obligation['seedKey'] == edge['seedKey']
            and obligation['supportRefs'] == sorted(edge['evidenceRefs'] + [subtype], key=lambda r: r['sha256']), reason)
    history = reader.blob(header['historyRef'], parse=True, transient=True)
    raw_refs = [(r['commit'], r['ref']) for r in header['rawMaterialRefs']]
    raw_refs.extend((r['commit'], r['rawRef']) for r in history['interval'])
    used = False
    for commit, oid_at_path in ((edge['parent'], edge['oldOid']), (edge['commit'], edge['newOid'])):
        matches = [ref for key, ref in raw_refs if key == commit]
        require(matches, reason)
        for ref in matches:
            raw = reader.object(ref, 'commit entries', transient=True)
            require(raw['commit'] == commit, reason)
            consumed = [entry for entry in raw['entries'] if entry['path'] == edge['newPath']]
            require(len(consumed) <= 1 and all(entry['oid'] == oid_at_path for entry in consumed), reason)
            used = used or bool(consumed)
    if deferred:
        require(obligation['consumedPaths'] == ([edge['newPath']] if used else []), reason)
        return
    copied = edge['associationResult'] == 'copied'
    require(obligation['status'] == ('consumed' if used and not copied else 'irrelevant')
            and obligation['reason'] == ('EXACT_UPSTREAM_COPY' if copied else 'ACTUAL_CONSUMED_PATH' if used else 'COMPLETE_CONSUMPTION_ABSENCE')
            and obligation['consumedPaths'] == ([edge['newPath']] if used else []), reason)


def _batch_isolated_obligations(ledger, pages, traces, partial, members, selected_seeds):
    """Independently verify all source edges when accepting collateral failures.
    Every document edge incident on a partial trace is a possible dependency."""
    roots = {page['sourceFile'] for page in pages}
    source_by_page = {page['pageId']: page['sourceFile'] for page in pages if 'pageId' in page}
    expected, connected = {}, {}
    member_seeds = set()
    reason = 'BATCH_COLLATERAL_EDGE_UNPROVEN'
    def document_path(path):
        return path.startswith('site/en/') and (path.endswith(('.md', '.mdx')) or
               path.startswith('site/en/fragments/') or path in roots)

    for index, edge in enumerate(ledger):
        paths = (edge['oldPath'], edge['newPath'])
        changed = [p for p in paths if p is not None]
        if any(not document_path(p) and not _batch_non_consumable_repo_path(p) for p in changed):
            require(all(not partial.get(page, set()).intersection((edge['parent'], edge['commit']))
                        for page in edge['rangeIds']), reason)
        if not any(document_path(p) for p in changed):
            continue
        require(edge['associationResult'] in ('complete', 'restored', 'copied'), reason)
        for page in edge['rangeIds']:
            reads = traces[page]
            parent, commit = edge['parent'], edge['commit']
            require(commit in reads and (parent is None or parent in reads), reason)
            before = reads[parent].get(paths[0]) if parent and paths[0] else None
            after = reads[commit].get(paths[1]) if paths[1] else None
            require((not before or before == edge['oldOid']) and (not after or after == edge['newOid']), reason)
            consumed = sorted({p for p, oid_at_path in zip(paths, (before, after)) if oid_at_path})
            stopped = partial.get(page, ())
            page_source = source_by_page.get(page)
            may_consume_stopped = (page_source is None or any(
                p is not None and (p == page_source or p.startswith('site/en/fragments/')) for p in paths
            ))
            if edge['associationResult'] == 'copied':
                status, why = 'irrelevant', 'EXACT_UPSTREAM_COPY'
            elif may_consume_stopped and (parent in stopped or commit in stopped):
                status, why = 'held', 'INCOMPLETE_HISTORICAL_READS'
            elif consumed:
                status, why = 'consumed', 'ACTUAL_CONSUMED_PATH'
            else:
                status, why = 'irrelevant', 'COMPLETE_CONSUMPTION_ABSENCE'
            if status != 'irrelevant':
                seed = edge['seedKey']
                require(seed and edge['evidence'] and edge['evidenceRefs'], reason)
                connected.setdefault(seed, set()).add(page)
                if page in members:
                    require(status == 'consumed' and edge['introductionOid'], reason)
                    member_seeds.add(seed)
            label = f"{index}:{parent or 'root'}:{commit}:{paths[1] or paths[0]}"
            expected[(page, label)] = (status, why, edge['seedKey'], consumed)
    require(member_seeds == selected_seeds and all(not group.intersection(members) or group <= members
            for group in connected.values()), reason)
    return expected


def _batch_verify_adoption_boundary(reader, headers, members):
    """Recheck possible cross-component anchor adoption from all target outputs."""
    projections = {page: reader.blob(header['projectionRef'], parse=True) for page, header in headers.items()}
    unrendered_collateral = {
        page for page, projection in projections.items()
        if page not in members and projection['observations'][2].get('outputStatus', 'observed') != 'observed'
    }
    if unrendered_collateral:
        for member in members:
            for relation in projections[member]['promotionAnchors']:
                if any(not headers[page].get('targets') or any(t['manual'] == relation['manual']
                       for t in headers[page]['targets']) for page in unrendered_collateral):
                    require(relation['status'] == 'confirmed' and relation['kind'] == 'unchanged',
                            'BATCH_COLLATERAL_ADOPTION_UNPROVEN')
    for source, projection in projections.items():
        if source in unrendered_collateral:
            continue
        for manual in projection['observations'][2]['manuals']:
            output = reader.blob(manual['ref'], parse=True)
            for reference in output['references']:
                url = reference['url']
                if '#' not in url or re.match(r'^(?:[a-z][a-z0-9+.-]*:|//)', url, re.I):
                    continue
                try:
                    parts = urllib.parse.urlsplit(urllib.parse.urljoin('https://batch.invalid/' + source, url))
                    require(not re.search(r'%(?![0-9a-fA-F]{2})', parts.path + '#' + parts.fragment), 'BATCH_COLLATERAL_ROUTE_UNPROVEN')
                    route = urllib.parse.unquote(parts.path, errors='strict').removeprefix('/')
                    fragment = urllib.parse.unquote(parts.fragment, errors='strict')
                except (ValueError, UnicodeError):
                    raise Hold('BATCH_COLLATERAL_ROUTE_UNPROVEN')
                if route not in projections or (source in members) == (route in members):
                    continue
                if route in unrendered_collateral:
                    raise Hold('BATCH_COLLATERAL_ADOPTION_UNPROVEN')
                for relation in projections[route]['promotionAnchors']:
                    if relation['manual'] == manual['manual']:
                        require(relation['status'] == 'confirmed' and
                                not (relation['kind'] == 'renamed' and relation.get('after', {}).get('anchor') == fragment),
                                'BATCH_COLLATERAL_ADOPTION_UNPROVEN')


_TOC_TABLE_ID_RE = re.compile(r'^toctbl[0-9a-f]{18}$')
_ALNUM_ID_RE = re.compile(r'^[A-Za-z0-9]{1,64}$')


def _toc_record_id_en(page_id):
    return 'toc' + sha256(f'guides-record:en:{page_id}'.encode('utf-8'))[:24]


def _batch_verify_receipt_navigation(nav, row, batch_control_plane='feishu-snapshot'):
    row_source = row.get('controlPlaneSource') or 'feishu-snapshot'
    require(row_source == batch_control_plane, 'BATCH_ROW_BINDING_INVALID')
    if batch_control_plane == 'git-toc':
        require(row.get('controlPlaneSource') == 'git-toc', 'BATCH_ROW_BINDING_INVALID')
        require(isinstance(row.get('tableId'), str) and bool(_TOC_TABLE_ID_RE.fullmatch(row['tableId']))
                and isinstance(row.get('recordId'), str) and bool(_ALNUM_ID_RE.fullmatch(row['recordId'])),
                'BATCH_RECEIPT_INVALID')
        owners = [
            n for n in nav
            if n.get('slug') == row['pageId']
            and n.get('shared_page') == {'group': 'guides', 'page': row['pageId']}
        ]
        require(len(owners) == 1, 'BATCH_RECEIPT_INVALID')
        owner = owners[0]
        require(isinstance(owner.get('record_id'), str) and bool(_ALNUM_ID_RE.fullmatch(owner['record_id']))
                and isinstance(owner.get('table_id'), str) and bool(_ALNUM_ID_RE.fullmatch(owner['table_id'])),
                'BATCH_RECEIPT_INVALID')
        if row['outcomeKind'] == 'success':
            require(owner['record_id'] == row['recordId'] and owner['table_id'] == row['tableId'], 'BATCH_RECEIPT_INVALID')
        else:
            require(owner['record_id'] == row['recordId'] or row['recordId'] == _toc_record_id_en(row['pageId']), 'BATCH_RECEIPT_INVALID')
        return owner
    owners = [n for n in nav if n.get('record_id') == row['recordId']]
    require(len(owners) == 1 and owners[0]['table_id'] == row['tableId'] and owners[0]['slug'] == row['pageId']
            and owners[0]['shared_page'] == {'group': 'guides', 'page': row['pageId']}, 'BATCH_RECEIPT_INVALID')
    return owners[0]


def _batch_publication(q, run, control_plane):
    git_publication = 'gitPublication' in q
    artifact_limits = {'sourceArtifact': 256 * 1024**2, 'publicationArtifact': 1024**2}
    if 'selectionArtifact' in q:
        artifact_limits['selectionArtifact'] = 1024**2
    for key, limit in artifact_limits.items():
        artifact_row = batch_exact(q[key], 'id bytes sha256')
        require(positive(artifact_row['id']) and positive(artifact_row['bytes'])
                and artifact_row['bytes'] <= limit and DIGEST.fullmatch(artifact_row['sha256']), 'BATCH_ARTIFACT_INVALID')
    if 'skipped' in q:
        skipped_publications(q['skipped'], run['id'], (q[key]['id'] for key in artifact_limits))
    require(type(q['scanStartMs']) is int and q['scanStartMs'] >= 0, 'BATCH_ARTIFACT_INVALID')
    if git_publication:
        publication = batch_exact(q['gitPublication'], 'masterSha headSha')
        require(control_plane == 'git-toc' and 'selectionArtifact' not in q
                and oid(publication['headSha']) and publication['masterSha'] == run['head'] == q['method']['producer']
                and q['sourceArtifact'] == q['publicationArtifact'], 'BATCH_GIT_PUBLICATION_INVALID')
        require(len({(r['sourceJobId'], r['baseline'], r['resultSha']) for r in q['rows']}) == 1,
                'BATCH_GIT_PUBLICATION_INVALID')
    else:
        require(len({q[key]['id'] for key in artifact_limits}) == len(artifact_limits), 'BATCH_ARTIFACT_INVALID')


def _batch_receipt_inputs(receipt, row, run, git_publication):
    require(receipt.get('schema_version') == 1 and receipt.get('page') == row['pageId'] and receipt.get('token') == 'shared-' + row['pageId']
            and receipt.get('channel') is None and receipt['inputs']['milvus_docs']['repository'] == 'milvus-io/milvus-docs'
            and receipt['inputs']['milvus_docs']['current'] == row['current'] and oid(receipt['inputs']['milvus_docs']['next']), 'BATCH_CURRENT_OWNER_INVALID')
    if git_publication:
        require(receipt['inputs']['milvus_docs']['next'] == row['oldNext'], 'BATCH_CURRENT_OWNER_INVALID')
    if row['outcomeKind'] == 'success':
        require(receipt['inputs']['tools']['zdoc'] == receipt['inputs']['zdoc']['commit'] == run['head']
                and receipt['inputs']['dev']['commit'] == row['baseline'], 'BATCH_RECEIPT_INVALID')


def verify_batch_collection(root_fd, blobs_fd, control, retained_reader=None):
    batch_exact(control, 'kind base run discoveryRef discoveryDigest closureRef groupSha256 materialRoot materialDigest scopeRef scopeDigest qualifierRequestSha256 qualifierRequestBytes qualifierRef qualifierDigest profileDigest receiptsRoot indexRef indexDigest rootIdentity blobsIdentity')
    require(control['kind'] == 'guides-batch-verify-control-v1', 'BATCH_CONTROL_INVALID')
    pins = _batch_base(control['base'])
    run = batch_exact(control['run'], 'id attempt head')
    require(type(run['id']) is int and run['id'] > 0 and run['attempt'] == 1 and type(run['attempt']) is int and oid(run['head']), 'BATCH_RUN_INVALID')
    require(type(control['qualifierRequestBytes']) is int and 0 < control['qualifierRequestBytes'] <= 32 * 1024**2
            and DIGEST.fullmatch(control['qualifierRequestSha256']), 'BATCH_CONTROL_INVALID')
    reader = retained_reader or _BatchReader(root_fd, blobs_fd, control)
    base = control['base']
    scope = reader.object(control['scopeRef'], 'base run discoveryRef discoveryDigest materialRoot materialDigest closureRef groupSha256 pages')
    for key in ('base', 'run', 'discoveryRef', 'discoveryDigest', 'materialRoot', 'materialDigest', 'closureRef', 'groupSha256'):
        require(scope[key] == control[key], 'BATCH_SCOPE_BINDING_INVALID')
    require(batch_digest('scope', scope) == control['scopeDigest'], 'BATCH_SCOPE_BINDING_INVALID')
    batch_sorted(scope['pages'], lambda p: p['pageId'])
    members = [batch_exact(p, 'pageId materialSha256')['pageId'] for p in scope['pages']]
    require(members and all(re.fullmatch('[a-z0-9]+(?:-[a-z0-9]+)*', p) for p in members), 'BATCH_MEMBER_SET_INVALID')
    discovery = reader.object(control['discoveryRef'], 'base reportRef edgeLedgerRef introductionOrderRef')
    require(discovery['base'] == base and batch_digest('discovery', discovery) == control['discoveryDigest'], 'BATCH_DISCOVERY_INVALID')
    report = reader.object(discovery['reportRef'], 'schema observation tools pins pages seeds changes dependencies reasons status writeEligible inventory groups')
    require(report['schema'] == 'guides-batch-discovery-v1' and report['tools'] == pins['trustedTools']
            and report['pins'] == {k: pins[k] for k in ('master', 'dev', 'source')} and report['observation'] == base['origin']['kind']
            and report['writeEligible'] is False, 'BATCH_DISCOVERY_INVALID')
    ledger = reader.blob(discovery['edgeLedgerRef'], parse=True)
    history = reader.blob(discovery['introductionOrderRef'], parse=True)
    rewrites = set()
    proved = _batch_verify_source_edge_proofs(reader, report, ledger, history, rewrites=rewrites)
    source_proof_refs = {(edge.get('restorationRef') or edge.get('copyRef') or edge['atLockRef'])['sha256'] for edge in proved.values()}
    source_proof_keys = set(proved)
    materials = reader.object(control['materialRoot'], 'base pages')
    require(materials['base'] == base and batch_digest('materials', materials) == control['materialDigest'], 'BATCH_MATERIAL_BINDING_INVALID')
    batch_sorted(materials['pages'], lambda p: p['pageId'])
    all_ids = [p['pageId'] for p in materials['pages']]
    require(all_ids == sorted([p['pageId'] for p in report['pages']], key=lambda s: s.encode()), 'BATCH_REGISTRY_INVALID')
    headers, partial, collateral_pages, traces = {}, {}, set(), {}
    namespace_sources = {}
    historical_rules = _batch_load_historical_rules()
    for retained in materials['pages']:
        page_id = retained['pageId']
        deferred = set() if page_id not in members else None
        pre_old_next = set() if page_id in members else None
        collateral = [] if page_id not in members else None
        traces[page_id] = {}
        header, registry = _batch_material(reader, retained, base, collateral_history=deferred,
                                           pre_old_next_history=pre_old_next,
                                           collateral_errors=collateral, source_traces=traces[page_id],
                                           historical_rules=historical_rules, namespace_sources=namespace_sources, source_ledger=ledger)
        if deferred:
            partial[page_id] = deferred
        elif pre_old_next:
            partial[page_id] = pre_old_next
        if collateral:
            collateral_pages.add(page_id)
        require(registry == all_ids, 'BATCH_REGISTRY_INVALID')
        headers[retained['pageId']] = header
    closure = reader.object(control['closureRef'], 'base discoveryDigest allMaterialDigest memberIds consideredPageIds componentIds seedKeys intervalRefs obligationRefs adoptionRef namespaceRef dispositionsRef')
    require(closure['base'] == base and closure['discoveryDigest'] == control['discoveryDigest'] and closure['allMaterialDigest'] == control['materialDigest']
            and closure['memberIds'] == members and closure['consideredPageIds'] == all_ids and batch_digest('closure', closure) == control['groupSha256'], 'BATCH_CLOSURE_INVALID')
    for ref in closure['intervalRefs']:
        interval = reader.object(ref, 'base pageId intervals historyRef')
        require(interval['base'] == base and interval['pageId'] in members, 'BATCH_CLOSURE_INVALID')
        require(interval['historyRef'] == headers[interval['pageId']]['historyRef'], 'BATCH_CLOSURE_INVALID')
    _batch_require_pr_path_proofs(report, proved, rewrites=rewrites, members=members, selected_seeds=closure['seedKeys'])
    expected_edges = (_batch_isolated_obligations(ledger, report['pages'], traces, partial, set(members), set(closure['seedKeys']))
                      if (partial or collateral_pages or rewrites) else None)
    if len(members) < len(headers):
        _batch_verify_adoption_boundary(reader, headers, set(members))
    for ref in closure['obligationRefs']:
        obligation = reader.object(ref, 'base pageId range edge seedKey status consumedPaths supportRefs reason')
        require(obligation['base'] == base and obligation['pageId'] in all_ids, 'BATCH_CLOSURE_INVALID')
        key = obligation['pageId'], obligation['edge']
        if expected_edges is not None:
            require(expected_edges.pop(key, None) == (obligation['status'], obligation['reason'], obligation['seedKey'],
                                                       obligation['consumedPaths']), 'BATCH_COLLATERAL_EDGE_UNPROVEN')
        else:
            require(obligation['status'] in ('consumed', 'irrelevant'), 'BATCH_CLOSURE_INVALID')
        proved_edge = proved.pop(key, None)
        if proved_edge:
            _batch_verify_proved_edge_obligation(reader, obligation, headers[obligation['pageId']], proved_edge, deferred=obligation['status'] == 'held')
        else:
            require(key not in source_proof_keys and not any(support['sha256'] in source_proof_refs for support in obligation['supportRefs']),
                    'BATCH_SOURCE_EDGE_PROOF_INVALID')
        for support in obligation['supportRefs']:
            reader.blob(support)
    require(not expected_edges, 'BATCH_COLLATERAL_EDGE_UNPROVEN')
    require(not proved, 'BATCH_SOURCE_EDGE_PROOF_INVALID')
    adoption = reader.object(closure['adoptionRef'], 'base dependencies')
    namespace = reader.object(closure['namespaceRef'], 'base destinations')
    require(adoption['base'] == namespace['base'] == base, 'BATCH_CLOSURE_INVALID')
    for destination in namespace['destinations']:
        batch_exact(destination, 'pageId manual path role ref')
        reader.blob(destination['ref'])
    dispositions = reader.object(closure['dispositionsRef'], 'base pages')
    require(dispositions['base'] == base and [p['pageId'] for p in dispositions['pages']] == members, 'BATCH_CLOSURE_INVALID')
    for page in dispositions['pages']:
        batch_exact(page, 'pageId disposition beforeSha256 targetSha256 reasons')
        require(page['disposition'] in ('advance', 'noop') and page['reasons'] == [], 'BATCH_CLOSURE_INVALID')
    q = reader.blob(control['qualifierRef'], parse=True)
    selection_field = ' selectionArtifact' if type(q) is dict and 'selectionArtifact' in q else ''
    git_field = ' gitPublication' if type(q) is dict and 'gitPublication' in q else ''
    skipped_field = ' skipped' if type(q) is dict and 'skipped' in q else ''
    batch_exact(q, 'kind base run scopeDigest method sourceArtifact publicationArtifact scanStartMs rows'
                + selection_field + git_field + skipped_field)
    require(q['kind'] == 'guides-batch-qualification-v1' and q['base'] == base and q['run'] == run and q['scopeDigest'] == control['scopeDigest']
            and batch_digest('qualifier', q) == control['qualifierDigest'], 'BATCH_QUALIFIER_BINDING_INVALID')
    method = validate_profile_method(q['method'], expected_kind='fetch-producer-profile-v2', master=pins['master'], producer=run['head'],
                                     observed_tool=pins['trustedTools'], expected_digest=control['profileDigest'])
    require([r['pageId'] for r in q['rows']] == members, 'BATCH_MEMBER_SET_INVALID')
    receipts_opt = ' controlPlaneSource' if type(control['receiptsRoot']) is dict and 'controlPlaneSource' in control['receiptsRoot'] else ''
    receipts = batch_exact(control['receiptsRoot'], 'base scopeDigest qualifierRawSha256 pages' + receipts_opt)
    if receipts_opt:
        require(receipts['controlPlaneSource'] in ('git-toc', 'feishu-snapshot'), 'BATCH_RECEIPTS_BINDING_INVALID')
    expected_control_plane_field = receipts.get('controlPlaneSource')
    batch_control_plane = expected_control_plane_field or 'feishu-snapshot'
    _batch_publication(q, run, batch_control_plane)
    unique_ns_fields = set(namespace_sources.values())
    require(len(unique_ns_fields) == 1 and next(iter(unique_ns_fields)) == expected_control_plane_field, 'BATCH_NAMESPACE_INVALID')
    require(receipts['base'] == base and receipts['scopeDigest'] == control['scopeDigest'] and receipts['qualifierRawSha256'] == control['qualifierRef']['sha256']
            and [p['pageId'] for p in receipts['pages']] == members, 'BATCH_RECEIPTS_BINDING_INVALID')
    index = reader.object(control['indexRef'], 'kind base run discoveryRef discoveryDigest scopeDigest closureRef groupSha256 materialRoot materialDigest qualifierRef qualifierDigest method receiptsRoot pages obligationsRef writeEligible operations')
    require(index['kind'] == 'guides-batch-collection-index-v1' and index['writeEligible'] is False and index['operations'] == []
            and batch_digest('index', index) == control['indexDigest'], 'BATCH_INDEX_BINDING_INVALID')
    for key in ('base', 'run', 'discoveryRef', 'discoveryDigest', 'scopeDigest', 'closureRef', 'groupSha256', 'materialRoot', 'materialDigest', 'qualifierRef', 'qualifierDigest', 'receiptsRoot'):
        require(index[key] == control[key], 'BATCH_INDEX_BINDING_INVALID')
    require(index['method'] == method and index['obligationsRef'] == closure['obligationRefs'] and [p['pageId'] for p in index['pages']] == members, 'BATCH_INDEX_BINDING_INVALID')
    paths = set()
    for number, row in enumerate(q['rows']):
        row_opt = ' controlPlaneSource' if type(row) is dict and 'controlPlaneSource' in row else ''
        batch_exact(row, 'pageId materialDigest configuredTargets current oldNext target observedTrackHead runId attempt method recordId tableId sourceJobId baseline resultSha sampledDev outcomeKind receiptPath receiptOid receiptBytes receiptSha256 outputTuples bundleSha256 publicationSnapshotSha256 publishedOutputsSha256 classification' + row_opt)
        if row_opt:
            require(row['controlPlaneSource'] in ('git-toc', 'feishu-snapshot'), 'BATCH_ROW_BINDING_INVALID')
        require(row.get('controlPlaneSource') == expected_control_plane_field, 'BATCH_ROW_BINDING_INVALID')
        header = headers[row['pageId']]
        require(row['materialDigest'] == scope['pages'][number]['materialSha256'] == batch_digest('material', header)
                and row['current'] == header['current'] and row['oldNext'] == header['oldNext'] and row['configuredTargets'] == header['targets']
                and row['target'] == row['observedTrackHead'] == pins['source'] and row['sampledDev'] == pins['dev']
                and row['runId'] == run['id'] and row['attempt'] == 1 and row['method'] == method
                and row['classification'] == {'state': 'active', 'channel': 'current', 'reasons': []}
                and row['outcomeKind'] in ('success', 'reused'), 'BATCH_ROW_BINDING_INVALID')
        require(oid(row['baseline']) and oid(row['resultSha']) and type(row['sourceJobId']) is int and row['sourceJobId'] > 0
                and all(type(row[k]) is str and DIGEST.fullmatch(row[k]) for k in ('bundleSha256', 'publicationSnapshotSha256', 'publishedOutputsSha256')),
                'BATCH_ROW_BINDING_INVALID')
        retained = batch_exact(receipts['pages'][number], 'pageId recordId receiptPath receiptRef outputs')
        require(all(retained[k] == row[k] for k in ('pageId', 'recordId', 'receiptPath')) and row['receiptPath'] == f"generated/en/manifests/shared-pages/guides/{row['pageId']}.json"
                and retained['receiptRef']['sha256'] == row['receiptSha256'] and retained['receiptRef']['bytes'] == row['receiptBytes'], 'BATCH_RECEIPT_INVALID')
        receipt = reader.blob(retained['receiptRef'], parse=True, original=True)
        require(reader.seen[retained['receiptRef']['sha256']][1] == row['receiptOid'], 'BATCH_RECEIPT_INVALID')
        _batch_receipt_inputs(receipt, row, run, bool(git_field))
        nav = receipt['inputs']['fetch']['navigation']['navigationRecords']
        _batch_verify_receipt_navigation(nav, row, batch_control_plane)
        batch_sorted(row['outputTuples'], lambda o: o['manual'] + ':' + o['path'])
        require(len(row['outputTuples']) == len(row['configuredTargets']) == len(retained['outputs']), 'BATCH_OUTPUT_INVALID')
        render_targets = receipt['inputs']['fetch']['render_targets']['targets']
        expected_outputs = []
        for output, actual in zip(row['outputTuples'], retained['outputs']):
            target = _batch_output_target(output, row['configuredTargets'])
            batch_exact(output, 'manual path oid bytes sha256')
            batch_exact(actual, 'manual path ref')
            require(output['manual'] == actual['manual'] == target['manual'] and output['path'] == actual['path']
                    and actual['ref']['bytes'] == output['bytes'] and actual['ref']['sha256'] == output['sha256'] and output['path'] not in paths, 'BATCH_OUTPUT_INVALID')
            paths.add(output['path'])
            root = 'content/en/guides/' if output['manual'] == 'guides' else 'content/en/byoc/'
            require(output['path'] in (root + target['path'] + '.md', root + target['path'] + '.mdx'), 'BATCH_OUTPUT_INVALID')
            matching = [t for t in render_targets if t['manual'] == target['manual'] and t['path'] == target['path'] and t['channel'] == 'current']
            require(len(matching) == 1 and root + matching[0]['path'] + matching[0]['extension'] == output['path'], 'BATCH_OUTPUT_INVALID')
            require(reader.blob(actual['ref'])[1] == output['oid'], 'BATCH_OUTPUT_INVALID')
            expected_outputs.append({k: output[k] for k in ('manual', 'path', 'sha256')})
        # Original receipts retain producer order and pretty JSON bytes. Compare
        # tuples semantically; never canonicalize/rewrite their raw payload.
        require(_batch_receipt_outputs(receipt['outputs']) == expected_outputs, 'BATCH_OUTPUT_INVALID')
        producer_order = [{k: o[k] for k in ('manual', 'path', 'sha256')} for o in receipt['outputs']]
        require(sha256(json.dumps(producer_order, ensure_ascii=False, separators=(',', ':')).encode('utf-8')) == row['publishedOutputsSha256'], 'BATCH_OUTPUT_INVALID')
        index_page = batch_exact(index['pages'][number], 'pageId materialDigest disposition reportRef pinsRef')
        require(index_page['pageId'] == row['pageId'] and index_page['materialDigest'] == row['materialDigest']
                and index_page['disposition'] == dispositions['pages'][number]['disposition'], 'BATCH_INDEX_BINDING_INVALID')
        report_page = reader.object(index_page['reportRef'], 'kind base pageId materialDigest groupSha256 targets pins disposition supportRefs')
        pins_page = reader.object(index_page['pinsRef'], 'kind base pageId materialDigest groupSha256 row receiptRef outputRefs')
        require(report_page['kind'] == 'guides-batch-qualified-report-v1' and pins_page['kind'] == 'guides-batch-qualified-pins-v1'
                and report_page['base'] == pins_page['base'] == base and report_page['pageId'] == pins_page['pageId'] == row['pageId']
                and report_page['materialDigest'] == pins_page['materialDigest'] == row['materialDigest']
                and report_page['groupSha256'] == pins_page['groupSha256'] == control['groupSha256'] and report_page['targets'] == row['configuredTargets']
                and report_page['pins'] == pins and report_page['disposition'] == index_page['disposition'] and pins_page['row'] == row
                and pins_page['receiptRef'] == retained['receiptRef'] and pins_page['outputRefs'] == retained['outputs'], 'BATCH_PAGE_BINDING_INVALID')
        require(report_page['supportRefs'] == [materials['pages'][all_ids.index(row['pageId'])]['materialRef']], 'BATCH_PAGE_BINDING_INVALID')
    reader.finish()
    return {'kind': 'guides-batch-verified-v1', 'controlDigest': batch_digest('control', control),
            'indexRef': control['indexRef'], 'indexDigest': control['indexDigest']}


def batch_archive_admission(members):
    require(len(members) <= 64 and len({name for name, _ in members}) == len(members), 'BATCH_ARCHIVE_MEMBER_LIMIT')
    total = 0
    for name, raw in members:
        batch_path(name)
        require(len(raw) <= 16 * 1024**2, 'BATCH_ARCHIVE_ENTRY_LIMIT')
        total += len(raw)
        require(total <= 64 * 1024**2, 'BATCH_ARCHIVE_EXPANDED_LIMIT')
    return total


def batch_zip_bytes(members):
    batch_archive_admission(members)
    compressed = io.BytesIO()
    with zipfile.ZipFile(compressed, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
        for name, raw in members:
            archive.writestr(name, raw)
            require(compressed.tell() <= 16 * 1024**2, 'BATCH_ARCHIVE_COMPRESSED_LIMIT')
    raw_zip = compressed.getvalue()
    require(len(raw_zip) <= 16 * 1024**2, 'BATCH_ARCHIVE_COMPRESSED_LIMIT')
    return raw_zip


def batch_archive_identity(root_fd, archive_fd):
    actual = os.stat('collection.zip', dir_fd=root_fd, follow_symlinks=False)
    held = os.fstat(archive_fd)
    signature = lambda info: (info.st_dev, info.st_ino, info.st_mode, info.st_nlink, info.st_size, info.st_mtime_ns, info.st_ctime_ns)
    require(stat.S_ISREG(actual.st_mode) and actual.st_nlink == 1 and signature(actual) == signature(held), 'BATCH_ARCHIVE_REPLACED')
    return signature(held)


def _batch_root_check(parent_fd, root_fd, blobs_fd, root_name, control):
    require(type(root_name) is str and root_name not in ('', '.', '..') and '/' not in root_name
            and '\\' not in root_name and '\0' not in root_name, 'BATCH_ROOT_IDENTITY_INVALID')
    root_stat = os.stat(root_name, dir_fd=parent_fd, follow_symlinks=False)
    require(stat.S_ISDIR(root_stat.st_mode) and {'dev': str(root_stat.st_dev), 'ino': str(root_stat.st_ino)} == control['rootIdentity'],
            'BATCH_ROOT_IDENTITY_INVALID')
    _BatchReader(root_fd, blobs_fd, control).finish()


def _batch_reserve_fd(root_fd, extent):
    fs = os.fstatvfs(root_fd)
    require(fs.f_frsize >= 512 and fs.f_bavail >= 0, 'BATCH_FILESYSTEM_UNSUPPORTED')
    allocation = ((extent + fs.f_frsize - 1) // fs.f_frsize + 2) * fs.f_frsize
    require(fs.f_bavail * fs.f_frsize - allocation > 1024**3, 'BATCH_FREE_SPACE_FLOOR')


def commit_batch_pointer(parent_fd, root_fd, blobs_fd, root_name, control, pointer, acknowledgement, check_deadline=lambda: None):
    batch_exact(acknowledgement, 'kind controlDigest freshnessRemainingMs')
    require(acknowledgement['kind'] == 'guides-batch-commit-v1' and acknowledgement['controlDigest'] == batch_digest('control', control)
            and type(acknowledgement['freshnessRemainingMs']) is int
            and 0 < acknowledgement['freshnessRemainingMs'] <= 36 * 3600000 + 5 * 60000, 'BATCH_COMMIT_ACK_INVALID')
    require(len(pointer) <= 65536, 'BATCH_POINTER_LIMIT')
    check_deadline()
    _batch_root_check(parent_fd, root_fd, blobs_fd, root_name, control)
    # The staged pointer is never a success signal. linkat is exclusive and does
    # not overwrite any existing entry; both names are rooted at the held FD.
    stage = '.index-' + os.urandom(16).hex()
    fd = os.open(stage, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600, dir_fd=root_fd)
    installed = False
    try:
        with os.fdopen(fd, 'wb', closefd=False) as stream:
            stream.write(pointer)
            stream.flush()
            os.fsync(fd)
        _batch_root_check(parent_fd, root_fd, blobs_fd, root_name, control)
        check_deadline()
        os.link(stage, 'index.json', src_dir_fd=root_fd, dst_dir_fd=root_fd, follow_symlinks=False)
        installed = True
        os.fsync(root_fd)
        _batch_root_check(parent_fd, root_fd, blobs_fd, root_name, control)
        os.unlink(stage, dir_fd=root_fd)
        os.fsync(root_fd)
        require(os.fstat(fd).st_nlink == 1, 'BATCH_POINTER_REPLACED')
        check_deadline()
        return os.fstat(fd).st_dev, os.fstat(fd).st_ino
    except Exception:
        if installed:
            _batch_retract_pointer(root_fd, (os.fstat(fd).st_dev, os.fstat(fd).st_ino))
        raise
    finally:
        os.close(fd)


def _batch_retract_pointer(root_fd, expected):
    actual = os.stat('index.json', dir_fd=root_fd, follow_symlinks=False)
    require((actual.st_dev, actual.st_ino) == expected and stat.S_ISREG(actual.st_mode), 'BATCH_POINTER_REPLACED')
    os.unlink('index.json', dir_fd=root_fd)


def batch_commit_lifecycle_guard(acknowledgement, scan_start_ms, origin, verified_monotonic):
    batch_exact(acknowledgement, 'kind controlDigest freshnessRemainingMs')
    budget = acknowledgement['freshnessRemainingMs']
    require(type(budget) is int and 0 < budget <= 36 * 3600000 + 5 * 60000, 'BATCH_COMMIT_ACK_INVALID')
    def check():
        # The private parent samples this budget AFTER final freshness. Our ACK
        # instant is earlier, so charging the ENTIRE round trip is conservative
        # and never reconstructs unseen elapsed time from a wall-clock delta.
        elapsed = (time.monotonic() - verified_monotonic) * 1000
        require(0 <= elapsed < budget, 'BATCH_FRESHNESS_EXPIRED')
        if origin['kind'] == 'observed':
            now = time.time() * 1000
            require(scan_start_ms - now <= 5 * 60000 and now - scan_start_ms <= 36 * 3600000, 'BATCH_FRESHNESS_EXPIRED')
    return check


def _batch_verify_publish():
    # Two bounded newline frames; no EOF is required before independent final
    # freshness. The parent keeps the same descriptors alive until settlement.
    first = sys.stdin.buffer.readline(65537)
    require(first.endswith(b'\n') and len(first) <= 65536, 'BATCH_CONTROL_LIMIT')
    envelope = batch_exact(batch_parse(first[:-1]), 'control rootName remainingMs')
    require(type(envelope['remainingMs']) is int and 0 < envelope['remainingMs'] <= 600000, 'BATCH_OPERATION_DEADLINE')
    deadline = time.monotonic() + envelope['remainingMs'] / 1000
    archive_state = None
    lifecycle_check = None
    def remaining():
        require(time.monotonic() < deadline, 'BATCH_OPERATION_DEADLINE')
        if lifecycle_check is not None:
            lifecycle_check()
        if archive_state is not None:
            require(batch_archive_identity(4, archive_state[0]) == archive_state[1], 'BATCH_ARCHIVE_REPLACED')
    control, root_name = envelope['control'], envelope['rootName']
    _batch_root_check(6, 4, 5, root_name, control)
    reader = _BatchReader(4, 5, control)
    verified = verify_batch_collection(4, 5, control, reader)
    index = reader.objects[control['indexRef']['sha256']]
    refs = [('index.json', control['indexRef']), ('qualification.json', control['qualifierRef'])]
    for page in index['pages']:
        refs += [(f"pages/{page['pageId']}/report.json", page['reportRef']),
                 (f"pages/{page['pageId']}/pins.json", page['pinsRef'])]
    # Already verified canonical objects: no second raw-payload hashing pass.
    members = [(name, batch_canonical(reader.objects[ref['sha256']])) for name, ref in refs]
    expanded = batch_archive_admission(members)
    raw_zip = batch_zip_bytes(members)
    archive_info = {'path': 'collection.zip', 'sha256': sha256(raw_zip), 'bytes': len(raw_zip),
                    'expandedBytes': expanded, 'members': [name for name, _ in refs]}
    remaining()
    _batch_reserve_fd(4, len(raw_zip))
    fd = os.open('collection.zip', os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600, dir_fd=4)
    with os.fdopen(fd, 'wb', closefd=False) as stream:
        stream.write(raw_zip)
        stream.flush()
        os.fsync(fd)
    # Retain the archive descriptor through freshness and pointer settlement.
    archive_state = (fd, batch_archive_identity(4, fd))
    require(os.fstat(fd).st_size == len(raw_zip), 'BATCH_ARCHIVE_REPLACED')
    reader.finish()
    pointer = batch_canonical({'kind': 'guides-batch-collection-pointer-v1', 'origin': control['base']['origin'],
                               **{k: verified[k] for k in ('controlDigest', 'indexRef', 'indexDigest')},
                               'archive': archive_info, 'writeEligible': False, 'operations': []})
    require(len(pointer) <= 65536, 'BATCH_POINTER_LIMIT')
    verified_monotonic = time.monotonic()
    os.write(3, batch_canonical(verified) + b'\n')
    second = sys.stdin.buffer.readline(65537 - len(first))
    require(second.endswith(b'\n') and len(first) + len(second) <= 65536, 'BATCH_COMMIT_ACK_INVALID')
    require(sys.stdin.buffer.read(1) == b'', 'BATCH_COMMIT_ACK_INVALID')
    acknowledgement = batch_parse(second[:-1])
    lifecycle_check = batch_commit_lifecycle_guard(acknowledgement, reader.objects[control['qualifierRef']['sha256']]['scanStartMs'],
                                                   control['base']['origin'], verified_monotonic)
    remaining()
    _batch_reserve_fd(4, len(pointer))
    result = batch_canonical({**verified, 'kind': 'guides-batch-published-v1'})
    require(len(result) + len(batch_canonical(verified)) + 1 <= 65536, 'BATCH_ACK_LIMIT')
    installed = commit_batch_pointer(6, 4, 5, root_name, control, pointer, acknowledgement, remaining)
    try:
        remaining()
        require(os.write(3, result) == len(result), 'BATCH_ACK_LIMIT')
    except Exception:
        _batch_retract_pointer(4, installed)
        raise


if __name__ == "__main__":
    if sys.argv[1:] == ["verify-and-publish-batch-collection"]:
        try:
            _batch_verify_publish()
        except Exception as exc:
            print(str(exc) if isinstance(exc, Hold) else type(exc).__name__, file=sys.stderr)
            sys.exit(1)
    elif sys.argv[1:] == ["verify-batch-collection"]:
        try:
            raw = sys.stdin.buffer.read(65537)
            require(len(raw) <= 65536, "BATCH_CONTROL_LIMIT")
            result = batch_canonical(verify_batch_collection(4, 5, batch_parse(raw)))
            require(len(result) <= 65536, "BATCH_ACK_LIMIT")
            os.write(3, result)
        except Exception as exc:
            print(str(exc) if isinstance(exc, Hold) else type(exc).__name__, file=sys.stderr)
            sys.exit(1)
    elif sys.argv[1:] == ["verify-fetch"]:
        try:
            verify_fetch(json.loads(sys.stdin.buffer.read(65537)), metadata, datetime.now(timezone.utc))
        except Exception as exc:
            print(str(exc) if isinstance(exc, Hold) else type(exc).__name__, file=sys.stderr)
            sys.exit(1)
    elif not sys.argv[1:]:
        sys.exit(main())
    else:
        sys.exit(2)
