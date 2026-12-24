---
title: "pipelines | Cloud"
slug: /cloud-sdk/services/pipelines
sidebar_label: "pipelines"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Region-scoped Pipeline client that adds Notebook-version publishing, run triggering and polling, and log convenience helpers. | Cloud"
sidebar_position: 270
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# pipelines

Region-scoped Pipeline client that adds Notebook-version publishing, run triggering and polling, and log convenience helpers.

A Pipeline client scoped to a region. It adds convenience helpers for Notebook-version publishing, triggering and polling Pipeline runs, and working with logs.

## Client\{#client}

```python
zilliz_sdk.control.pipelines.PipelinesClient
```

- Client: `PipelinesClient` — `client.pipelines`
- Region control plane

## Methods\{#methods}
- [`cancel_pipeline_run()`](./pipelines/cancel_pipeline_run.md)
- [`create()`](./pipelines/create.md)
- [`create_pipeline()`](./pipelines/create_pipeline.md)
- [`create_pipeline_schedule()`](./pipelines/create_pipeline_schedule.md)
- [`delete_pipeline()`](./pipelines/delete_pipeline.md)
- [`delete_pipeline_schedule()`](./pipelines/delete_pipeline_schedule.md)
- [`download_pipeline_run_logs()`](./pipelines/download_pipeline_run_logs.md)
- [`get_pipeline()`](./pipelines/get_pipeline.md)
- [`get_pipeline_metrics()`](./pipelines/get_pipeline_metrics.md)
- [`get_pipeline_run()`](./pipelines/get_pipeline_run.md)
- [`get_pipeline_run_cell_artifact()`](./pipelines/get_pipeline_run_cell_artifact.md)
- [`get_pipeline_run_cell_output()`](./pipelines/get_pipeline_run_cell_output.md)
- [`get_pipeline_run_logs()`](./pipelines/get_pipeline_run_logs.md)
- [`get_pipeline_schedule_summary()`](./pipelines/get_pipeline_schedule_summary.md)
- [`get_run()`](./pipelines/get_run.md)
- [`get_run_cell_artifact()`](./pipelines/get_run_cell_artifact.md)
- [`get_run_cell_output()`](./pipelines/get_run_cell_output.md)
- [`iter_pipeline_runs()`](./pipelines/iter_pipeline_runs.md)
- [`iter_pipelines()`](./pipelines/iter_pipelines.md)
- [`iter_project_pipeline_runs()`](./pipelines/iter_project_pipeline_runs.md)
- [`list_pipeline_runs()`](./pipelines/list_pipeline_runs.md)
- [`list_pipeline_schedules()`](./pipelines/list_pipeline_schedules.md)
- [`list_pipelines()`](./pipelines/list_pipelines.md)
- [`list_project_pipeline_runs()`](./pipelines/list_project_pipeline_runs.md)
- [`list_project_pipeline_schedules()`](./pipelines/list_project_pipeline_schedules.md)
- [`logs()`](./pipelines/logs.md)
- [`pause_pipeline_schedule()`](./pipelines/pause_pipeline_schedule.md)
- [`resume_pipeline_schedule()`](./pipelines/resume_pipeline_schedule.md)
- [`run()`](./pipelines/run.md)
- [`stream_pipeline_run()`](./pipelines/stream_pipeline_run.md)
- [`stream_run()`](./pipelines/stream_run.md)
- [`trigger_pipeline_run()`](./pipelines/trigger_pipeline_run.md)
- [`update_pipeline()`](./pipelines/update_pipeline.md)
- [`update_pipeline_schedule()`](./pipelines/update_pipeline_schedule.md)
