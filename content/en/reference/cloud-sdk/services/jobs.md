---
title: "jobs | Cloud"
slug: /cloud-sdk/services/jobs
sidebar_label: "jobs"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Generated global control-plane operations for jobs. | Cloud"
sidebar_position: 10
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# jobs

Generated global control-plane operations for jobs.

## Client\{#client}
- Client: `GeneratedJobsClient` — `client.jobs`
- Global control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `list_jobs`\{#jobs-list_jobs}

List Jobs (GET /v2/jobs).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/jobs`

```python
list_jobs(region_id: str, type: str | None = None, page_token: str | None = None, page_size: int | None = None, status: str | None = None, created_after: str | None = None, created_before: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `region_id` | `str` | Yes |  |
| `type` | `str \| None` |  | `None` |
| `page_token` | `str \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |
| `status` | `str \| None` |  | `None` |
| `created_after` | `str \| None` |  | `None` |
| `created_before` | `str \| None` |  | `None` |

### `describe_job`\{#jobs-describe_job}

Describe Job (GET /v2/jobs/\{JOB_ID\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/jobs/{JOB_ID}`

```python
describe_job(job_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `job_id` | `str` | Yes |  |
