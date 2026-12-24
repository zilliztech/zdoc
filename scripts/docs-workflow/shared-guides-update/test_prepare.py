from datetime import datetime, timedelta, timezone
from hashlib import sha256
import base64
from copy import deepcopy
import json
import io
from contextlib import redirect_stdout
from unittest.mock import Mock, patch
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import prepare as p

HERE = Path(__file__).resolve().parent
NOW = datetime(2026, 1, 2, tzinfo=timezone.utc)
START = NOW - timedelta(hours=1)
UID = 100
MASTER = "a" * 40
DEV = "d" * 40
SOURCE = "b" * 40
CURRENT = "c" * 40


class Fetch:
    def __init__(self):
        self.run = {"id": UID, "run_attempt": 2, "head_sha": MASTER, "head_branch": "master",
                    "event": "schedule", "status": "completed", "conclusion": "success", "workflow_id": 83360731,
                    "path": ".github/workflows/fetch-docs.yml", "repository": {"id": p.REPO_ID},
                    "head_repository": {"id": p.REPO_ID}, "updated_at": NOW.isoformat()}
        self.job = {"id": 200, "run_id": UID, "run_attempt": 2, "head_sha": MASTER, "status": "completed",
                    "conclusion": "success", "name": "produce_guides_sources / fetch",
                    "steps": [{"name": "Fetch shared guides sources", "conclusion": "success", "started_at": START.isoformat()}]}
        self.record = {"status": "prepared", "page": p.PAGE, "fetchRun": UID, "fetchAttempt": 2,
                       "fetchProducer": MASTER, "scanStart": START.isoformat(), "sourceJob": 200}
        self.artifacts = {}
        for key, aid, name in (("sourceZip", 201, "guides-sources-en-100"), ("publicationZip", 202, "publication-results-fetch-100-2")):
            digest = sha256(name.encode()).hexdigest()
            self.record[key] = {"id": aid, "sha256": digest, "bytes": 10}
            self.artifacts[aid] = {"id": aid, "name": name, "expired": False, "digest": "sha256:" + digest,
                                   "size_in_bytes": 10, "workflow_run": {"id": UID, "head_sha": MASTER,
                                    "head_branch": "master", "repository_id": p.REPO_ID, "head_repository_id": p.REPO_ID}}
        self.history = [[self.run], [], []]
        self.recent = [[self.run], []]
        self.jobs = {UID: [self.job]}
        self.protected = True

    def get(self, path):
        if path == "/branches/master":
            return {"name": "master", "protected": self.protected}
        if "branch=master&per_page=20" in path:
            rows = self.recent[int("sync-master" in path)]
            return {"workflow_runs": rows, "total_count": len(rows)}
        if "/artifacts?name=" in path:
            name = path.split("name=")[1].split("&")[0]
            items = [item for item in self.artifacts.values() if item["name"] == name]
            return {"total_count": len(items), "artifacts": items}
        if path.startswith("/actions/runs/"):
            jobs = self.jobs[int(path.split("/")[3])]
            return {"jobs": jobs, "total_count": len(jobs)}
        if path.startswith("/actions/jobs/"):
            return self.job
        if path.startswith("/actions/artifacts/"):
            return self.artifacts[int(path.split("/")[-1])]
        if "?created=" in path:
            rows = self.history[2 if "sync-master" in path else int("requested" in path)]
            return {"workflow_runs": rows, "total_count": len(rows)}
        raise AssertionError(path)

    def verify(self):
        p.verify_fetch(self.record, self.get, NOW)


class GitPublication(Fetch):
    def __init__(self):
        super().__init__()
        self.run.update(workflow_id=325883305, path=".github/workflows/sync-master-tooling-to-dev.yml",
                        run_attempt=1, head_sha=CURRENT, event="push", actor={"id": 123}, triggering_actor={"id": 123})
        self.job.update(name="Merge exact master tooling into dev through a validated PR", run_attempt=1,
                        head_sha=CURRENT, steps=[
                            {"name": "Resolve immutable master and dev identities", "conclusion": "success"},
                            {"name": "Validate and publish Git Guides", "conclusion": "success",
                             "started_at": START.isoformat(), "completed_at": NOW.isoformat()},
                            {"name": "Retain Git Guides publication evidence", "conclusion": "success",
                             "started_at": NOW.isoformat(), "completed_at": NOW.isoformat()}])
        self.recent = [[], [self.run]]
        self.history = [[], [], [self.run]]
        self.artifacts[202]["name"] = "guides-git-publication-100-1"
        self.artifacts[202]["created_at"] = NOW.isoformat()
        self.artifacts[202]["workflow_run"]["head_sha"] = CURRENT
        self.record.update(master=MASTER, fetchAttempt=1, workflowHeadSha=CURRENT, workflowActor=123,
                           workflowEvent="push", publicationResultSha=DEV, sourceZip=deepcopy(self.record["publicationZip"]),
                           producerAuthentication={"kind": "fetch-producer-profile-v1", "trustedTools": MASTER,
                                                   "producer": MASTER, "profileSha256": "e" * 64})


class RejectedManualFetchTest(unittest.TestCase):
    """A failed manual dispatch can only be excluded as a competitor to Git."""

    def setUp(self):
        self.start = datetime(2026, 12, 24, 5, tzinfo=timezone.utc)
        self.selected = dict(GitPublication().run, updated_at="2026-12-24T05:30:00Z")
        self.manual = dict(Fetch().run, id=101, event="workflow_dispatch", run_attempt=1,
                           actor={"id": 23}, triggering_actor={"id": 23}, conclusion="failure",
                           created_at="2026-12-24T05:15:00Z", updated_at="2026-12-24T05:50:00Z",
                           repository={"id": p.REPO_ID, "full_name": p.REPO})
        # Sanitized attempt-jobs response. The two reporting/cleanup tails
        # have gaps in their step numbers even on the original attempt.
        executed = {
            "aggregate": (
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
            ),
            "prepare": (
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
            ),
        }
        skipped = (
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
        )
        self.jobs = [
            dict(id=200 + i, run_id=101, run_attempt=1, head_sha=MASTER, head_branch="master",
                 name=name, status="completed", conclusion="failure" if name in executed else "skipped",
                 steps=[dict(number=n, name=label, status="completed", conclusion=result)
                        for n, label, result in executed.get(name, ())])
            for i, name in enumerate((*executed, *skipped))
        ]

    def check(self, *, jobs=None, manual=None, dispatched=None, selected=None):
        manual = self.manual if manual is None else manual
        selected = self.selected if selected is None else selected
        jobs = self.jobs if jobs is None else jobs
        dispatched = [manual] if dispatched is None else dispatched

        def get(path):
            if path.startswith("/actions/runs/101/attempts/"):
                return {"total_count": len(jobs), "jobs": jobs}
            if "fetch-docs.yml/runs?" in path:
                rows = [manual] + ([selected] if selected["workflow_id"] == p.FETCH else [])
            elif "sync-master-tooling-to-dev.yml/runs?" in path:
                rows = [selected] if selected["workflow_id"] == p.SYNC else []
            elif path.startswith("/actions/runs?event=workflow_dispatch&"):
                rows = dispatched if "created=%3E%3D" in path else []
            else:
                self.fail(path)
            return {"total_count": len(rows), "workflow_runs": rows}

        p.check_histories(get, selected, self.start)

    def test_excludes_exact_rejection_only_from_git_history(self):
        self.check(jobs=self.jobs[::-1])
        with self.assertRaises(p.Hold):
            p.publication_job(Mock(), self.manual)
        with self.assertRaises(p.Hold):
            self.check(selected=dict(Fetch().run, updated_at=self.selected["updated_at"]))
        for change in (dict(event="schedule"), dict(status="queued"), dict(conclusion="cancelled"),
                       dict(run_attempt=2), dict(head_branch="other"), dict(triggering_actor={"id": 42}),
                       dict(triggering_actor={"id": 23.0}), dict(actor=None)):
            with self.subTest(change=change), self.assertRaises(p.Hold):
                self.check(manual=dict(self.manual, **change))
        for rows in ([], [dict(self.manual, run_attempt=2)], [dict(self.manual, status="in_progress")],
                     [dict(self.manual, triggering_actor={"id": 42})], [dict(self.manual, triggering_actor=None)],
                     [dict(self.manual, head_repository={"id": 999})], [dict(self.manual, head_repository=None)],
                     [dict(self.manual, actor={"id": 23.0})]):
            with self.subTest(rows=rows), self.assertRaises(p.Hold):
                self.check(dispatched=rows)

    def test_requires_all_jobs_and_the_exact_attempt(self):
        for i, job in enumerate(self.jobs):
            remaining = self.jobs[:i] + self.jobs[i+1:]
            for change in (None, dict(conclusion="success"), dict(status="in_progress"),
                           dict(name="unexpected"), dict(head_sha=DEV), dict(run_attempt=2),
                           dict(run_attempt=True), dict(run_id=123), dict(steps=None)):
                with self.subTest(job=job["name"], change=change), self.assertRaises(p.Hold):
                    self.check(jobs=remaining + ([] if change is None else [dict(job, **change)]))
            if not job["steps"]:
                with self.subTest(job=job["name"]), self.assertRaises(p.Hold):
                    self.check(jobs=remaining + [dict(job, steps=self.jobs[0]["steps"])])
        for name in ("prepare", "publish_ready", "new_writer"):
            with self.subTest(extra=name), self.assertRaises(p.Hold):
                self.check(jobs=[*self.jobs, dict(self.jobs[-1], id=999, name=name)])

    def test_rejects_step_drift_including_early_or_late_failure(self):
        for job in self.jobs:
            for i, step in enumerate(job["steps"]):
                changed = "skipped" if step["conclusion"] == "success" else "success"
                for change in (None, dict(conclusion=changed), dict(status="queued"),
                               dict(name="unknown"), dict(number=0)):
                    with self.subTest(job=job["name"], step=step["name"], change=change), self.assertRaises(p.Hold):
                        jobs = deepcopy(self.jobs)
                        steps = jobs[self.jobs.index(job)]["steps"]
                        if change is None:
                            steps.pop(i)
                        else:
                            steps[i].update(change)
                        self.check(jobs=jobs)


