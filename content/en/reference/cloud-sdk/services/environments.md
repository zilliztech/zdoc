---
title: "environments | Cloud"
slug: /cloud-sdk/services/environments
sidebar_label: "environments"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Regional metadata client for compute specs and Ray runtime info. | Cloud"
sidebar_position: 17
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# environments

Regional metadata client for compute specs and Ray runtime info.

## Client\{#client}
- Client: `EnvironmentsClient` — `client.environments`
- Region control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `get_ray_runtime_info`\{#environments-get_ray_runtime_info}

Read the active Ray cluster Python and Ray runtime versions in this region (GET /v2/environments/ray-runtime).

RESTful API operation: `GET /v2/environments/ray-runtime`

```python
get_ray_runtime_info(project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `list_compute_specs`\{#environments-list_compute_specs}

List active compute specs in a region (GET /v2/environments/specs).

RESTful API operation: `GET /v2/environments/specs`

```python
list_compute_specs(project_id: str | None = None, region_id: str | None = None, compute_type: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `compute_type` | `str \| None` |  | `None` |
