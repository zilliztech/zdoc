---
title: "projects | Cloud"
slug: /cloud-sdk/services/projects
sidebar_label: "projects"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Generated global control-plane operations for projects. | Cloud"
sidebar_position: 13
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# projects

Generated global control-plane operations for projects.

## Client\{#client}
- Client: `GeneratedProjectsClient` — `client.projects`
- Global control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `list_projects`\{#projects-list_projects}

List Projects (GET /v2/projects).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/projects`

```python
list_projects(extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

### `create_project`\{#projects-create_project}

Create Project (POST /v2/projects).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects`

```python
create_project(project_name: str, plan: str, description: str | None = None, region_ids: list[str] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_name` | `str` | Yes |  |
| `plan` | `str` | Yes |  |
| `description` | `str \| None` |  | `None` |
| `region_ids` | `list[str] \| None` |  | `None` |

### `delete_project`\{#projects-delete_project}

Delete Project (DELETE /v2/projects/\{projectId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/projects/{projectId}`

```python
delete_project(project_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |

### `get_project`\{#projects-get_project}

Describe Project (GET /v2/projects/\{projectId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/projects/{projectId}`

```python
get_project(project_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |

### `modify_project`\{#projects-modify_project}

Update Project (PATCH /v2/projects/\{projectId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/projects/{projectId}`

```python
modify_project(project_id: str, org_id: str | None = None, project_name: str | None = None, description: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `org_id` | `str \| None` |  | `None` |
| `project_name` | `str \| None` |  | `None` |
| `description` | `str \| None` |  | `None` |

### `update_project_plan`\{#projects-update_project_plan}

Upgrade Project (PATCH /v2/projects/\{projectId\}/plan).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/projects/{projectId}/plan`

```python
update_project_plan(project_id: str, plan: str, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `plan` | `str` | Yes |  |

### `add_project_regions`\{#projects-add_project_regions}

Add Project Region (POST /v2/projects/\{projectId\}/regions).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/regions`

```python
add_project_regions(project_id: str, region_ids: list[str], extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_ids` | `list[str]` | Yes |  |

### `remove_project_region`\{#projects-remove_project_region}

Remove Project Region (DELETE /v2/projects/\{projectId\}/regions/\{regionId\}).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/projects/{projectId}/regions/{regionId}`

```python
remove_project_region(project_id: str, region_id: str, extra_query: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `project_id` | `str` | Yes |  |
| `region_id` | `str` | Yes |  |