class PublicationTest(unittest.TestCase):
    def test_git_publication_binds_head_and_later_master_on_push_and_schedule(self):
        for event in ("push", "schedule"):
            git = GitPublication()
            git.run["event"] = git.record["workflowEvent"] = event
            requests = Mock(wraps=git.get)
            p.verify_fetch(git.record, requests, NOW)
            paths = [call.args[0] for call in requests.call_args_list]
            self.assertIn("/actions/runs/100/artifacts?name=guides-git-publication-100-1&per_page=100", paths)
            self.assertNotIn("/actions/artifacts/201", paths)
            for workflow, days in (("sync-master", 35), ("fetch-docs", 70), ("fetch-guides", 70)):
                date = (START - timedelta(days=days)).date().isoformat()
                self.assertTrue(any(workflow in path and "created=%3E%3D" + date in path for path in paths))

    def test_git_writer_rechecks_attempt_actor_steps_artifact_and_profile(self):
        for change in ("head", "attempt", "branch", "actor", "event", "protection", "repository", "owner",
                       "failed", "job", "time", "upload", "wrong_job", "diagnostic", "expired", "digest", "split",
                       "producer", "missing", "history"):
            with self.subTest(change=change), self.assertRaises(p.Hold):
                git = GitPublication()
                if change == "head":
                    git.record["workflowHeadSha"] = MASTER
                elif change == "attempt":
                    git.run["run_attempt"] = 2
                elif change == "branch":
                    git.run["head_branch"] = "dev"
                elif change == "actor":
                    git.run["triggering_actor"]["id"] += 1
                elif change == "event":
                    git.run["event"] = "pull_request"
                elif change == "protection":
                    git.protected = False
                elif change == "repository":
                    git.run["head_repository"]["id"] += 1
                elif change == "owner":
                    git.artifacts[202]["workflow_run"]["id"] += 1
                elif change == "failed":
                    git.run["conclusion"] = "failure"
                elif change == "job":
                    git.job["name"] += " extra"
                elif change == "time":
                    git.job["steps"][1]["started_at"] = NOW.isoformat()
                elif change == "upload":
                    git.artifacts[202]["created_at"] = START.isoformat()
                elif change == "wrong_job":
                    git.jobs[UID] = [dict(git.job, id=999)]
                elif change == "diagnostic":
                    git.artifacts[202]["name"] = "guides-checks-100-1"
                elif change == "expired":
                    git.artifacts[202]["expired"] = True
                elif change == "digest":
                    git.artifacts[202]["digest"] = "sha256:" + "0" * 64
                elif change == "split":
                    git.record["sourceZip"]["id"] = 201
                elif change == "producer":
                    git.record["producerAuthentication"]["producer"] = CURRENT
                elif change == "missing":
                    del git.record["publicationResultSha"]
                elif change == "history":
                    git.history[2] = [dict(git.run, actor={"id": 3}, triggering_actor={"id": 3})]
                git.verify()

    def add_run(self, target, other, updated=NOW):
        sync = other.run["workflow_id"] == p.SYNC
        extra = dict(other.run, id=101, updated_at=updated.isoformat())
        target.recent[int(sync)].append(extra)
        target.history[2 if sync else 0].append(extra)
        target.jobs[101] = [dict(other.job, id=301, run_id=101)]
        return extra, target.jobs[101][0]

    def add_non_english(self, target):
        sync = GitPublication()
        run, _ = self.add_run(target, sync, NOW + timedelta(minutes=1))
        ref = dict(sync.record["publicationZip"], id=303, name="guides-git-publication-101-1")
        item = dict(sync.artifacts[202], id=303, name=ref["name"])
        item["workflow_run"]["id"] = run["id"]
        target.artifacts[303] = item
        proof = {"runId": run["id"], "headSha": run["head_sha"], "event": run["event"],
                 "actorId": run["actor"]["id"], "artifact": ref}
        target.record["skipped"] = [proof]
        return proof

    def test_skip_non_english_after_content_check_and_repeat_metadata_checks(self):
        for target in (Fetch(), GitPublication()):
            proof = self.add_non_english(target)
            inspect = Mock(side_effect=lambda row: proof if row["id"] == 101 else None)
            self.assertEqual(p.select_fetch(target.get, inspect=inspect)["id"], UID)
            self.assertEqual(inspect.call_args_list[0].args[0]["id"], 101)
            get = Mock(wraps=target.get)
            p.verify_fetch(target.record, get, NOW)
            self.assertEqual(sum("/runs/101/artifacts?" in call.args[0] for call in get.call_args_list), 2)
            del target.record["skipped"]
            with self.assertRaises(p.Hold):
                target.verify()

    def test_prepare_pins_dev_before_inspection_and_retains_only_the_non_english_binding(self):
        target = GitPublication()
        proof = self.add_non_english(target)
        record = {"runAttempt": 1}
        env = {"GITHUB_REPOSITORY": p.REPO, "GITHUB_REPOSITORY_ID": str(p.REPO_ID),
               "GITHUB_REF": "refs/heads/master", "DISCOVERY_JSON": "{}"}
        order = []

        def inspect(root, tool, node, dev, candidate):
            self.assertEqual(dev, DEV)
            order.append(candidate["id"])
            return proof if candidate["id"] == 101 else None

        with (patch.dict(os.environ, env), patch.object(p, "metadata", target.get),
              patch.object(p, "discovery_pins", return_value={"page": p.PAGE, "dev": DEV}),
              patch.object(p.shutil, "which", return_value="/node"),
              patch.object(p.subprocess, "check_output", return_value="v22.23.4"),
              patch.object(p, "profile_receipt"), patch.object(p, "inspect_publication", inspect),
              patch.object(p, "setup_dev", side_effect=lambda *_: order.append("dev")),
              patch.object(p, "setup", side_effect=p.Hold("inspection complete"))):
            with self.assertRaisesRegex(p.Hold, "inspection complete"):
                p.prepare(HERE, HERE, record)
        self.assertEqual(order, ["dev", 101, UID])
        self.assertEqual(record["skipped"], [proof])
        self.assertEqual(record["fetchRun"], UID)

    def test_missing_or_changed_non_english_evidence_holds(self):
        for change in ("absent", "missing-history", "failed", "head", "actor", "event", "name", "bytes",
                       "expired", "digest", "wrong-id", "replaced", "duplicate", "unprotected", "attempt"):
            with self.subTest(change=change), self.assertRaises(p.Hold):
                target = Fetch()
                proof = self.add_non_english(target)
                if change == "absent":
                    target.recent[1] = []
                elif change == "missing-history":
                    target.history[2] = []
                elif change == "failed":
                    target.jobs[101][0]["steps"][2]["conclusion"] = "failure"
                elif change == "head":
                    proof["headSha"] = MASTER
                elif change == "actor":
                    target.history[2] = [dict(target.history[2][0], actor={"id": 3}, triggering_actor={"id": 3})]
                elif change == "event":
                    proof["event"] = "schedule"
                elif change == "name":
                    proof["artifact"]["name"] = "guides-checks-101-1"
                elif change == "bytes":
                    proof["artifact"]["bytes"] += 1
                elif change == "expired":
                    target.artifacts[303]["expired"] = True
                elif change == "digest":
                    target.artifacts[303]["digest"] = "sha256:" + "0" * 64
                elif change == "wrong-id":
                    target.artifacts[303]["id"] += 1
                elif change == "replaced":
                    target.artifacts[304] = dict(target.artifacts[303], id=304)
                elif change == "duplicate":
                    target.record["skipped"].append(proof)
                elif change == "unprotected":
                    target.protected = False
                elif change == "attempt":
                    target.history[2][0]["run_attempt"] = 2
                target.verify()

    def test_skip_helper_requires_a_successful_strict_response_for_pinned_dev(self):
        with tempfile.TemporaryDirectory() as temp, patch.dict(os.environ, {"GH_TOKEN": "fixture", "OTHER": "private"}):
            root = Path(temp)
            target = Fetch()
            proof = self.add_non_english(target)
            run = target.recent[1][0]
            def inspect():
                return p.inspect_publication(root, HERE, "/node", DEV, run)
            for skip in (proof, None):
                reply = subprocess.CompletedProcess([], 0, json.dumps({"skip": skip}).encode())
                with patch.object(p.subprocess, "run", return_value=reply) as call:
                    self.assertEqual(inspect(), skip)
                self.assertEqual(call.call_args.args[0][-3:], [str((root / "dev.git").resolve()), DEV, "101"])
                self.assertEqual(call.call_args.kwargs["cwd"], HERE)
                self.assertEqual(call.call_args.kwargs["env"], {**p.CLEAN, "GH_TOKEN": "fixture"})
            for code, raw in ((2, b'{"skip":null}'), (0, b'{}'), (0, b'{"skip":null,"skip":null}'),
                              (0, b'{"skip":true}'), (0, b'{"skip":{},"more":true}')):
                with patch.object(p.subprocess, "run", return_value=subprocess.CompletedProcess([], code, raw)):
                    with self.assertRaises(p.Hold):
                        inspect()

    def test_batch_skip_bindings_are_unique_bounded_and_disjoint(self):
        proof = self.add_non_english(Fetch())
        artifact = {"id": 201, "bytes": 10, "sha256": "1" * 64}
        q = {"sourceArtifact": artifact, "publicationArtifact": dict(artifact, id=202), "scanStartMs": 123}
        p._batch_publication({**q, "skipped": [proof]}, {"id": UID}, "git-toc")
        for skipped in (None, [], [proof, proof], [dict(proof, runId=UID)], [dict(proof, actorId=True)],
                        [dict(proof, artifact=dict(proof["artifact"], id=201))],
                        [dict(proof, artifact=dict(proof["artifact"], bytes=1024**2 + 1))],
                        [dict(proof, artifact=dict(proof["artifact"], token="not-allowed"))]):
            with self.subTest(skipped=skipped), self.assertRaisesRegex(p.Hold, "GIT_SKIP_INVALID"):
                p._batch_publication({**q, "skipped": skipped}, {"id": UID}, "git-toc")

    def test_busy_sync_history_cannot_hide_a_newer_publication_behind_an_old_fetch(self):
        fetch = Fetch()
        sync = GitPublication()
        for i in range(101):
            uid = 500 - i
            row = dict(sync.run, id=uid, updated_at=(NOW + timedelta(minutes=102 - i)).isoformat())
            fetch.recent[1].append(row)
            job = deepcopy(sync.job)
            job.update(id=1000 + i, run_id=uid)
            job["steps"][-1]["conclusion"] = "skipped"
            fetch.jobs[uid] = [job]

        def lookup(count, mutate=lambda data: data):
            def get(path):
                if "sync-master-tooling-to-dev.yml/runs" not in path:
                    return fetch.get(path)
                page = int(path.split("&page=")[1]) if "&page=" in path else 1
                self.assertIn(page, range(1, 6))
                data = {"total_count": count, "workflow_runs": fetch.recent[1][(page - 1) * 20:min(count, page * 20)]}
                return mutate(data) if page == 2 else data
            return p.select_fetch(get)["id"]

        fetch.run["updated_at"] = fetch.recent[1][19]["updated_at"]
        fetch.jobs[481][0]["steps"][-1]["conclusion"] = "success"
        for count in (20, 21):
            self.assertEqual(lookup(count), UID)
        fetch.run["updated_at"] = NOW.isoformat()
        fetch.jobs[481][0]["steps"][-1]["conclusion"] = "skipped"
        fetch.jobs[480][0]["steps"][-1]["conclusion"] = "success"
        self.assertEqual(lookup(21), 480)
        for change in (lambda d: dict(d, total_count=22), lambda d: dict(d, workflow_runs=[]),
                       lambda d: dict(d, workflow_runs=fetch.recent[1][:1]),
                       lambda d: dict(d, workflow_runs=[dict(d["workflow_runs"][0], status="in_progress")]),
                       lambda d: dict(d, workflow_runs=[dict(d["workflow_runs"][0], updated_at=(NOW + timedelta(days=1)).isoformat())])):
            with self.assertRaises(p.Hold):
                lookup(21, change)
        fetch.jobs[480][0]["steps"][-1]["conclusion"] = "skipped"
        self.assertEqual(lookup(21), UID)
        with self.assertRaises(p.Hold):
            lookup(101)

    def test_skip_only_proven_non_publishing_sync_before_fetch_and_on_recheck(self):
        for mode in ("manual", "legacy", "shadow", "skipped", "partial", "duplicate", "failed", "unknown", "published"):
            with self.subTest(mode=mode):
                fetch = Fetch()
                run, job = self.add_run(fetch, GitPublication(), NOW + timedelta(minutes=1))
                if mode == "manual":
                    run["event"] = "workflow_dispatch"
                elif mode == "legacy":
                    job["steps"] = job["steps"][:1]
                elif mode in ("shadow", "skipped"):
                    job["steps"][2]["conclusion"] = "skipped"
                    if mode == "skipped":
                        job["steps"][1]["conclusion"] = "skipped"
                elif mode == "partial":
                    job["steps"].pop()
                elif mode == "duplicate":
                    job["steps"].append(job["steps"][2])
                elif mode == "failed":
                    job["steps"][2]["conclusion"] = "failure"
                elif mode == "unknown":
                    job["steps"] = []
                if mode in ("manual", "legacy", "shadow", "skipped"):
                    fetch.verify()
                else:
                    with self.assertRaises(p.Hold):
                        fetch.verify()

    def test_new_reference_only_fetch_does_not_displace_git_but_rollback_does(self):
        git = GitPublication()
        run, job = self.add_run(git, Fetch(), NOW + timedelta(minutes=1))
        run["run_attempt"] = job["run_attempt"] = 1
        skipped = [dict(job, id=i, name=n, conclusion="skipped")
                   for i, n in enumerate(("produce_guides_sources", "produce_guides"), 302)]
        git.jobs[101] = skipped
        git.verify()
        git.jobs[101] = skipped[:1]
        with self.assertRaises(p.Hold):
            git.verify()
        git.jobs[101] = [job]
        self.assertEqual(p.select_fetch(git.get)["id"], 101)
        with self.assertRaises(p.Hold):
            git.verify()
        run.update(status="in_progress", updated_at=(START - timedelta(minutes=1)).isoformat())
        with self.assertRaisesRegex(p.Hold, "SUPERSEDED"):
            git.verify()

    def test_partial_duplicate_or_drifting_inventory_is_never_a_skip(self):
        git = GitPublication()
        for response in ({"total_count": 2, "jobs": [git.job]}, {"total_count": 2, "jobs": [git.job, git.job]},
                         {"total_count": 1, "jobs": [dict(git.job, run_id=111)]}, {"total_count": 0, "jobs": []}):
            with self.subTest(response=response), self.assertRaisesRegex(p.Hold, "JOBS_INCOMPLETE"):
                p.attempt_jobs(lambda _: response, git.run)
        git.history[2].append(dict(git.run, id=77, updated_at=START.isoformat()))
        git.jobs[77] = [dict(git.job, run_id=77)]
        with self.assertRaisesRegex(p.Hold, "SUPERSEDED"):
            git.verify()

    def test_batch_binding_rejects_git_metadata_on_fetch_and_cross_page_drift(self):
        artifact = {"id": 1, "bytes": 10, "sha256": "1" * 64}
        run = {"head": MASTER}
        row = {"sourceJobId": 17, "baseline": SOURCE, "resultSha": DEV}
        q = {"method": {"producer": MASTER}, "scanStartMs": 12345, "rows": [row, dict(row)],
             "sourceArtifact": artifact, "publicationArtifact": dict(artifact),
             "gitPublication": {"masterSha": MASTER, "headSha": CURRENT}}
        p._batch_publication(q, run, "git-toc")
        for changes in ({"sourceArtifact": dict(artifact, id=2)}, {"selectionArtifact": dict(artifact, id=3)},
                        {"method": {"producer": CURRENT}}, {"rows": [row, dict(row, resultSha=SOURCE)]},
                        {"gitPublication": {"masterSha": SOURCE, "headSha": CURRENT}},
                        {"gitPublication": {"masterSha": MASTER, "headSha": "0" * 40}}):
            with self.subTest(changes=changes), self.assertRaises(p.Hold):
                p._batch_publication({**q, **changes}, run, "git-toc")
        with self.assertRaises(p.Hold):
            p._batch_publication(q, run, "feishu-snapshot")
        del q["gitPublication"]
        with self.assertRaises(p.Hold):
            p._batch_publication(q, run, "git-toc")
        q["sourceArtifact"] = dict(artifact, id=2)
        p._batch_publication(q, run, "git-toc")

    def test_batch_git_requires_both_receipt_pins_even_when_reused(self):
        for outcome in ("success", "reused"):
            row = {"pageId": p.PAGE, "current": CURRENT, "oldNext": SOURCE, "baseline": DEV, "outcomeKind": outcome}
            inputs = {"milvus_docs": {"repository": "milvus-io/milvus-docs", "current": CURRENT, "next": SOURCE},
                      "zdoc": {"commit": MASTER}, "tools": {"zdoc": MASTER}, "dev": {"commit": DEV}}
            receipt = {"schema_version": 1, "page": p.PAGE, "token": "shared-" + p.PAGE, "channel": None, "inputs": inputs}
            p._batch_receipt_inputs(receipt, row, {"head": MASTER}, True)
            inputs["milvus_docs"]["next"] = CURRENT
            p._batch_receipt_inputs(receipt, row, {"head": MASTER}, False)
            with self.assertRaisesRegex(p.Hold, "CURRENT_OWNER_INVALID"):
                p._batch_receipt_inputs(receipt, row, {"head": MASTER}, True)


