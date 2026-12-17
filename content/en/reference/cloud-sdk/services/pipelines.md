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
description: "Region Pipeline client adding Notebook-version publishing, run trigger/polling, and log convenience helpers. | Cloud"
sidebar_position: 20
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# pipelines

Region Pipeline client adding Notebook-version publishing, run trigger/polling, and log convenience helpers.

## Client\{#client}
- Client: `PipelinesClient` — `client.pipelines`
- Region control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `list_pipelines`\{#pipelines-list_pipelines}

List published Pipelines in a project and region, newest first (GET /v2/pipelines).

RESTful API operation: `GET /v2/pipelines`

```python
list_pipelines(project_id: str | None = None, region_id: str | None = None, notebook_id: str | None = None, search: str | None = None, after_id: str | None = None, page: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `notebook_id` | `str \| None` |  | `None` |
| `search` | `str \| None` |  | `None` |
| `after_id` | `str \| None` |  | `None` |
| `page` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**Iteration:** `iter_pipelines(...)` walks every page of this operation — see [`iter_pipelines`](#pipelines-iter_pipelines).

### `iter_pipelines`\{#pipelines-iter_pipelines}

Iterate all items from list_pipelines across pages.

```python
iter_pipelines(project_id: str | None = None, region_id: str | None = None, notebook_id: str | None = None, search: str | None = None, after_id: str | None = None, page: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `notebook_id` | `str \| None` |  | `None` |
| `search` | `str \| None` |  | `None` |
| `after_id` | `str \| None` |  | `None` |
| `page` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `create_pipeline`\{#pipelines-create_pipeline}

Publish an offline Pipeline from a saved HISTORY Notebook version (POST /v2/pipelines).

RESTful API operation: `POST /v2/pipelines`

```python
create_pipeline(project_id: str | None = None, region_id: str | None = None, notebook_id: str | None = None, notebook_version_id: str | None = None, name: str | None = None, description: str | None = None, run_as_principal_id: str | None = None, general_spec_id: str | None = None, default_params: Mapping[str, Any] | None = None, max_concurrent_runs: int | None = None, queue_enabled: bool | None = None, max_queue_size: int | None = None, run_timeout_minutes: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `notebook_id` | `str \| None` |  | `None` |
| `notebook_version_id` | `str \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `run_as_principal_id` | `str \| None` |  | `None` |
| `general_spec_id` | `str \| None` |  | `None` |
| `default_params` | `Mapping[str, Any] \| None` |  | `None` |
| `max_concurrent_runs` | `int \| None` |  | `None` |
| `queue_enabled` | `bool \| None` |  | `None` |
| `max_queue_size` | `int \| None` |  | `None` |
| `run_timeout_minutes` | `int \| None` |  | `None` |

### `list_project_pipeline_runs`\{#pipelines-list_project_pipeline_runs}

List Pipeline runs across a project and region, newest first (GET /v2/pipelines/runs).

RESTful API operation: `GET /v2/pipelines/runs`

```python
list_project_pipeline_runs(project_id: str | None = None, region_id: str | None = None, pipeline_id: str | None = None, notebook_id: str | None = None, trigger_type: str | None = None, states: list[str] | None = None, search: str | None = None, include_interactive: bool | None = None, execution_mode: str | None = None, after_id: str | None = None, page: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `pipeline_id` | `str \| None` |  | `None` |
| `notebook_id` | `str \| None` |  | `None` |
| `trigger_type` | `str \| None` |  | `None` |
| `states` | `list[str] \| None` |  | `None` |
| `search` | `str \| None` |  | `None` |
| `include_interactive` | `bool \| None` |  | `None` |
| `execution_mode` | `str \| None` |  | `None` |
| `after_id` | `str \| None` |  | `None` |
| `page` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**Iteration:** `iter_project_pipeline_runs(...)` walks every page of this operation — see [`iter_project_pipeline_runs`](#pipelines-iter_project_pipeline_runs).

### `iter_project_pipeline_runs`\{#pipelines-iter_project_pipeline_runs}

Iterate all items from list_project_pipeline_runs across pages.

```python
iter_project_pipeline_runs(project_id: str | None = None, region_id: str | None = None, pipeline_id: str | None = None, notebook_id: str | None = None, trigger_type: str | None = None, states: list[str] | None = None, search: str | None = None, include_interactive: bool | None = None, execution_mode: str | None = None, after_id: str | None = None, page: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `pipeline_id` | `str \| None` |  | `None` |
| `notebook_id` | `str \| None` |  | `None` |
| `trigger_type` | `str \| None` |  | `None` |
| `states` | `list[str] \| None` |  | `None` |
| `search` | `str \| None` |  | `None` |
| `include_interactive` | `bool \| None` |  | `None` |
| `execution_mode` | `str \| None` |  | `None` |
| `after_id` | `str \| None` |  | `None` |
| `page` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `list_project_pipeline_schedules`\{#pipelines-list_project_pipeline_schedules}

List Pipeline schedules across a project and region, newest first (GET /v2/pipelines/schedules).

RESTful API operation: `GET /v2/pipelines/schedules`

```python
list_project_pipeline_schedules(project_id: str | None = None, region_id: str | None = None, pipeline_id: str | None = None, notebook_id: str | None = None, search: str | None = None, status: str | None = None, page: int | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `pipeline_id` | `str \| None` |  | `None` |
| `notebook_id` | `str \| None` |  | `None` |
| `search` | `str \| None` |  | `None` |
| `status` | `str \| None` |  | `None` |
| `page` | `int \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `delete_pipeline`\{#pipelines-delete_pipeline}

Delete a Pipeline, its schedules, and cancel unfinished runs (DELETE /v2/pipelines/\{pipelineId\}).

RESTful API operation: `DELETE /v2/pipelines/{pipelineId}`

```python
delete_pipeline(pipeline_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `get_pipeline`\{#pipelines-get_pipeline}

Read one published Pipeline (GET /v2/pipelines/\{pipelineId\}).

RESTful API operation: `GET /v2/pipelines/{pipelineId}`

```python
get_pipeline(pipeline_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `update_pipeline`\{#pipelines-update_pipeline}

Update a published Pipeline (PATCH /v2/pipelines/\{pipelineId\}).

RESTful API operation: `PATCH /v2/pipelines/{pipelineId}`

```python
update_pipeline(pipeline_id: str, project_id: str | None = None, region_id: str | None = None, name: str | None = None, description: str | None = None, notebook_version_id: str | None = None, run_as_principal_id: str | None = None, general_spec_id: str | None = None, clear_general_spec: bool | None = None, default_params: Mapping[str, Any] | None = None, max_concurrent_runs: int | None = None, queue_enabled: bool | None = None, max_queue_size: int | None = None, run_timeout_minutes: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |
| `notebook_version_id` | `str \| None` |  | `None` |
| `run_as_principal_id` | `str \| None` |  | `None` |
| `general_spec_id` | `str \| None` |  | `None` |
| `clear_general_spec` | `bool \| None` |  | `None` |
| `default_params` | `Mapping[str, Any] \| None` |  | `None` |
| `max_concurrent_runs` | `int \| None` |  | `None` |
| `queue_enabled` | `bool \| None` |  | `None` |
| `max_queue_size` | `int \| None` |  | `None` |
| `run_timeout_minutes` | `int \| None` |  | `None` |

### `get_pipeline_metrics`\{#pipelines-get_pipeline_metrics}

Read aggregated execution metrics, latency percentiles, and CU usage for a Pipeline (GET /v2/pipelines/\{pipelineId\}/metrics).

RESTful API operation: `GET /v2/pipelines/{pipelineId}/metrics`

```python
get_pipeline_metrics(pipeline_id: str, project_id: str | None = None, region_id: str | None = None, window_hours: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `window_hours` | `int \| None` |  | `None` |

### `list_pipeline_runs`\{#pipelines-list_pipeline_runs}

List runs of a Pipeline, newest first (GET /v2/pipelines/\{pipelineId\}/runs).

RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs`

```python
list_pipeline_runs(pipeline_id: str, project_id: str | None = None, region_id: str | None = None, after_id: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `after_id` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**Iteration:** `iter_pipeline_runs(...)` walks every page of this operation — see [`iter_pipeline_runs`](#pipelines-iter_pipeline_runs).

### `iter_pipeline_runs`\{#pipelines-iter_pipeline_runs}

Iterate all items from list_pipeline_runs across pages.

```python
iter_pipeline_runs(pipeline_id: str, project_id: str | None = None, region_id: str | None = None, after_id: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `after_id` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `trigger_pipeline_run`\{#pipelines-trigger_pipeline_run}

Trigger an on-demand offline run of a Pipeline (POST /v2/pipelines/\{pipelineId\}/runs).

RESTful API operation: `POST /v2/pipelines/{pipelineId}/runs`

```python
trigger_pipeline_run(pipeline_id: str, project_id: str | None = None, region_id: str | None = None, idempotency_key: str | None = None, params: Mapping[str, Any] | None = None, general_spec_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `idempotency_key` | `str \| None` |  | `None` |
| `params` | `Mapping[str, Any] \| None` |  | `None` |
| `general_spec_id` | `str \| None` |  | `None` |

### `get_pipeline_run`\{#pipelines-get_pipeline_run}

Read one Pipeline run with its cell results (GET /v2/pipelines/\{pipelineId\}/runs/\{runId\}).

RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}`

```python
get_pipeline_run(pipeline_id: str, run_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `run_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `cancel_pipeline_run`\{#pipelines-cancel_pipeline_run}

Cancel an active or queued Pipeline run (POST /v2/pipelines/\{pipelineId\}/runs/\{runId\}/cancel).

RESTful API operation: `POST /v2/pipelines/{pipelineId}/runs/{runId}/cancel`

```python
cancel_pipeline_run(pipeline_id: str, run_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `run_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `get_pipeline_run_cell_artifact`\{#pipelines-get_pipeline_run_cell_artifact}

Stream a binary artifact emitted by a Pipeline run cell (GET /v2/pipelines/\{pipelineId\}/runs/\{runId\}/cells/\{cellId\}/artifacts/\{artifactId\}).

RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}/cells/{cellId}/artifacts/{artifactId}`

```python
get_pipeline_run_cell_artifact(pipeline_id: str, run_id: str, cell_id: str, artifact_id: str, project_id: str | None = None, region_id: str | None = None, byte_start: int | None = None, byte_end: int | None = None, if_none_match: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `run_id` | `str` | Yes |  |
| `cell_id` | `str` | Yes |  |
| `artifact_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `byte_start` | `int \| None` |  | `None` |
| `byte_end` | `int \| None` |  | `None` |
| `if_none_match` | `str \| None` |  | `None` |

### `get_pipeline_run_cell_output`\{#pipelines-get_pipeline_run_cell_output}

Read the full structured output manifest for a Pipeline run cell (GET /v2/pipelines/\{pipelineId\}/runs/\{runId\}/cells/\{cellId\}/output).

RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}/cells/{cellId}/output`

```python
get_pipeline_run_cell_output(pipeline_id: str, run_id: str, cell_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `run_id` | `str` | Yes |  |
| `cell_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `get_pipeline_run_logs`\{#pipelines-get_pipeline_run_logs}

Read captured output logs for a Pipeline run (GET /v2/pipelines/\{pipelineId\}/runs/\{runId\}/logs).

RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}/logs`

```python
get_pipeline_run_logs(pipeline_id: str, run_id: str, project_id: str | None = None, region_id: str | None = None, keyword: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `run_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `keyword` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `download_pipeline_run_logs`\{#pipelines-download_pipeline_run_logs}

Download captured plain-text logs for a Pipeline run (GET /v2/pipelines/\{pipelineId\}/runs/\{runId\}/logs/download).

RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}/logs/download`

```python
download_pipeline_run_logs(pipeline_id: str, run_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `run_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `stream_pipeline_run`\{#pipelines-stream_pipeline_run}

Stream live cell output deltas and state transitions of a Pipeline run over Server-Sent Events (GET /v2/pipelines/\{pipelineId\}/runs/\{runId\}/stream).

RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}/stream`

```python
stream_pipeline_run(pipeline_id: str, run_id: str, project_id: str | None = None, region_id: str | None = None, after_seq: int | None = None, last_event_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `run_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `after_seq` | `int \| None` |  | `None` |
| `last_event_id` | `str \| None` |  | `None` |

### `list_pipeline_schedules`\{#pipelines-list_pipeline_schedules}

List all Cron schedules of a Pipeline (GET /v2/pipelines/\{pipelineId\}/schedules).

RESTful API operation: `GET /v2/pipelines/{pipelineId}/schedules`

```python
list_pipeline_schedules(pipeline_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `create_pipeline_schedule`\{#pipelines-create_pipeline_schedule}

Attach a Cron schedule to a Pipeline (POST /v2/pipelines/\{pipelineId\}/schedules).

RESTful API operation: `POST /v2/pipelines/{pipelineId}/schedules`

```python
create_pipeline_schedule(pipeline_id: str, project_id: str | None = None, region_id: str | None = None, name: str | None = None, quartz_cron_expression: str | None = None, timezone_id: str | None = None, paused: bool | None = None, params: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |
| `quartz_cron_expression` | `str \| None` |  | `None` |
| `timezone_id` | `str \| None` |  | `None` |
| `paused` | `bool \| None` |  | `None` |
| `params` | `Mapping[str, Any] \| None` |  | `None` |

### `delete_pipeline_schedule`\{#pipelines-delete_pipeline_schedule}

Delete a Cron schedule of a Pipeline (DELETE /v2/pipelines/\{pipelineId\}/schedules/\{scheduleId\}).

RESTful API operation: `DELETE /v2/pipelines/{pipelineId}/schedules/{scheduleId}`

```python
delete_pipeline_schedule(pipeline_id: str, schedule_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `schedule_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `update_pipeline_schedule`\{#pipelines-update_pipeline_schedule}

Update a Cron schedule of a Pipeline (PATCH /v2/pipelines/\{pipelineId\}/schedules/\{scheduleId\}).

RESTful API operation: `PATCH /v2/pipelines/{pipelineId}/schedules/{scheduleId}`

```python
update_pipeline_schedule(pipeline_id: str, schedule_id: str, project_id: str | None = None, region_id: str | None = None, name: str | None = None, quartz_cron_expression: str | None = None, timezone_id: str | None = None, paused: bool | None = None, params: Mapping[str, Any] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `schedule_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `name` | `str \| None` |  | `None` |
| `quartz_cron_expression` | `str \| None` |  | `None` |
| `timezone_id` | `str \| None` |  | `None` |
| `paused` | `bool \| None` |  | `None` |
| `params` | `Mapping[str, Any] \| None` |  | `None` |

### `pause_pipeline_schedule`\{#pipelines-pause_pipeline_schedule}

Pause a Cron schedule of a Pipeline (POST /v2/pipelines/\{pipelineId\}/schedules/\{scheduleId\}/pause).

RESTful API operation: `POST /v2/pipelines/{pipelineId}/schedules/{scheduleId}/pause`

```python
pause_pipeline_schedule(pipeline_id: str, schedule_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `schedule_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `resume_pipeline_schedule`\{#pipelines-resume_pipeline_schedule}

Resume a Cron schedule of a Pipeline (POST /v2/pipelines/\{pipelineId\}/schedules/\{scheduleId\}/resume).

RESTful API operation: `POST /v2/pipelines/{pipelineId}/schedules/{scheduleId}/resume`

```python
resume_pipeline_schedule(pipeline_id: str, schedule_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `schedule_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `get_pipeline_schedule_summary`\{#pipelines-get_pipeline_schedule_summary}

Read health summary, recent runs matrix, staleness, and CU projection for a Pipeline Schedule (GET /v2/pipelines/\{pipelineId\}/schedules/\{scheduleId\}/summary).

RESTful API operation: `GET /v2/pipelines/{pipelineId}/schedules/{scheduleId}/summary`

```python
get_pipeline_schedule_summary(pipeline_id: str, schedule_id: str, project_id: str | None = None, region_id: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `schedule_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `logs`\{#pipelines-logs}

Read captured output logs for a Pipeline run (GET /v2/pipelines/\{pipelineId\}/runs/\{runId\}/logs).

```python
logs(pipeline_id: str, run_id: str, project_id: str | None = None, region_id: str | None = None, keyword: str | None = None, limit: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `run_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `keyword` | `str \| None` |  | `None` |
| `limit` | `int \| None` |  | `None` |

### `create`\{#pipelines-create}

Create a Pipeline pinned to a live Notebook and a saved immutable HISTORY version.

```python
create(name: str, notebook_id: str, notebook_version_id: str, run_timeout_minutes: int | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `name` | `str` | Yes |  |
| `notebook_id` | `str` | Yes |  |
| `notebook_version_id` | `str` | Yes |  |
| `run_timeout_minutes` | `int \| None` |  | `None` |

### `run`\{#pipelines-run}

Trigger an on-demand offline run of a Pipeline and optionally wait until completion.

```python
run(pipeline_id: str, params: Mapping[str, str] | None = None, idempotency_key: str | None = None, general_spec_id: str | None = None, wait: bool = False, poll_interval: float = 2, timeout: float | None = 600, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, request_timeout: float | tuple[float, float] | None = None) -> dict[str, Any]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `params` | `Mapping[str, str] \| None` |  | `None` |
| `idempotency_key` | `str \| None` |  | `None` |
| `general_spec_id` | `str \| None` |  | `None` |
| `wait` | `bool` |  | `False` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `request_timeout` | `float \| tuple[float, float] \| None` |  | `None` |

### `get_run`\{#pipelines-get_run}

Read a Pipeline run and optionally poll until it reaches a terminal state.

```python
get_run(pipeline_id: str, run_id: str, wait: bool = False, poll_interval: float = 2, timeout: float | None = 600, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, request_timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `run_id` | `str` | Yes |  |
| `wait` | `bool` |  | `False` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `request_timeout` | `float \| tuple[float, float] \| None` |  | `None` |

### `get_run_cell_output`\{#pipelines-get_run_cell_output}

Read the full structured output manifest of one cell in a Pipeline run.

RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}/cells/{cellId}/output`

```python
get_run_cell_output(pipeline_id: str, run_id: str, cell_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `run_id` | `str` | Yes |  |
| `cell_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `get_run_cell_artifact`\{#pipelines-get_run_cell_artifact}

Download a binary output artifact for one cell in a Pipeline run.

RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}/cells/{cellId}/artifacts/{artifactId}`

```python
get_run_cell_artifact(pipeline_id: str, run_id: str, cell_id: str, artifact_id: str, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = None) -> bytes
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `run_id` | `str` | Yes |  |
| `cell_id` | `str` | Yes |  |
| `artifact_id` | `str` | Yes |  |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `stream_run`\{#pipelines-stream_run}

Stream live Pipeline run state and cell output deltas over SSE.

RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}/stream`

```python
stream_run(pipeline_id: str, run_id: str, after_seq: int | None = None, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, timeout: float | tuple[float, float] | None = (10, 310)) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `pipeline_id` | `str` | Yes |  |
| `run_id` | `str` | Yes |  |
| `after_seq` | `int \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