class PreparationTest(unittest.TestCase):
    def test_equivalent_source_requires_exact_flat_variable_measurements(self):
        variables = {'product': 'Zilliz Cloud'}
        dep = dict(kind='variable', identity='product', state='resolved', sha256=p.sha256(b'"Zilliz Cloud"'))
        source = b'{{var.Product}} / {{var.PRODUCT}}'
        p._batch_equivalent_source(source, variables, [dep])
        for content, manifest, deps in [
            (source, variables, []), (source, variables, [dict(dep, sha256='1' * 64)]),
            (source, variables, [dep, dep]), (source, dict(variables, PRODUCT='other'), [dep]),
            (source, {'product': '{{ fragment }}'}, [dep]), (b'![img](a)', {}, []), (b'<Img />', {}, []),
            (b'{{fragments/p.md}}', {}, []), (b'\xff', {}, []), (' \ufeff \ufeff '.encode(), {}, [])
        ]:
            with self.subTest(content=content, manifest=manifest, deps=deps), self.assertRaisesRegex(p.Hold, p._EQUIVALENCE_ERROR):
                p._batch_equivalent_source(content, manifest, deps)

    def test_equivalent_intervals_require_native_render_with_same_source_context(self):
        page = 'page'
        prefix = f'shared-docs/guides/pages/{page}/'
        source = 'site/en/source.md'
        targets = [dict(manual='guides', path='docs/page'), dict(manual='guides-byoc', path='docs/page')]
        config = dict(pageId=page, sourceFile=source, files=[
            dict(path=prefix + 'page.yaml', ref='yaml'), dict(path=prefix + 'lock.yaml', ref='lock'),
            dict(path='config/guides/en/Variables.json', ref='vars')])
        yaml = b'schema_version: 1\nsource:\n  file: site/en/source.md\npublish:\n  - manual: guides\n    path: docs/page\n  - manual: guides-byoc\n    path: docs/page\n'
        native = dict(commit=SOURCE, sourceFile=source, rawRef='raw-native', inventoryRef='inv-native',
                      manuals=[dict(target, ref='manual-' + target['manual']) for target in targets],
                      imagesRef='images', diagnosticsRef='diagnostics', dependencies=[], outputStatus='observed', imageStatus='observed')
        alias = dict(native, commit=MASTER, rawRef='raw-alias', inventoryRef='inv-alias', equivalentTo=SOURCE)
        history = dict(interval=[alias, native], commitProofRef='commits', inventoryProofRef='inventory')
        entries = [dict(path=source, ref='source', oid=CURRENT)]
        inv = dict(treeOid=DEV, kind='guides-batch-git-inventory-v1', commitRef='commit', absentPaths=[])
        records = dict(yaml=yaml, vars=b'{}', source=b'Markdown', diagnostics=dict(errors=[], rawErrors=[], reasons=[]),
                       images=[dict(role=r, images=[]) for r in ('current', 'oldNext', 'target')])
        records.update({'inv-native': dict(inv, commit=SOURCE), 'inv-alias': dict(inv, commit=MASTER),
                        'raw-native': dict(commit=SOURCE, entries=entries), 'raw-alias': dict(commit=MASTER, entries=entries)})

        def verify(change=None, endpoints=(), rules=()):
            values, conf, hist = deepcopy((records, config, history))
            if change:
                change(values, conf, hist)
            reader = Mock()
            reader.object.side_effect = lambda ref, fields: p.batch_exact(values[ref], fields)
            reader.blob.side_effect = lambda ref, **kwargs: values[ref]
            p._batch_verify_equivalent_intervals(reader, conf, targets, endpoints, hist, rules)

        verify()
        for change in [
            lambda v, c, h: h.pop('commitProofRef'), lambda v, c, h: h['interval'][1].update(equivalentTo=MASTER),
            lambda v, c, h: v['inv-alias'].update(treeOid=CURRENT),
            lambda v, c, h: v['raw-alias'].update(entries=[]),
            lambda v, c, h: h['interval'][0].update(manuals=[]),
            lambda v, c, h: c['files'].append(dict(path=prefix + 'replace.md', ref='replacement')),
            lambda v, c, h: v.update(yaml=yaml + b'transforms: []\n'),
            lambda v, c, h: v['diagnostics']['reasons'].append('held'),
            lambda v, c, h: v['images'][0]['images'].append({'id': 'unexpected'}),
        ]:
            with self.subTest(change=change), self.assertRaisesRegex(p.Hold, p._EQUIVALENCE_ERROR):
                verify(change)
        for point in (MASTER, SOURCE):
            with self.subTest(endpoint=point), self.assertRaisesRegex(p.Hold, p._EQUIVALENCE_ERROR):
                verify(endpoints=[point])
            with self.subTest(rule=point), self.assertRaisesRegex(p.Hold, p._EQUIVALENCE_ERROR):
                verify(rules={(page, point)})

    def test_historical_render_views_bind_exact_git_bytes_and_both_sides_of_each_edit(self):
        registry = p._batch_load_historical_rules()
        checkout = HERE.parents[2]
        fixture = checkout / 'packages/docs-tooling/src/shared-docs/fixtures/historical-render'
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        (root / 'blobs').mkdir()
        root_fd, blobs_fd = (os.open(folder, os.O_RDONLY | os.O_DIRECTORY) for folder in (root, root / 'blobs'))
        self.addCleanup(os.close, root_fd)
        self.addCleanup(os.close, blobs_fd)
        reader = p._BatchReader(root_fd, blobs_fd, dict(rootIdentity=p._BatchReader.identity(root_fd),
                                                        blobsIdentity=p._BatchReader.identity(blobs_fd)))

        def store(raw):
            digest = p.sha256(raw)
            path = 'blobs/' + digest
            (root / path).write_bytes(raw)
            return dict(path=path, sha256=digest, bytes=len(raw))

        variables = (checkout / 'config/guides/en/Variables.json').read_bytes()
        variable_ref = store(variables)
        for rule in json.loads((HERE / 'historical-render-rules.json').read_bytes())['rules']:
            page, source = rule['pageId'], rule['sourceFile']
            config = dict(pageId=page, sourceFile=source, files=[dict(path='config/guides/en/Variables.json', ref=variable_ref)])
            original = base64.b64decode((fixture / (page + '.md.base64')).read_bytes())
            raw_ref = store(original)
            raw = dict(entries=[dict(path=source, oid=rule['rawOid'], ref=raw_ref)])
            view = original
            for edit in reversed(rule['edits']):
                offset, before = edit['offset'], edit['before'].encode()
                self.assertEqual(view[offset:offset + len(before)], before)
                view = view[:offset] + edit['after'].encode() + view[offset + len(before):]
            view_ref = store(view)
            self.assertEqual(view_ref['sha256'], rule['renderSha256'])
            keys = ['product_name'] if page == 'manage-collections' else ['example_endpoint', 'example_token', 'product_name']
            deps = [dict(kind='variable', identity=key, state='resolved', sha256=p.sha256(json.dumps(
                json.loads(variables)[key], ensure_ascii=False).encode())) for key in keys]
            for commit in rule['commits']:
                witness = dict(pageId=page, sourceFile=source, commit=commit, rawOid=rule['rawOid'],
                               rawSha256=raw_ref['sha256'], viewRef=view_ref, rulesSha256=registry[0])
                observation = dict(commit=commit, sourceFile=source, historicalView=witness, dependencies=deps,
                                   outputStatus='observed', imageStatus='observed')

                metadata = {rule['rawOid']: dict(id=page + '.md', title=(
                    'Collection Explained' if page == 'manage-collections' else 'Basic Vector Search'))}

                def verify(obs=observation, cfg=config, tree=raw, pins=(CURRENT, DEV, SOURCE), discovery=metadata):
                    return p._batch_verify_historical_view(reader, registry, cfg, pins, obs, tree, discovery)

                verify()
            foreign = {**observation, 'commit': MASTER}
            no_view = {k: v for k, v in observation.items() if k != 'historicalView'}
            verify(obs={**no_view, 'commit': MASTER})
            verify(obs=no_view, pins=(commit, DEV, SOURCE))
            invalid = [
                dict(obs=foreign), dict(obs=no_view), dict(discovery=None),
                dict(discovery={rule['rawOid']: dict(id=page + '.md', title='another title')}),
                dict(cfg={**config, 'pageId': 'other'}), dict(cfg={**config, 'sourceFile': 'site/en/other.md'}),
                dict(tree=dict(entries=[])), dict(tree=dict(entries=[{**raw['entries'][0], 'ref': view_ref}])),
                dict(obs={**observation, 'outputStatus': 'error'}), dict(obs={**observation, 'dependencies': []}),
                dict(cfg={**config, 'files': []}), dict(obs={**observation, 'dependencies': [{**deps[0], 'sha256': '0'*64}, *deps[1:]]}),
                *(dict(pins=pins) for pins in ((commit, DEV, SOURCE), (CURRENT, commit, SOURCE), (CURRENT, DEV, commit))),
                *(dict(obs={**observation, 'historicalView': {**witness, **change}}) for change in (
                    dict(commit=MASTER), dict(rawOid=rule['markedOid']), dict(rawSha256=view_ref['sha256']),
                    dict(rulesSha256='0'*64), dict(viewRef=raw_ref), dict(extra=True))),
            ]
            for change in invalid:
                with self.subTest(page=page, change=change), self.assertRaises(p.Hold):
                    verify(**change)
            (root / view_ref['path']).write_bytes(b'x' * view_ref['bytes'])
            with self.assertRaisesRegex(p.Hold, 'BATCH_BLOB_BINDING_INVALID'):
                verify()

    def test_historical_rules_reject_unreviewed_edit_shapes_and_ambiguous_point_keys(self):
        table = json.loads((HERE / 'historical-render-rules.json').read_bytes())
        for alter in (
            lambda rule: rule.update(extra=True),
            lambda rule: rule['commits'].insert(0, rule['commits'][0]),
            lambda rule: rule['edits'][0].update(offset=True),
            lambda rule: rule['edits'][0].update(after='unrelated replacement'),
            lambda rule: rule['edits'][1].update(offset=rule['edits'][0]['offset']),
        ):
            changed = deepcopy(table)
            alter(changed['rules'][0])
            with self.subTest(alter=alter), self.assertRaises(p.Hold):
                p._batch_historical_rules(json.dumps(changed).encode())

    def test_batch_independent_selection_rechecks_every_collateral_edge(self):
        pages = ['earlier', 'later-a', 'later-b']
        roots = [dict(sourceFile='site/en/' + page + '.md') for page in pages]
        def edge(path, parent, commit, seed):
            return dict(oldPath=path, newPath=path, parent=parent, commit=commit, rangeIds=pages,
                        oldOid='old', newOid='new', associationResult='complete',
                        introductionOid=commit, seedKey=seed, evidence=['git'], evidenceRefs=['ref'])
        history = [edge(roots[0]['sourceFile'], 'one', 'two', 'early'),
                   edge(roots[1]['sourceFile'], 'three', 'four', 'later'),
                   edge(roots[2]['sourceFile'], 'three', 'four', 'later')]
        traces = {page: {commit: {root['sourceFile']: 'old' if commit in ('one', 'three') else 'new'}
                        for commit in ('one', 'two', 'three', 'four')} for page, root in zip(pages, roots)}
        def verify(ledger):
            return p._batch_isolated_obligations(ledger, roots, traces, {'earlier': {'two'}}, {'later-a', 'later-b'}, {'later'})
        evidence = verify(history)
        self.assertEqual(len(evidence), 9)
        self.assertEqual(evidence[('earlier', '0:one:two:site/en/earlier.md')][0], 'held')
        self.assertEqual(evidence[('later-b', '2:three:four:site/en/later-b.md')][0], 'consumed')
        for suspect in [dict(history[0], seedKey='later'), dict(history[0], associationResult='unknown'),
                        edge('assets/image.png', 'one', 'two', 'early')]:
            with self.subTest(suspect=suspect), self.assertRaisesRegex(p.Hold, 'BATCH_COLLATERAL_EDGE_UNPROVEN'):
                verify([*history, suspect])
        # Non-consumable repo metadata, upstream root scripts/agent configs, and upstream Variables.json
        # (ignored by shared-docs) on a stopped commit must not spuriously block an independent batch.
        for benign in ('scripts/config.json', 'site/en/menuStructure/en.json', 'site/en/Variables.json',
                       'site/zh-CN/doc.md', '.github/workflows/ci.yml', 'check-link.js', '.agents/config.json'):
            with self.subTest(benign=benign):
                self.assertEqual(len(verify([*history, edge(benign, 'one', 'two', 'early')])), 9)

    def test_batch_adoption_boundary_checks_decoded_cross_component_anchor(self):
        refs = dict(producer=dict(observations=[{}, {}, dict(outputStatus='observed', manuals=[dict(manual='guides', ref='link')])],
                                  promotionAnchors=[]),
                    target=dict(observations=[{}, {}, dict(outputStatus='observed', manuals=[])], promotionAnchors=[
                        dict(kind='renamed', status='confirmed', manual='guides', after=dict(anchor='new-heading'))]),
                    link=dict(references=[]))
        headers = {key: dict(projectionRef=key) for key in ('producer', 'target')}
        reader = Mock()
        reader.blob.side_effect = lambda ref, parse: refs[ref]
        refs['link']['references'] = [dict(url='./target#unchanged')]
        p._batch_verify_adoption_boundary(reader, headers, {'target'})
        refs['link']['references'] = [dict(url='./target#new%2Dheading')]
        with self.assertRaisesRegex(p.Hold, 'BATCH_COLLATERAL_ADOPTION_UNPROVEN'):
            p._batch_verify_adoption_boundary(reader, headers, {'target'})
        refs['link']['references'] = [dict(url='./target#%ZZ')]
        with self.assertRaisesRegex(p.Hold, 'BATCH_COLLATERAL_ROUTE_UNPROVEN'):
            p._batch_verify_adoption_boundary(reader, headers, {'target'})

    def test_batch_adoption_boundary_guards_unrendered_collateral_pages(self):
        refs = dict(
            broken=dict(observations=[{}, {}, dict(outputStatus='error', manuals=[])], promotionAnchors=[]),
            clean=dict(observations=[{}, {}, dict(outputStatus='observed', manuals=[dict(manual='guides', ref='clean_link')])],
                       promotionAnchors=[dict(kind='unchanged', status='confirmed', manual='guides')]),
            clean_link=dict(references=[]),
        )
        headers = {key: dict(projectionRef=key) for key in ('broken', 'clean')}
        reader = Mock()
        reader.blob.side_effect = lambda ref, parse: refs[ref]
        # Clean member with 100% confirmed unchanged headings and no #anchor links to broken passes.
        p._batch_verify_adoption_boundary(reader, headers, {'clean'})
        # Member linking with #anchor to the unrendered collateral page must fail closed.
        refs['clean_link']['references'] = [dict(url='./broken#some-heading')]
        with self.assertRaisesRegex(p.Hold, 'BATCH_COLLATERAL_ADOPTION_UNPROVEN'):
            p._batch_verify_adoption_boundary(reader, headers, {'clean'})
        refs['clean_link']['references'] = []
        # Member with any renamed/non-unchanged heading must fail closed when a collateral target is unrendered.
        refs['clean']['promotionAnchors'] = [dict(kind='renamed', status='confirmed', manual='guides', after=dict(anchor='new'))]
        with self.assertRaisesRegex(p.Hold, 'BATCH_COLLATERAL_ADOPTION_UNPROVEN'):
            p._batch_verify_adoption_boundary(reader, headers, {'clean'})

    def test_observed_batch_material_rejects_replay_detail_field(self):
        reader = Mock()
        reader.blob.return_value = dict.fromkeys(
            ('kind base pageId configRef lockRef targets current oldNext rawMaterialRefs inventoryRefs historyRef '
             'renderedManualRefs imagesRef projectionRef diagnosticsRef detailRef').split())
        retained = dict.fromkeys('pageId requestSha256 requestBytes responseSha256 responseBytes materialRef materialDigest'.split())
        with self.assertRaisesRegex(p.Hold, 'BATCH_SCHEMA_INVALID'):
            p._batch_material(reader, retained, {'origin': {'kind': 'observed'}})

    def test_batch_canonical_matches_utf8_and_control_vectors(self):
        value = {"\ue000": 2, "\U00010000": 1, "text": "\0\n\t\r\b\f\x1f\\\"😀"}
        expected = '{"text":"\\u0000\\u000a\\u0009\\u000d\\u0008\\u000c\\u001f\\\\\\"😀","\ue000":2,"\U00010000":1}'.encode()
        self.assertEqual(p.batch_canonical(value), expected)
        self.assertEqual(p.batch_parse(expected), value)
        self.assertEqual(p.batch_parse(b'{"order":1.5}\n', canonical=False), {"order": 1.5})
        for raw in (b'{"x":1,"x":2}', b'{"x":-0}', b'{"x":1.0}', b'{"x":1e0}', b'{"x":9007199254740992}',
                    b'{"x":"\\ud800"}', b'{"x":"\\n"}', b' {"x":1}', b'{"x":NaN}'):
            with self.subTest(raw=raw), self.assertRaises(p.Hold):
                p.batch_parse(raw)
        with self.assertRaisesRegex(p.Hold, 'BATCH_UNICODE_INVALID'):
            p.batch_parse(b'{"x":"\\ud800"}', canonical=False)
        for bad in ({"a": "\ud800"}, {"\ud800": 1}):
            with self.subTest(bad=bad), self.assertRaisesRegex(p.Hold, 'BATCH_UNICODE_INVALID'):
                p.batch_canonical(bad)
        tricky = {"k": "\\n \\\\n \\\\\\n \\b \\r \\t \\f \\\" \x01\x08\x0b\x0c\x1f"}
        self.assertEqual(p.batch_parse(p.batch_canonical(tricky)), tricky)

    def test_batch_profile_method_has_no_legacy_or_v1_fallback(self):
        method = {"kind": "fetch-producer-profile-v2", "trustedTools": MASTER,
                  "producer": SOURCE, "profileSha256": "3" * 64}
        args = dict(expected_kind="fetch-producer-profile-v2", master=MASTER, producer=SOURCE,
                    observed_tool=MASTER, expected_digest="3" * 64)
        self.assertEqual(p.validate_profile_method(method, **args), method)
        for changed in ({**method, "kind": "fetch-producer-profile-v1"}, {**method, "extra": True},
                        {**method, "trustedTools": DEV}, {**method, "producer": DEV},
                        {**method, "profileSha256": "4" * 64}, {}):
            with self.subTest(changed=changed), self.assertRaises(p.Hold):
                p.validate_profile_method(changed, **args)

    def test_batch_output_binding_matches_manual_identity_for_dual_and_cloud_only_targets(self):
        targets = [{"manual": "guides", "path": "tutorials/example"}, {"manual": "guides-byoc", "path": "tutorials/example"}]
        cloud = {"manual": "guides", "path": "content/en/guides/tutorials/example.mdx", "sha256": "1" * 64}
        byoc = {"manual": "guides-byoc", "path": "content/en/byoc/tutorials/example.mdx", "sha256": "2" * 64}
        # Q/receiptsRoot order is manual + ':' + path, while configured targets
        # use manual alone and original producer outputs have their own order.
        outputs = [byoc, cloud]
        self.assertEqual([p._batch_output_target(o, targets) for o in outputs], [targets[1], targets[0]])
        self.assertEqual(p._batch_receipt_outputs([cloud, byoc]), outputs)
        self.assertEqual(p._batch_output_target(cloud, targets[:1]), targets[0])
        self.assertEqual(p._batch_receipt_outputs([cloud]), [cloud])
        with self.assertRaises(p.Hold):
            p._batch_output_target(byoc, targets[:1])
        with self.assertRaises(p.Hold):
            p._batch_output_target(cloud, targets + targets[:1])

    def test_batch_reader_holds_parent_descriptors_and_rejects_aliases_and_extent(self):
        with tempfile.TemporaryDirectory() as root:
            blobs = Path(root) / 'blobs'
            blobs.mkdir()
            raw = b'original pretty raw receipt\n'
            digest = p.sha256(raw)
            ref = dict(path='blobs/' + digest, sha256=digest, bytes=len(raw))
            (blobs / digest).write_bytes(raw)
            root_fd = os.open(root, os.O_RDONLY | os.O_DIRECTORY)
            blobs_fd = os.open(blobs, os.O_RDONLY | os.O_DIRECTORY)
            try:
                control = dict(rootIdentity=p._BatchReader.identity(root_fd), blobsIdentity=p._BatchReader.identity(blobs_fd))
                reader = p._BatchReader(root_fd, blobs_fd, control)
                expected = (len(raw), p.hashlib.sha1(f'blob {len(raw)}\0'.encode() + raw).hexdigest())
                self.assertEqual(reader.blob(ref), expected)
                self.assertEqual(reader.blob(ref), expected)
                self.assertEqual(reader.total, len(raw))
                with self.assertRaises(p.Hold):
                    reader.blob({**ref, 'bytes': len(raw) + 1})
                with self.assertRaises(p.Hold):
                    reader.blob({**ref, 'path': '../' + digest})
                (blobs / ('f' * 64)).symlink_to(blobs / digest)
                with self.assertRaises((OSError, p.Hold)):
                    reader.blob(dict(path='blobs/' + 'f' * 64, sha256='f' * 64, bytes=len(raw)))
                reader.finish()
            finally:
                os.close(blobs_fd)
                os.close(root_fd)

    def test_batch_archive_admits_exact_complete_members_without_truncation(self):
        members = [('index.json', b'{}'), ('qualification.json', b'{}')]
        for i in range(31):
            members += [(f'pages/page-{i}/report.json', b'{}'), (f'pages/page-{i}/pins.json', b'{}')]
        self.assertEqual(p.batch_archive_admission(members), 128)
        for bad in (members + [('extra.json', b'{}')], members + [members[0]],
                    [('index.json', b'x' * (16 * 1024**2 + 1))],
                    [(str(i), b'x' * (16 * 1024**2)) for i in range(5)]):
            with self.subTest(count=len(bad)), self.assertRaises(p.Hold):
                p.batch_archive_admission(bad)

    def test_batch_archive_identity_rejects_content_and_name_replacement(self):
        with tempfile.TemporaryDirectory() as root:
            archive = Path(root) / 'collection.zip'
            archive.write_bytes(b'original')
            root_fd = os.open(root, os.O_RDONLY | os.O_DIRECTORY)
            archive_fd = os.open(archive, os.O_RDONLY | os.O_NOFOLLOW)
            try:
                pin = p.batch_archive_identity(root_fd, archive_fd)
                self.assertEqual(p.batch_archive_identity(root_fd, archive_fd), pin)
                archive.write_bytes(b'replaced')
                self.assertNotEqual(p.batch_archive_identity(root_fd, archive_fd), pin)
                archive.rename(Path(root) / 'retained-original')
                archive.write_bytes(b'replaced')
                with self.assertRaises(p.Hold):
                    p.batch_archive_identity(root_fd, archive_fd)
            finally:
                os.close(archive_fd)
                os.close(root_fd)

    def test_batch_actual_compressed_zip_overhead_cannot_cross_sixteen_mib(self):
        members = [(f'pages/page-{i}/report.json', os.urandom(1024**2)) for i in range(16)]
        self.assertEqual(p.batch_archive_admission(members), 16 * 1024**2)
        with self.assertRaisesRegex(p.Hold, 'BATCH_ARCHIVE_COMPRESSED_LIMIT'):
            p.batch_zip_bytes(members)
        raw = p.batch_zip_bytes([('index.json', b'{}'), ('qualification.json', b'{}')])
        with p.zipfile.ZipFile(io.BytesIO(raw)) as archive:
            self.assertEqual(archive.namelist(), ['index.json', 'qualification.json'])

    def test_batch_commit_ack_is_exact_and_publication_never_replaces_pointer(self):
        with tempfile.TemporaryDirectory() as parent:
            root = Path(parent) / 'operation'
            root.mkdir()
            (root / 'blobs').mkdir()
            parent_fd = os.open(parent, os.O_RDONLY | os.O_DIRECTORY)
            root_fd = os.open(root, os.O_RDONLY | os.O_DIRECTORY)
            blobs_fd = os.open(root / 'blobs', os.O_RDONLY | os.O_DIRECTORY)
            try:
                control = {'rootIdentity': p._BatchReader.identity(root_fd),
                           'blobsIdentity': p._BatchReader.identity(blobs_fd)}
                pointer = b'{"indexDigest":"verified"}'
                digest = p.batch_digest('control', control)
                good = {'kind': 'guides-batch-commit-v1', 'controlDigest': digest, 'freshnessRemainingMs': 1000}
                for bad in ({**good, 'controlDigest': '0' * 64}, {**good, 'pointer': {}}, {},
                            *({**good, 'freshnessRemainingMs': budget} for budget in (0, -1, True, 36 * 3600000 + 5 * 60000 + 1))):
                    with self.assertRaises(p.Hold):
                        p.commit_batch_pointer(parent_fd, root_fd, blobs_fd, 'operation', control, pointer, bad)
                    self.assertFalse((root / 'index.json').exists())
                p.commit_batch_pointer(parent_fd, root_fd, blobs_fd, 'operation', control, pointer, good)
                self.assertEqual((root / 'index.json').read_bytes(), pointer)
                self.assertEqual((root / 'index.json').stat().st_nlink, 1)
                with self.assertRaises(FileExistsError):
                    p.commit_batch_pointer(parent_fd, root_fd, blobs_fd, 'operation', control, pointer, good)
                root.rename(Path(parent) / 'moved')
                root.mkdir()
                with self.assertRaises(p.Hold):
                    p.commit_batch_pointer(parent_fd, root_fd, blobs_fd, 'operation', control, pointer, good)
                self.assertFalse((root / 'index.json').exists())
            finally:
                for fd in (blobs_fd, root_fd, parent_fd):
                    os.close(fd)

    def test_batch_pre_receive_rollback_cannot_extend_rooted_publication(self):
        with tempfile.TemporaryDirectory() as parent:
            root = Path(parent) / 'operation'
            root.mkdir()
            (root / 'blobs').mkdir()
            fds = [os.open(path, os.O_RDONLY | os.O_DIRECTORY) for path in (parent, root, root / 'blobs')]
            # 60 seconds elapsed since ticket creation; wall moved back 59s.
            ticket_wall, replay_clock = 1800000000000, 1000000000000
            wall, monotonic = [(ticket_wall + 1000) / 1000], [160.0]
            scan = replay_clock + 60001 - 36 * 3600000
            try:
                parent_fd, root_fd, blobs_fd = fds
                control = {'rootIdentity': p._BatchReader.identity(root_fd), 'blobsIdentity': p._BatchReader.identity(blobs_fd)}
                ack = {'kind': 'guides-batch-commit-v1', 'controlDigest': p.batch_digest('control', control), 'freshnessRemainingMs': 1000}
                real_sync = p.os.fsync
                def delayed_directory(fd):
                    real_sync(fd)
                    if fd == root_fd:
                        wall[0] += .010
                        monotonic[0] += .010
                with patch.object(p.time, 'time', side_effect=lambda: wall[0]), patch.object(p.time, 'monotonic', side_effect=lambda: monotonic[0]):
                    ack['freshnessRemainingMs'] = 1  # True final monotonic clock is R+60s.
                    check = p.batch_commit_lifecycle_guard(ack, scan, {'kind': 'replay'}, 160.0)
                    check()
                    with patch.object(p.os, 'fsync', side_effect=delayed_directory), self.assertRaisesRegex(p.Hold, 'BATCH_FRESHNESS_EXPIRED'):
                        p.commit_batch_pointer(parent_fd, root_fd, blobs_fd, 'operation', control, b'{}', ack, check)
                self.assertFalse((root / 'index.json').exists())
            finally:
                for fd in fds:
                    os.close(fd)

    def test_batch_commit_lifecycle_charges_entire_roundtrip_and_observed_utc(self):
        wall, monotonic = [1800000000.0], [100.0]
        ack = {'kind': 'guides-batch-commit-v1', 'controlDigest': 'a' * 64, 'freshnessRemainingMs': 100}
        scan = int(wall[0] * 1000) - 36 * 3600000 + 10
        with patch.object(p.time, 'time', side_effect=lambda: wall[0]), patch.object(p.time, 'monotonic', side_effect=lambda: monotonic[0]):
            replay = p.batch_commit_lifecycle_guard(ack, scan, {'kind': 'replay'}, 100.0)
            observed = p.batch_commit_lifecycle_guard(ack, scan, {'kind': 'observed'}, 100.0)
            replay(); observed()
            wall[0] += .020
            with self.assertRaisesRegex(p.Hold, 'BATCH_FRESHNESS_EXPIRED'):
                observed()
            replay()  # The replay clock is independent of wall movement.
            wall[0] -= 59
            monotonic[0] += .101
            with self.assertRaisesRegex(p.Hold, 'BATCH_FRESHNESS_EXPIRED'):
                replay()
            future = p.batch_commit_lifecycle_guard({**ack, 'freshnessRemainingMs': 1000}, int(wall[0] * 1000) + 300001, {'kind': 'observed'}, monotonic[0])
            with self.assertRaisesRegex(p.Hold, 'BATCH_FRESHNESS_EXPIRED'):
                future()

    def test_batch_lifecycle_expiry_during_pointer_settlement_retracts_owned_link(self):
        with tempfile.TemporaryDirectory() as parent:
            root = Path(parent) / 'operation'
            root.mkdir()
            (root / 'blobs').mkdir()
            fds = [os.open(path, os.O_RDONLY | os.O_DIRECTORY) for path in (parent, root, root / 'blobs')]
            wall, monotonic = [1800000000.0], [100.0]
            try:
                parent_fd, root_fd, blobs_fd = fds
                control = {'rootIdentity': p._BatchReader.identity(root_fd), 'blobsIdentity': p._BatchReader.identity(blobs_fd)}
                ack = {'kind': 'guides-batch-commit-v1', 'controlDigest': p.batch_digest('control', control), 'freshnessRemainingMs': 1000}
                sample = {'wallMs': int(wall[0] * 1000), 'decisionMs': int(wall[0] * 1000)}
                scan = sample['decisionMs'] - 36 * 3600000 + 1
                real_sync = p.os.fsync
                def delayed_directory(fd):
                    real_sync(fd)
                    if fd == root_fd:
                        wall[0] += .010
                        monotonic[0] += .010
                with patch.object(p.time, 'time', side_effect=lambda: wall[0]), patch.object(p.time, 'monotonic', side_effect=lambda: monotonic[0]):
                    ack['freshnessRemainingMs'] = 1
                    check = p.batch_commit_lifecycle_guard(ack, scan, {'kind': 'replay'}, monotonic[0])
                    check()  # The coordinator decision is still inside 36h.
                    with patch.object(p.os, 'fsync', side_effect=delayed_directory), self.assertRaisesRegex(p.Hold, 'BATCH_FRESHNESS_EXPIRED'):
                        p.commit_batch_pointer(parent_fd, root_fd, blobs_fd, 'operation', control, b'{}', ack, check)
                self.assertFalse((root / 'index.json').exists())
            finally:
                for fd in fds:
                    os.close(fd)

    def test_batch_failed_directory_settlement_retracts_only_its_own_pointer(self):
        with tempfile.TemporaryDirectory() as parent:
            root = Path(parent) / 'operation'
            root.mkdir()
            (root / 'blobs').mkdir()
            fds = [os.open(path, os.O_RDONLY | os.O_DIRECTORY) for path in (parent, root, root / 'blobs')]
            try:
                parent_fd, root_fd, blobs_fd = fds
                control = {'rootIdentity': p._BatchReader.identity(root_fd), 'blobsIdentity': p._BatchReader.identity(blobs_fd)}
                ack = {'kind': 'guides-batch-commit-v1', 'controlDigest': p.batch_digest('control', control), 'freshnessRemainingMs': 1000}
                real_sync = p.os.fsync
                def fail_directory(fd):
                    if fd == root_fd:
                        raise OSError('controlled directory fsync failure')
                    return real_sync(fd)
                with patch.object(p.os, 'fsync', side_effect=fail_directory), self.assertRaises(OSError):
                    p.commit_batch_pointer(parent_fd, root_fd, blobs_fd, 'operation', control, b'{}', ack)
                self.assertFalse((root / 'index.json').exists())
            finally:
                for fd in fds:
                    os.close(fd)

    def test_writer_rejects_v2_and_mixed_methods_before_remote_reads(self):
        for method in ({"kind": "fetch-producer-profile-v2"},
                       {"kind": "fetch-producer-profile-v2", "trustedTools": MASTER,
                        "producer": MASTER, "profileSha256": "1" * 64}):
            f = Fetch()
            f.record["producerAuthentication"] = method
            with self.assertRaisesRegex(p.Hold, "BATCH_WRITER_INPUT_REJECTED"):
                p.verify_fetch(f.record, lambda path: self.fail("v2 must fail before GET"), NOW)
        f = Fetch()
        f.record.update(producerAuthentication={"kind": "fetch-producer-profile-v1"}, producerInventorySha256="2" * 64)
        with self.assertRaisesRegex(p.Hold, "BATCH_WRITER_INPUT_REJECTED"):
            p.verify_fetch(f.record, lambda path: self.fail("mixed method must fail before GET"), NOW)

    def test_fetch_binds_successful_attempt_job_and_both_retained_digests(self):
        Fetch().verify()
        for field in ("expired", "head_sha", "sourceZip", "publicationZip", "conclusion", "started_at", "run_attempt"):
            with self.subTest(field=field):
                f = Fetch()
                if field == "expired":
                    f.artifacts[201][field] = True
                elif field == "head_sha":
                    f.artifacts[202]["workflow_run"][field] = DEV
                elif field in ("sourceZip", "publicationZip"):
                    f.record[field]["sha256"] = "4" * 64
                elif field == "started_at":
                    f.job["steps"][0][field] = NOW.isoformat()
                else:
                    f.run[field] = 3 if field == "run_attempt" else "failure"
                with self.assertRaises(p.Hold):
                    f.verify()

    def test_fetch_binds_only_the_successful_final_scan(self):
        git = "Synthesize Git TOC Guides fetch inputs"
        legacy = "Fetch shared guides sources"
        pre = {"name": git + " (pre-upstream)", "conclusion": "success",
               "started_at": (START - timedelta(minutes=1)).isoformat()}
        for active, skipped in ((git, legacy), (legacy, git)):
            with self.subTest(active=active):
                f = Fetch()
                final = dict(f.job["steps"][0], name=active)
                f.job["steps"] = [pre, dict(final, name=skipped, conclusion="skipped"), final]
                f.record["scanStart"] = START.strftime("%Y-%m-%dT%H:%M:%S.000Z")
                f.verify()
                f.record["scanStart"] = pre["started_at"]
                with self.assertRaisesRegex(p.Hold, "SCAN_TIME_DRIFT"):
                    f.verify()

    def test_fetch_rejects_ambiguous_or_unproven_final_scans(self):
        legacy = Fetch().job["steps"][0]
        git = dict(legacy, name="Synthesize Git TOC Guides fetch inputs")
        skipped = dict(legacy, conclusion="skipped")
        for steps in (
                [], [dict(git, name=git["name"] + " (pre-upstream)"), skipped],
                [dict(git, name=git["name"] + " extra")], [dict(git, conclusion="failure")],
                [dict(git, conclusion="skipped"), skipped], [git, legacy], [git, git], [legacy, legacy],
                [git, skipped, skipped], [legacy, skipped], [git, dict(legacy, conclusion="failure")],
                [dict(git, started_at=None)]):
            with self.subTest(steps=steps), self.assertRaisesRegex(p.Hold, "SCAN_TIME_DRIFT"):
                f = Fetch()
                f.job["steps"] = steps
                f.verify()

    def test_new_observation_and_old_run_rerun_each_supersede(self):
        for idx, status, updated, should_hold in (
                (1, "completed", START, True), (0, "in_progress", START - timedelta(hours=4), True),
                (1, "completed", START - timedelta(seconds=1), False)):
            f = Fetch()
            f.history[idx].append({**f.run, "id": 2, "status": status, "updated_at": updated.isoformat(),
                                   "workflow_id": 355332213 if idx else f.run["workflow_id"]})
            with self.subTest(idx=idx, status=status):
                if should_hold:
                    with self.assertRaisesRegex(p.Hold, "SUPERSEDED"):
                        f.verify()
                else:
                    f.verify()

    def test_retired_requested_history(self):
        start = datetime(2026, 12, 23, 12, tzinfo=timezone.utc)
        run = dict(Fetch().run, updated_at=start.isoformat())
        old = dict(run, id=2, workflow_id=355332213, path=".github/workflows/fetch-guides-requested.yml",
                   event="workflow_dispatch", head_branch="other", created_at="2026-10-14T00:00:00Z",
                   updated_at="2026-12-23T11:59:59Z", repository={"id": p.REPO_ID, "full_name": p.REPO})
        other = dict(old, workflow_id=42, path=".github/workflows/other.yml", status="in_progress")
        seen = []

        def page(dates, number=1):
            return (f"/actions/runs?event=workflow_dispatch&created={dates}"
                    f"&per_page=100&page={number}&exclude_pull_requests=true")

        def listing(rows, total=None):
            return {"workflow_runs": rows, "total_count": len(rows) if total is None else total}

        def check(pages, observed=run, earlier=()):
            def get(path):
                if "fetch-docs.yml/runs?" in path:
                    return listing([observed, *earlier])
                if "sync-master-tooling-to-dev.yml/runs?" in path:
                    return listing([])
                if path.startswith("/actions/runs/3/attempts/1/jobs?"):
                    return {"total_count": 2, "jobs": [
                        dict(id=30 + i, name=name, run_id=3, run_attempt=1, head_sha=run["head_sha"],
                             status="completed", conclusion="skipped")
                        for i, name in enumerate(("produce_guides_sources", "produce_guides"))]}
                self.assertTrue(path.startswith("/actions/runs?event=workflow_dispatch&"), path)
                seen.append(path)
                data = pages.get(path, listing([]))
                if isinstance(data, Exception):
                    raise data
                return data
            p.check_histories(get, observed, start)

        first, second = (page("2026-10-14..2026-10-20", i) for i in (1, 2))
        last = page("%3E%3D2026-12-16")
        full = [dict(other, id=i + 1000) for i in range(100)]
        paged = {first: listing(full, 101), second: listing([old], 101)}
        check(paged)
        self.assertEqual(seen, [first, second, *map(page, (
            "2026-10-21..2026-10-27", "2026-10-28..2026-11-03", "2026-11-04..2026-11-10",
            "2026-11-11..2026-11-17", "2026-11-18..2026-11-24", "2026-11-25..2026-12-01",
            "2026-12-02..2026-12-08", "2026-12-09..2026-12-15")), last])
        for patch in (dict(updated_at="2026-12-23T12:00:00Z"), dict(status="queued"), dict(event="push"),
                      dict(repository={"id": 9}), dict(workflow_id=99), dict(path=other["path"]), dict(path=""),
                      dict(id=run["id"]), dict(created_at="2026-10-21T00:00:00Z"),
                      dict(updated_at="2026-11-31T12:00:00Z"), dict(run_attempt=0)):
            with self.subTest(patch=patch), self.assertRaises(p.Hold):
                check({first: listing([dict(old, **patch)])})
        recent = dict(old, created_at="2026-12-24T00:00:00Z", updated_at="2026-12-24T00:00:01Z")
        for bad in ({last: listing([recent])}, {first: listing([old], 2)}, {first: listing(full, 1000)},
                    {**paged, second: listing([old], 102)}, {**paged, second: listing([full[0]], 101)},
                    {**paged, second: listing([dict(old, status="in_progress")], 101)},
                    {**paged, last: listing([dict(recent, workflow_id=42, path=other["path"])])}):
            with self.assertRaises(p.Hold):
                check(bad)
        with self.assertRaisesRegex(RuntimeError, "HTTP 404"):
            check({last: RuntimeError("HTTP 404")})
        manual = dict(run, event="workflow_dispatch", repository=old["repository"], run_attempt=1,
                      created_at="2026-12-23T11:58:00Z", updated_at="2026-12-23T12:30:00Z")
        check({last: listing([manual])}, manual)
        for rows in ([], [dict(manual, run_attempt=2)], [dict(manual, head_branch="other")]):
            with self.assertRaises(p.Hold):
                check({last: listing(rows)}, manual)
        prior = dict(manual, id=3, updated_at=old["updated_at"])
        check({last: listing([prior])}, earlier=[prior])
        non_guides = dict(manual, id=3)
        check({last: listing([non_guides])}, earlier=[non_guides])
        with self.assertRaises(p.Hold):
            check({last: listing([dict(manual, id=4, status="in_progress", conclusion=None)])})
        with self.assertRaises(p.Hold):
            check({}, earlier=[prior])
        for drift in (dict(run_attempt=2), dict(status="queued"), dict(updated_at=manual["updated_at"]),
                      dict(head_sha="b" * 40), dict(workflow_id=42), dict(path=other["path"]),
                      dict(id=7), dict(conclusion="failure"), dict(actor={"id": 7})):
            with self.subTest(drift=drift), self.assertRaises(p.Hold):
                check({last: listing([dict(prior, **drift)])}, earlier=[prior])

    def test_stale_scan_and_truncated_histories(self):
        f = Fetch()
        with self.assertRaisesRegex(p.Hold, "EXPIRED"):
            p.verify_fetch(f.record, f.get, NOW + timedelta(days=2))
        with self.assertRaisesRegex(p.Hold, "INCOMPLETE"):
            p.check_histories(lambda _: {"total_count": 2, "workflow_runs": [f.run]}, f.run, START)

    def test_selection_is_single_page_track_head(self):
        d = dict(status="candidate", page=p.PAGE, sourceTrack=p.TRACK, master=MASTER, dev=DEV, sourceHead=SOURCE,
                 sourceTarget=SOURCE, current=CURRENT, next=CURRENT)
        self.assertEqual(p.discovery_pins(d)["source"], SOURCE)
        for overrides in ({"sourceTarget": CURRENT}, {"page": "other"}, {"master": "-c"}, {"next": SOURCE},
                          {"status": "unchanged"}, {"sourceTrack": "other"}):
            with self.assertRaises(p.Hold):
                p.discovery_pins({**d, **overrides})

    def test_b2_no_change_and_holds_never_become_candidates(self):
        unit = {"subjects": [p.SUBJECT], "nextEdits": [], "disposition": "noop", "holdReasons": []}
        for disp in ("noop", "report-only"):
            self.assertEqual(p.unit_status({**unit, "disposition": disp}), "unchanged")
        for change in ({"disposition": "draft-failure"}, {"subjects": []}, {"subjects": [p.SUBJECT, p.SUBJECT]},
                       {"disposition": "candidate"}, {"holdReasons": ["AMBIGUOUS"]}):
            with self.assertRaises(p.Hold):
                p.unit_status({**unit, **change})

    def test_report_pack_retains_b2_bytes_and_both_authority_references(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "blobs").mkdir()

            def retain(value):
                raw = json.dumps(value).encode()
                digest = p.sha256(raw)
                path = "blobs/" + digest
                (root / path).write_bytes(raw)
                return {"bytes": len(raw), "sha256": digest, "path": path}

            pins = retain({"offlineReplay": False, "lifecycle": {"observedPage": p.PAGE}})
            impact = retain({"offlineReplay": False, "pages": [{"pageId": p.PAGE, "selected": True}]})
            report = {"subject": p.SUBJECT, "authority": {"subject": p.SUBJECT, "provider": "guides-retained-source",
                      "evidence": [pins, impact]}, "detail": {"kind": "guides-impact-v1", "file":
                      {**impact, "path": "launcher-local/guides-impact-v1/report.json"}}}
            ref = retain(report)
            unit = {"reports": [ref]}
            self.assertEqual(p.report_material(root, unit), tuple((root / r["path"]).read_bytes() for r in (ref, impact, pins)))
            with self.assertRaisesRegex(p.Hold, "B2_BLOB_SIZE_INVALID"):
                p.report_material(root, {"reports": [{**ref, "bytes": 1024**2 + 1}]})
            with self.assertRaisesRegex(p.Hold, "UNEXPECTED_AUTHORITY_EVIDENCE"):
                swapped = {**report, "authority": {**report["authority"], "evidence": [pins, pins]}}
                p.report_material(root, {"reports": [retain(swapped)]})
            (root / pins["path"]).write_bytes(b"x" * pins["bytes"])
            with self.assertRaisesRegex(p.Hold, "B2_BLOB_MISMATCH"):
                p.report_material(root, unit)

    def held_fixture(self, root, codes=None):
        directory = root / "plan"
        (directory / "blobs").mkdir(parents=True)
        (directory / "units").mkdir()

        def retain(value):
            raw = json.dumps(value).encode()
            digest = p.sha256(raw)
            ref = {"path": "blobs/" + digest, "sha256": digest, "bytes": len(raw)}
            (directory / ref["path"]).write_bytes(raw)
            return ref

        codes = codes or ["EVIDENCE_INFRASTRUCTURE_FAILURE"]
        pins = retain({"offlineReplay": False, "master": MASTER, "dev": DEV,
                       "lifecycle": {"observedPage": p.PAGE, "reasons": codes}})
        impact = retain({"offlineReplay": False, "pages": [{"pageId": p.PAGE, "selected": True,
                         "reasons": codes, "lifecycle": {"state": "unknown", "reasons": codes}}], "infrastructureErrors": []})
        report = {"subject": p.SUBJECT, "pins": {"configSnapshot": MASTER, "dev": DEV},
                  "authority": {"subject": p.SUBJECT, "provider": "guides-retained-source", "reasons": codes,
                                "evidence": [pins, impact]}, "detail": {"kind": "guides-impact-v1", "file":
                                {**impact, "path": "launcher-11111111-1111-4111-8111-111111111111/guides-impact-v1/report.json"}}}
        ref = retain(report)
        canonical = lambda value: json.dumps(value, sort_keys=True, separators=(",", ":")).encode()
        key = "guides:" + p.sha256(canonical([p.SUBJECT]))
        unit = {"kind": "shared-update-unit", "schemaVersion": 1, "unitKey": key, "subjects": [p.SUBJECT],
                "reports": [ref], "holdReasons": ["AUTHORITY_UNKNOWN"], "nextEdits": [], "disposition": "hold"}
        unit_path = directory / "units" / (p.sha256(canonical(key)) + ".json")
        p.write(unit_path, unit)
        result = {"status": "held", "reasons": ["AUTHORITY_UNKNOWN", "LIFECYCLE_ACQUIRE_METADATA_HTTP_502"], "operations": []}
        p.write(directory / "result.json", result)
        return directory, unit_path, unit, report, pins, impact, retain, result

    def run_held_main(self, root, credentials=None):
        # Exercise the actual run_b2 -> Hold -> main retention path, with only the child process mocked.
        def prepare(directory, tool, record):
            p.run_b2(directory, tool, "node", "plan")
        env = {"GH_TOKEN": "UPPERCASE_TEST_CREDENTIAL", "GITHUB_TOKEN": "ANOTHER_TEST_CREDENTIAL",
               "GITHUB_RUN_ID": "123", "GITHUB_RUN_ATTEMPT": "1", "GITHUB_WORKSPACE": str(root)}
        env.update(credentials or {})
        with patch.dict(os.environ, env), patch.object(p, "prepare", prepare), patch.object(p, "output"), \
                patch.object(p.tempfile, "mkdtemp", return_value=str(root)), \
                patch.object(p.subprocess, "run", return_value=subprocess.CompletedProcess([], 0, b"", b"")), \
                redirect_stdout(io.StringIO()):
            self.assertEqual(p.main(), 0)
        return p.read(root / "evidence" / "preparation.json")

    def test_held_b2_authenticates_and_retains_inner_codes_through_main(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            self.held_fixture(root)
            record = self.run_held_main(root)
            self.assertEqual(record["status"], "held")
            self.assertIsNone(record["candidate"])
            self.assertIn("EVIDENCE_INFRASTRUCTURE_FAILURE", record["reasons"])
            self.assertIn("LIFECYCLE_ACQUIRE_METADATA_HTTP_502", record["reasons"])
            self.assertIn("AUTHORITY_UNKNOWN", record["reasons"])
            self.assertIn("B2_PLAN_HELD / AUTHORITY_UNKNOWN / LIFECYCLE_ACQUIRE_METADATA_HTTP_502", record["reasons"])
            self.assertEqual(len(record["reasons"]), len(set(record["reasons"])))
            self.assertNotIn("B2_DIAGNOSTICS_UNAVAILABLE", record["reasons"])

    def test_held_diagnostics_reject_bad_bindings_without_replacing_original_hold(self):
        cases = ("digest", "report_path", "pins_path", "detail_path", "report_subject", "authority_subject",
                 "pilot", "pins_pilot", "multi_pilot", "missing", "multi_unit", "unit_subject", "unit_name",
                 "unit_symlink", "units_symlink", "blobs_symlink", "pins_symlink", "unit_oversized", "pins_oversized")
        for case in cases:
            with self.subTest(case=case), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp).resolve()
                directory, path, unit, report, pins, impact, retain, result = self.held_fixture(root)
                if case == "digest":
                    (directory / pins["path"]).write_bytes(b"x" * pins["bytes"])
                elif case == "report_path":
                    unit["reports"][0]["path"] = "blobs/../" + unit["reports"][0]["path"]
                    p.write(path, unit)
                elif case in ("pins_path", "detail_path", "report_subject", "authority_subject"):
                    if case == "pins_path":
                        report["authority"]["evidence"][0]["path"] = "blobs/../" + pins["path"]
                    elif case == "detail_path":
                        report["detail"]["file"]["path"] = "../report.json"
                    elif case == "report_subject":
                        report["subject"] = {**p.SUBJECT, "pageId": "other"}
                    else:
                        report["authority"]["subject"] = {**p.SUBJECT, "pageId": "other"}
                    unit["reports"] = [retain(report)]
                    p.write(path, unit)
                elif case in ("pilot", "pins_pilot", "multi_pilot"):
                    value = p.read(directory / (pins if case == "pins_pilot" else impact)["path"])
                    if case == "pins_pilot":
                        value["lifecycle"]["observedPage"] = "other"
                        report["authority"]["evidence"][0] = retain(value)
                    else:
                        if case == "pilot":
                            value["pages"][0]["pageId"] = "other"
                        else:
                            value["pages"].append(value["pages"][0])
                        ref = retain(value)
                        report["authority"]["evidence"][1] = ref
                        report["detail"]["file"] = {**ref, "path": report["detail"]["file"]["path"]}
                    unit["reports"] = [retain(report)]
                    p.write(path, unit)
                elif case == "missing":
                    path.unlink()
                elif case == "multi_unit":
                    p.write(path.with_name("0" * 64 + ".json"), unit)
                elif case == "unit_subject":
                    unit["subjects"] = [{**p.SUBJECT, "pageId": "other"}]
                    p.write(path, unit)
                elif case == "unit_name":
                    path.rename(path.with_name("other.json"))
                elif case in ("unit_symlink", "units_symlink", "blobs_symlink", "pins_symlink"):
                    target = {"unit_symlink": path, "units_symlink": path.parent,
                              "blobs_symlink": directory / "blobs", "pins_symlink": directory / pins["path"]}[case]
                    outside = root / "outside"
                    target.rename(outside)
                    target.symlink_to(outside, target_is_directory=case in ("units_symlink", "blobs_symlink"))
                elif case == "unit_oversized":
                    path.write_bytes(b" " * (1024**2 + 1))
                elif case == "pins_oversized":
                    raw = b" " * (1024**2 + 1)
                    ref = {"path": "blobs/" + p.sha256(raw), "sha256": p.sha256(raw), "bytes": len(raw)}
                    (directory / ref["path"]).write_bytes(raw)
                    report["authority"]["evidence"][0] = ref
                    unit["reports"] = [retain(report)]
                    p.write(path, unit)
                record = self.run_held_main(root)
                self.assertIn("B2_DIAGNOSTICS_UNAVAILABLE", record["reasons"])
                self.assertIn("B2_PLAN_HELD / AUTHORITY_UNKNOWN / LIFECYCLE_ACQUIRE_METADATA_HTTP_502", record["reasons"])
                self.assertNotIn("EVIDENCE_INFRASTRUCTURE_FAILURE", record["reasons"])

    def test_held_diagnostics_filter_messages_unknown_codes_and_current_credentials(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            codes = ["EVIDENCE_INFRASTRUCTURE_FAILURE", "EVIDENCE_INFRASTRUCTURE_FAILURE", "UPPERCASE_TEST_CREDENTIAL",
                     "ANOTHER_TEST_CREDENTIAL", "https://storage.example/?sig=SECRET", "RAW_EXCEPTION_MESSAGE",
                     "LIFECYCLE_ACQUIRE_METADATA_HTTP_999"]
            directory, path, unit, report, pins, impact, retain, result = self.held_fixture(root, codes)
            result["reasons"] += codes[2:5]
            p.write(directory / "result.json", result)
            record = self.run_held_main(root)
            serialized = json.dumps(record)
            for bad in codes[2:]:
                self.assertNotIn(bad, serialized)
            self.assertEqual(record["reasons"].count("EVIDENCE_INFRASTRUCTURE_FAILURE"), 1)

    def test_authenticated_inner_arrays_cannot_claim_parent_acquisition_codes(self):
        for route in ("unit", "authority", "pins", "pilot", "lifecycle"):
            with self.subTest(route=route), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp).resolve()
                directory, path, unit, report, pins, impact, retain, result = self.held_fixture(root)
                forged = "LIFECYCLE_ACQUIRE_PUBLICATION_ZIP_HTTP_418"
                result["reasons"] = ["AUTHORITY_UNKNOWN"]
                p.write(directory / "result.json", result)
                if route == "unit":
                    unit["holdReasons"].append(forged)
                elif route == "authority":
                    report["authority"]["reasons"].append(forged)
                elif route == "pins":
                    value = p.read(directory / pins["path"])
                    value["lifecycle"]["reasons"].append(forged)
                    report["authority"]["evidence"][0] = retain(value)
                else:
                    value = p.read(directory / impact["path"])
                    target = value["pages"][0] if route == "pilot" else value["pages"][0]["lifecycle"]
                    target["reasons"].append(forged)
                    ref = retain(value)
                    report["authority"]["evidence"][1] = ref
                    report["detail"]["file"] = {**ref, "path": report["detail"]["file"]["path"]}
                unit["reports"] = [retain(report)]
                p.write(path, unit)
                record = self.run_held_main(root)
                self.assertNotIn(forged, json.dumps(record))
                self.assertIn("EVIDENCE_INFRASTRUCTURE_FAILURE", record["reasons"])
                self.assertIn("B2_PLAN_HELD / AUTHORITY_UNKNOWN", record["reasons"])

    def test_held_only_diagnostics_reject_non_oid_pins_and_non_integer_references(self):
        cases = ("pins_null", "pins_bool", "pins_float", "pins_zero", "pins_text", "detail_float", "detail_bool",
                 "version_bool", "version_float")
        for case in cases:
            with self.subTest(case=case), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp).resolve()
                directory, path, unit, report, pins, impact, retain, result = self.held_fixture(root)
                if case.startswith("pins_"):
                    value = p.read(directory / pins["path"])
                    invalid = {"pins_null": None, "pins_bool": True, "pins_float": 1.0,
                               "pins_zero": "0" * 40, "pins_text": "invalid"}[case]
                    value["master"] = value["dev"] = invalid
                    report["pins"]["configSnapshot"] = report["pins"]["dev"] = invalid
                    report["authority"]["evidence"][0] = retain(value)
                elif case.startswith("detail_"):
                    report["detail"]["file"]["bytes"] = float(impact["bytes"]) if case == "detail_float" else True
                else:
                    unit["schemaVersion"] = True if case == "version_bool" else 1.0
                unit["reports"] = [retain(report)]
                p.write(path, unit)
                record = self.run_held_main(root)
                self.assertIn("B2_DIAGNOSTICS_UNAVAILABLE", record["reasons"])
                self.assertNotIn("EVIDENCE_INFRASTRUCTURE_FAILURE", record["reasons"])
                self.assertIn("B2_PLAN_HELD / AUTHORITY_UNKNOWN / LIFECYCLE_ACQUIRE_METADATA_HTTP_502", record["reasons"])

    def test_valid_unknown_lifecycle_pins_can_omit_observed_page(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            directory, path, unit, report, pins, impact, retain, result = self.held_fixture(root)
            value = p.read(directory / pins["path"])
            value["lifecycle"].pop("observedPage")
            report["authority"]["evidence"][0] = retain(value)
            unit["reports"] = [retain(report)]
            p.write(path, unit)
            record = self.run_held_main(root)
            self.assertIn("EVIDENCE_INFRASTRUCTURE_FAILURE", record["reasons"])
            self.assertNotIn("B2_DIAGNOSTICS_UNAVAILABLE", record["reasons"])

    def test_missing_diagnostic_fallback_excludes_colliding_current_credentials(self):
        for key in ("GH_TOKEN", "GITHUB_TOKEN"):
            with self.subTest(key=key), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp).resolve()
                directory, path, unit, report, pins, impact, retain, result = self.held_fixture(root)
                path.unlink()
                record = self.run_held_main(root, {key: "B2_DIAGNOSTICS_UNAVAILABLE"})
                self.assertNotIn("B2_DIAGNOSTICS_UNAVAILABLE", json.dumps(record))
                self.assertIn("B2_PLAN_HELD / AUTHORITY_UNKNOWN / LIFECYCLE_ACQUIRE_METADATA_HTTP_502", record["reasons"])

    def test_current_credentials_cannot_be_retained_even_when_they_are_known_codes(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            self.held_fixture(root)
            record = self.run_held_main(root, {"GH_TOKEN": "EVIDENCE_INFRASTRUCTURE_FAILURE",
                                              "GITHUB_TOKEN": "LIFECYCLE_ACQUIRE_METADATA_HTTP_502"})
            for secret in ("EVIDENCE_INFRASTRUCTURE_FAILURE", "LIFECYCLE_ACQUIRE_METADATA_HTTP_502"):
                self.assertNotIn(secret, json.dumps(record))
            self.assertIn("B2_PLAN_HELD / AUTHORITY_UNKNOWN", record["reasons"])

    def test_authenticated_lifecycle_infrastructure_projects_only_fixed_categories(self):
        cases = [
            ("Error: Authenticated lifecycle archive unavailable", "STAGED_ARCHIVE_UNAVAILABLE"),
            ("Error: GitHub lifecycle read failed (HTTP 502)", "LIFECYCLE_METADATA_HTTP_502"),
            ("Error: Public GitHub lifecycle read failed (HTTP 403)", "LIFECYCLE_METADATA_HTTP_403"),
            ("Error: Guides metadata channel closed", "METADATA_BROKER_FAILED"),
            ("Error: Unexpected Guides metadata response sequence", "METADATA_BROKER_FAILED"),
            ("Error: Invalid Guides metadata frame size", "METADATA_BROKER_FAILED"),
            ("Error: Command failed: python3 -c SECRET https://storage.example/?sig=SECRET", "SOURCE_ARCHIVE_EXTRACT_FAILED"),
            ("Error: Invalid shared source bundle: SECRET https://storage.example/?sig=SECRET", "SOURCE_BUNDLE_INVALID"),
            ("Error: GitHub lifecycle read failed (HTTP 999)", "LIFECYCLE_INFRA_DIAGNOSTIC_UNAVAILABLE"),
            ("Error: Authenticated lifecycle archive unavailable SECRET https://storage.example/?sig=SECRET", "LIFECYCLE_INFRA_DIAGNOSTIC_UNAVAILABLE"),
            ("UNKNOWN SECRET https://storage.example/?sig=SECRET", "LIFECYCLE_INFRA_DIAGNOSTIC_UNAVAILABLE"),
        ]
        for message, expected in cases:
            with self.subTest(expected=expected, message=message), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp).resolve()
                directory, path, unit, report, pins, impact, retain, result = self.held_fixture(root)
                value = p.read(directory / impact["path"])
                value["infrastructureErrors"] = [{"message": "Lifecycle infrastructure: " + message}] * 2
                ref = retain(value)
                report["authority"]["evidence"][1] = ref
                report["detail"]["file"] = {**ref, "path": report["detail"]["file"]["path"]}
                unit["reports"] = [retain(report)]
                p.write(path, unit)
                record = self.run_held_main(root)
                self.assertIn(expected, record["reasons"])
                self.assertEqual(record["reasons"].count(expected), 1)
                self.assertIn("B2_PLAN_HELD / AUTHORITY_UNKNOWN / LIFECYCLE_ACQUIRE_METADATA_HTTP_502", record["reasons"])
                self.assertNotIn("SECRET", json.dumps(record))
                self.assertNotIn("https://", json.dumps(record))

    def test_original_fixed_local_result_hold_survives_missing_inner_diagnostics(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            (root / "plan").mkdir()
            p.write(root / "plan" / "result.json", {"status": "held", "operations": [], "reasons": ["TRUSTED_CONTEXT_CHANGED", "FUTURE_OUTER_REASON", "FUTURE_OUTER_REASON", "UPPERCASE_TEST_CREDENTIAL"]})
            record = self.run_held_main(root)
            self.assertIn("B2_PLAN_HELD / TRUSTED_CONTEXT_CHANGED / FUTURE_OUTER_REASON", record["reasons"])
            self.assertNotIn("UPPERCASE_TEST_CREDENTIAL", json.dumps(record))
            self.assertIn("B2_DIAGNOSTICS_UNAVAILABLE", record["reasons"])

    def test_successful_b2_plan_does_not_require_diagnostic_material(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "plan").mkdir()
            (root / "evidence").mkdir()
            value = {"status": "planned", "reasons": [], "operations": []}
            p.write(root / "plan" / "result.json", value)
            with patch.dict(os.environ, {"GH_TOKEN": "test"}), patch.object(p.subprocess, "run", return_value=subprocess.CompletedProcess([], 0, b"", b"")):
                self.assertEqual(p.run_b2(root, root, "node", "plan"), value)

    def test_profile_helper_matches_staged_digest(self):
        digest = sha256((HERE / "provision-profile").read_bytes()).hexdigest()
        self.assertIn('test "${actual%% *}" = ' + digest, (HERE / "provision-search.sh").read_text())

    @unittest.skipUnless(sys.platform == "darwin" and os.getuid() != 0, "Darwin ordinary-user profile fixtures")
    def test_restricted_profile_classifier(self):
        subprocess.run([sys.executable, "-B", str(HERE / "profile-tests" / "profile.py")], check=True)



class AuthorityMethodTest(unittest.TestCase):
    """Real content-addressed B1/B2 references; GitHub metadata is a local fixture."""
    def fixture(self, root, method=True, fetch=None):
        fetch = fetch or Fetch()
        directory = root / "plan"
        (directory / "blobs").mkdir(parents=True)
        def retain(value):
            raw = json.dumps(value).encode()
            ref = {"path": "blobs/" + p.sha256(raw), "bytes": len(raw), "sha256": p.sha256(raw)}
            (directory / ref["path"]).write_bytes(raw)
            return ref
        row = {"runId": UID, "latestRunId": UID, "attempt": 2, "masterSha": MASTER, "sampledDev": DEV,
               "observedPage": p.PAGE, "reasons": [], "sourceJobId": 200, "generatedAt": START.isoformat(),
               "artifactId": 201, "publicationArtifactId": 202,
               "zipSha256": fetch.record["sourceZip"]["sha256"], "publicationZipSha256": fetch.record["publicationZip"]["sha256"]}
        if method:
            row["producerAuthentication"] = {"kind": "fetch-producer-profile-v1", "trustedTools": MASTER,
                                             "producer": MASTER, "profileSha256": "e" * 64}
        else:
            row["producerInventorySha256"] = "f" * 64
        observed = {"offlineReplay": False, "master": MASTER, "dev": DEV, "tools": {"zdoc": MASTER}, "lifecycle": row}
        impact = retain({"offlineReplay": False, "pages": [{"pageId": p.PAGE, "selected": True}]})
        pins = {"master": MASTER, "dev": DEV, "source": SOURCE, "current": CURRENT, "next": CURRENT}
        report = {"subject": p.SUBJECT, "pins": {"trustedTools": MASTER, "source": {"track": p.TRACK,
                  "target": SOURCE, "observedTrackHead": SOURCE, "current": CURRENT, "oldNext": CURRENT}},
                  "authority": {"subject": p.SUBJECT, "provider": "guides-retained-source", "updateState": "eligible-to-propose",
                  "reasons": [], "evidence": []}, "axes": [{"axis": "old-next-to-target", "sourceChanged": True}],
                  "detail": {"kind": "guides-impact-v1", "file": {**impact, "path": "launcher-local/guides-impact-v1/report.json"}}}
        def consume():
            # Rehash every reference after semantic mutation; negatives reach authority validation.
            report["authority"]["evidence"] = [retain(observed), impact]
            unit = {"reports": [retain(report)]}
            with patch.object(p, "metadata", fetch.get):
                return p.authority(root, unit, pins, fetch.run)
        return row, observed, report, pins, consume

    def test_git_authority_binds_single_artifact_to_event_head_and_publication_master(self):
        with tempfile.TemporaryDirectory() as tmp:
            git = GitPublication()
            row, _, _, _, consume = self.fixture(Path(tmp), fetch=git)
            row.update(attempt=1, workflowHeadSha=CURRENT, publicationResultSha=DEV,
                       artifactId=202, zipSha256=row["publicationZipSha256"])
            proof = consume()
            self.assertEqual(proof["fetchProducer"], MASTER)
            self.assertEqual(proof["workflowHeadSha"], CURRENT)
            self.assertEqual(proof["sourceZip"], proof["publicationZip"])
            p.verify_fetch({**proof, "page": p.PAGE, "master": MASTER, "status": "prepared"}, git.get, NOW)
            for change in ({"workflowHeadSha": MASTER}, {"publicationResultSha": None}, {"artifactId": 201},
                           {"masterSha": CURRENT}, {"zipSha256": "0" * 64}, {"producerAuthentication": None}):
                with self.subTest(change=change), patch.dict(row, change), self.assertRaises(p.Hold):
                    consume()

    def test_tagged_method_and_legacy_are_retained_by_real_authority(self):
        for method in (True, False):
            with tempfile.TemporaryDirectory() as tmp:
                row, _, _, _, consume = self.fixture(Path(tmp), method)
                result = consume()
                key = "producerAuthentication" if method else "producerInventorySha256"
                self.assertEqual(result[key], row[key])
                self.assertNotIn("producerInventorySha256" if method else "producerAuthentication", result)

    def test_untagged_census_without_inventory_cannot_become_a_candidate(self):
        with tempfile.TemporaryDirectory() as tmp:
            row, _, _, _, consume = self.fixture(Path(tmp), False)
            del row["producerInventorySha256"]
            with self.assertRaisesRegex(p.Hold, "REVIEWED_FETCH_EVIDENCE_MISSING"):
                consume()

    def test_present_invalid_tag_never_falls_back_to_valid_inventory(self):
        for bad in (None, {}, {"kind": "unknown"}, {"kind": "fetch-producer-profile-v1"},
                    {"kind": "fetch-producer-profile-v1", "trustedTools": MASTER, "producer": MASTER,
                     "profileSha256": "e" * 64, "extra": True}):
            with self.subTest(bad=bad), tempfile.TemporaryDirectory() as tmp:
                row, _, _, _, consume = self.fixture(Path(tmp), False)
                row["producerAuthentication"] = bad
                with self.assertRaisesRegex(p.Hold, "REVIEWED_FETCH_EVIDENCE_MISSING"):
                    consume()

    def test_tag_binds_both_tool_pins_producer_digest_and_excludes_mixed_method(self):
        for case in ("trustedTools", "producer", "profileSha256", "tools", "envelope", "setup", "mixed", "null-digest"):
            with self.subTest(case=case), tempfile.TemporaryDirectory() as tmp:
                row, observed, report, pins, consume = self.fixture(Path(tmp))
                if case in ("trustedTools", "producer"):
                    row["producerAuthentication"][case] = "1" * 40
                elif case == "profileSha256":
                    row["producerAuthentication"][case] = "E" * 64
                elif case == "null-digest":
                    row["producerAuthentication"]["profileSha256"] = None
                elif case == "tools":
                    observed["tools"]["zdoc"] = DEV
                elif case == "envelope":
                    report["pins"]["trustedTools"] = DEV
                elif case == "setup":
                    pins["master"] = DEV
                else:
                    row["producerInventorySha256"] = "f" * 64
                with self.assertRaises(p.Hold):
                    consume()

    def test_new_profile_reason_codes_are_closed_safe_diagnostics(self):
        codes = ["FETCH_PROFILE_CONTEXT_UNAVAILABLE", "FETCH_PROFILE_MISMATCH", "FETCH_PROFILE_ANCESTRY_UNPROVEN"]
        self.assertEqual(p.reason_codes(codes + ["FETCH_PROFILE_UNTRUSTED_PATH"]), codes)

    def test_proved_edge_obligation_rereads_transient_history(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            blobs = root / "blobs"
            blobs.mkdir()

            def put(obj):
                raw = p.batch_canonical(obj)
                digest = p.sha256(raw)
                (blobs / digest).write_bytes(raw)
                return {"path": f"blobs/{digest}", "sha256": digest, "bytes": len(raw)}

            parent_commit = "a" * 40
            merge_commit = "b" * 40
            old_next = "c" * 40
            source_tip = "d" * 40
            path = "site/en/userGuide/search-query-get/snapshots.md"
            old_oid = "1" * 40
            new_oid = "2" * 40

            raw_parent = put({"commit": parent_commit, "entries": [{"path": path, "oid": old_oid}]})
            raw_merge = put({"commit": merge_commit, "entries": [{"path": path, "oid": new_oid}]})
            history_ref = put({
                "commits": [parent_commit, merge_commit],
                "interval": [
                    {"commit": parent_commit, "rawRef": raw_parent},
                    {"commit": merge_commit, "rawRef": raw_merge},
                ],
            })
            evidence_ref = put({"objects": []})
            at_lock_ref = put({"pageId": "snapshots"})

            root_fd = os.open(root, os.O_RDONLY)
            blobs_fd = os.open(blobs, os.O_RDONLY)
            try:
                reader = p._BatchReader(
                    root_fd,
                    blobs_fd,
                    {
                        "rootIdentity": p._BatchReader.identity(root_fd),
                        "blobsIdentity": p._BatchReader.identity(blobs_fd),
                    },
                )
                # Mirror _batch_material's initial transient read of header['historyRef'].
                reader.blob(history_ref, parse=True, transient=True)
                header = {
                    "oldNext": old_next,
                    "base": {"pins": {"source": source_tip}},
                    "historyRef": history_ref,
                    "rawMaterialRefs": [],
                }
                edge = {
                    "parent": parent_commit,
                    "commit": merge_commit,
                    "oldOid": old_oid,
                    "newOid": new_oid,
                    "newPath": path,
                    "seedKey": "pr:3824",
                    "associationResult": "complete",
                    "evidenceRefs": [evidence_ref],
                    "atLockRef": at_lock_ref,
                }
                obligation = {
                    "range": {"from": old_next, "to": source_tip},
                    "seedKey": "pr:3824",
                    "supportRefs": sorted([evidence_ref, at_lock_ref], key=lambda r: r["sha256"]),
                    "status": "consumed",
                    "reason": "ACTUAL_CONSUMED_PATH",
                    "consumedPaths": [path],
                }
                p._batch_verify_proved_edge_obligation(reader, obligation, header, edge, deferred=False)
            finally:
                os.close(root_fd)
                os.close(blobs_fd)

    def test_discovery_pins_supports_explicit_page_and_intermediate_source_sha(self):
        intermediate = "9" * 40
        d = dict(status="candidate", page="custom-guide", sourceTrack=p.TRACK, master=MASTER, dev=DEV,
                 sourceHead=SOURCE, sourceTarget=intermediate, current=CURRENT, next=CURRENT)
        pins = p.discovery_pins(d, expected_page="custom-guide", expected_source_sha=intermediate)
        self.assertEqual(pins["page"], "custom-guide")
        self.assertEqual(pins["source"], intermediate)
        self.assertEqual(pins["sourceTrackHead"], SOURCE)
        with self.assertRaises(p.Hold):
            p.discovery_pins(d, expected_page="other-guide", expected_source_sha=intermediate)
        with self.assertRaises(p.Hold):
            p.discovery_pins(d, expected_page="custom-guide")

    def test_held_diagnostic_codes_extracts_retired_snapshot_and_rejects_dangling_units_symlink(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            blobs = root / "blobs"
            blobs.mkdir()
            launcher_dir = root / "launcher-12345678-1234-1234-1234-123456789abc" / "guides-impact-v1"
            launcher_dir.mkdir(parents=True)
            impact = {
                "offlineReplay": False,
                "pages": [{
                    "pageId": p.PAGE,
                    "selected": True,
                    "reasons": ["LIFECYCLE_RETIRE"],
                    "lifecycle": {"state": "retire", "retireReason": "retire-in-next", "reasons": []},
                }],
            }
            impact_raw = json.dumps(impact).encode()
            impact_path = launcher_dir / "report.json"
            impact_path.write_bytes(impact_raw)
            impact_ref = {
                "path": "launcher-12345678-1234-1234-1234-123456789abc/guides-impact-v1/report.json",
                "sha256": p.sha256(impact_raw),
                "bytes": len(impact_raw),
            }
            observation = {
                "kind": "guides-local-collection-observation",
                "holds": [{"subject": p.SUBJECT, "diagnostics": [{"code": "AUTHORITY_RETIRED"}]}],
                "detailFiles": [{"path": "guides-impact-v1/report.json", "blob": impact_ref}],
            }
            obs_raw = json.dumps(observation).encode()
            obs_sha = p.sha256(obs_raw)
            (blobs / obs_sha).write_bytes(obs_raw)
            snapshot = {
                "retiredSubjects": [p.SUBJECT],
                "collectionEvidence": [{"path": f"blobs/{obs_sha}", "sha256": obs_sha, "bytes": len(obs_raw)}],
            }
            (root / "snapshot.json").write_bytes(json.dumps(snapshot).encode())

            codes = p.held_diagnostic_codes(root)
            self.assertEqual(codes, ["AUTHORITY_RETIRED", "LIFECYCLE_RETIRE", "RETIRE_IN_NEXT"])

            # Dangling units symlink must fail closed to B2_DIAGNOSTICS_UNAVAILABLE [P2-3].
            (root / "units").symlink_to(root / "nonexistent-target")
            self.assertEqual(p.held_diagnostic_codes(root), ["B2_DIAGNOSTICS_UNAVAILABLE"])

    def test_guides_toc_source_env_forwards_valid_and_rejects_invalid(self):
        self.assertEqual(p._guides_toc_source_env({}), {})
        self.assertEqual(p._guides_toc_source_env({"GUIDES_TOC_SOURCE": "   "}), {})
        self.assertEqual(p._guides_toc_source_env({"GUIDES_TOC_SOURCE": "git"}), {"GUIDES_TOC_SOURCE": "git"})
        self.assertEqual(p._guides_toc_source_env({"GUIDES_TOC_SOURCE": "feishu"}), {"GUIDES_TOC_SOURCE": "feishu"})
        with self.assertRaisesRegex(RuntimeError, "INVALID_GUIDES_TOC_SOURCE"):
            p._guides_toc_source_env({"GUIDES_TOC_SOURCE": "invalid"})

    def test_batch_git_toc_receipt_navigation_handles_success_and_cross_cutover_reused(self):
        toc_rec_id = p._toc_record_id_en("alpha-page")
        toc_tbl_id = "toctbl" + "a" * 18
        git_row = {
            "pageId": "alpha-page",
            "recordId": toc_rec_id,
            "tableId": toc_tbl_id,
            "outcomeKind": "success",
            "controlPlaneSource": "git-toc",
        }
        git_nav = [{
            "record_id": toc_rec_id,
            "table_id": toc_tbl_id,
            "slug": "alpha-page",
            "shared_page": {"group": "guides", "page": "alpha-page"},
        }]
        self.assertEqual(p._batch_verify_receipt_navigation(git_nav, git_row, "git-toc"), git_nav[0])

        # Per-row spoofing: row claims git-toc inside a feishu-snapshot batch must fail closed (P0-7).
        with self.assertRaisesRegex(p.Hold, "BATCH_ROW_BINDING_INVALID"):
            p._batch_verify_receipt_navigation(git_nav, git_row, "feishu-snapshot")
        # Non-toctbl tableId under git-toc must fail closed.
        with self.assertRaisesRegex(p.Hold, "BATCH_RECEIPT_INVALID"):
            p._batch_verify_receipt_navigation(git_nav, {**git_row, "tableId": "tblNotGitToc"}, "git-toc")

        # Success under git-toc must still reject mismatched record_id / table_id.
        legacy_nav = [{
            "record_id": "recLegacyFeishu123",
            "table_id": "tblLegacyFeishu",
            "slug": "alpha-page",
            "shared_page": {"group": "guides", "page": "alpha-page"},
        }]
        with self.assertRaisesRegex(p.Hold, "BATCH_RECEIPT_INVALID"):
            p._batch_verify_receipt_navigation(legacy_nav, git_row, "git-toc")

        # Cross-cutover reused receipt under git-toc authenticates unique slug + shared_page
        # when recordId is deterministic tocRecordId or matches preserved owner record_id.
        reused_git_row = {**git_row, "outcomeKind": "reused"}
        self.assertEqual(p._batch_verify_receipt_navigation(legacy_nav, reused_git_row, "git-toc"), legacy_nav[0])
        preserved_reused_row = {**reused_git_row, "recordId": "recLegacyFeishu123"}
        self.assertEqual(p._batch_verify_receipt_navigation(legacy_nav, preserved_reused_row, "git-toc"), legacy_nav[0])
        # Arbitrary spoofed recordId that matches neither owner nor tocRecordId fails closed.
        with self.assertRaisesRegex(p.Hold, "BATCH_RECEIPT_INVALID"):
            p._batch_verify_receipt_navigation(legacy_nav, {**reused_git_row, "recordId": "recSpoofed999"}, "git-toc")
        # Owner with missing/malformed record_id or table_id fails closed.
        with self.assertRaisesRegex(p.Hold, "BATCH_RECEIPT_INVALID"):
            p._batch_verify_receipt_navigation([{**legacy_nav[0], "record_id": "bad/id"}], reused_git_row, "git-toc")

        # Duplicate slug/shared_page entries or mismatched pageId fail closed even for reused.
        with self.assertRaisesRegex(p.Hold, "BATCH_RECEIPT_INVALID"):
            p._batch_verify_receipt_navigation(legacy_nav + git_nav, reused_git_row, "git-toc")
        with self.assertRaisesRegex(p.Hold, "BATCH_RECEIPT_INVALID"):
            p._batch_verify_receipt_navigation(
                [{**legacy_nav[0], "shared_page": {"group": "guides", "page": "other-page"}}],
                reused_git_row,
                "git-toc",
            )

        # Legacy feishu-snapshot (or omitted controlPlaneSource) preserves exact record_id/table_id matching.
        legacy_row = {
            "pageId": "alpha-page",
            "recordId": "recLegacyFeishu123",
            "tableId": "tblLegacyFeishu",
            "outcomeKind": "reused",
        }
        self.assertEqual(p._batch_verify_receipt_navigation(legacy_nav, legacy_row, "feishu-snapshot"), legacy_nav[0])
        with self.assertRaisesRegex(p.Hold, "BATCH_RECEIPT_INVALID"):
            p._batch_verify_receipt_navigation(git_nav, legacy_row, "feishu-snapshot")
        with self.assertRaisesRegex(p.Hold, "BATCH_ROW_BINDING_INVALID"):
            p._batch_verify_receipt_navigation(legacy_nav, legacy_row, "git-toc")

    def test_batch_namespace_accepts_optional_control_plane_source_and_rejects_invalid(self):
        # Verify batch_exact + allowlist used for optional controlPlaneSource on namespace/receiptsRoot/row.
        for valid in ("git-toc", "feishu-snapshot"):
            ns = {
                "commit": DEV,
                "activeRef": {"path": "blobs/" + "1" * 64, "sha256": "1" * 64, "bytes": 1},
                "snapshotRef": {"path": "blobs/" + "2" * 64, "sha256": "2" * 64, "bytes": 1},
                "outputs": [],
                "controlPlaneSource": valid,
            }
            self.assertEqual(
                p.batch_exact(ns, "commit activeRef snapshotRef outputs controlPlaneSource"),
                ns,
            )
        with self.assertRaises(p.Hold):
            p.batch_exact(
                {
                    "commit": DEV,
                    "activeRef": {"path": "blobs/" + "1" * 64, "sha256": "1" * 64, "bytes": 1},
                    "snapshotRef": {"path": "blobs/" + "2" * 64, "sha256": "2" * 64, "bytes": 1},
                    "outputs": [],
                    "controlPlaneSource": "git-toc",
                    "unexpected": True,
                },
                "commit activeRef snapshotRef outputs controlPlaneSource",
            )


if __name__ == "__main__":
    unittest.main()
