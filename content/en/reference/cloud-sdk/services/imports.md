---
title: "imports | Cloud"
slug: /cloud-sdk/services/imports
sidebar_label: "imports"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Generated global control-plane operations for imports. | Cloud"
sidebar_position: 9
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# imports

Generated global control-plane operations for imports.

## Client\{#client}
- Client: `GeneratedImportsClient` — `client.imports`
- Global control plane

Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter tables.

## Methods\{#methods}

### `create_import_job`\{#imports-create_import_job}

Create Import Jobs (POST /v2/vectordb/jobs/import/create).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/vectordb/jobs/import/create`

```python
create_import_job(idempotency_key: str | None = None, cluster_id: str | None = None, project_id: str | None = None, region_id: str | None = None, db_name: str | None = None, collection_name: str | None = None, partition_name: str | None = None, object_url: str | None = None, object_urls: list[list[str]] | None = None, access_key: str | None = None, secret_key: str | None = None, token: str | None = None, inner_call: bool | None = None, options: Mapping[str, Any] | None = None, stage_name: str | None = None, volume_name: str | None = None, data_paths: list[list[str]] | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `idempotency_key` | `str \| None` |  | `None` |
| `cluster_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `db_name` | `str \| None` |  | `None` |
| `collection_name` | `str \| None` |  | `None` |
| `partition_name` | `str \| None` |  | `None` |
| `object_url` | `str \| None` |  | `None` |
| `object_urls` | `list[list[str]] \| None` |  | `None` |
| `access_key` | `str \| None` |  | `None` |
| `secret_key` | `str \| None` |  | `None` |
| `token` | `str \| None` |  | `None` |
| `inner_call` | `bool \| None` |  | `None` |
| `options` | `Mapping[str, Any] \| None` |  | `None` |
| `stage_name` | `str \| None` |  | `None` |
| `volume_name` | `str \| None` |  | `None` |
| `data_paths` | `list[list[str]] \| None` |  | `None` |

### `get_import_job_progress`\{#imports-get_import_job_progress}

Get Import Job Progress (POST /v2/vectordb/jobs/import/describe).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/vectordb/jobs/import/describe`

```python
get_import_job_progress(job_id: str, cluster_id: str | None = None, project_id: str | None = None, region_id: str | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `job_id` | `str` | Yes |  |
| `cluster_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |

### `list_imports`\{#imports-list_imports}

List Import Jobs (POST /v2/vectordb/jobs/import/list).

Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/vectordb/jobs/import/list`

```python
list_imports(cluster_id: str | None = None, project_id: str | None = None, region_id: str | None = None, db_name: str | None = None, current_page: int | None = None, page_size: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, return_raw: bool = False, timeout: float | tuple[float, float] | None = None) -> Any
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `db_name` | `str \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |

**Pagination:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`records`, count=`count`

**Iteration:** `iter_imports(...)` walks every page of this operation — see [`iter_imports`](#imports-iter_imports).

### `iter_imports`\{#imports-iter_imports}

Iterate all items from list_imports across pages.

```python
iter_imports(cluster_id: str | None = None, project_id: str | None = None, region_id: str | None = None, db_name: str | None = None, current_page: int | None = None, page_size: int | None = None, extra_query: Mapping[str, Any] | None = None, extra_body: Mapping[str, Any] | None = None, extra_headers: Mapping[str, str] | None = None, max_pages: int = 1000, timeout: float | tuple[float, float] | None = None) -> Iterator[dict[str, Any]]
```

| Parameter | Type | Required | Default |
| --- | --- | --- | --- |
| `cluster_id` | `str \| None` |  | `None` |
| `project_id` | `str \| None` |  | `None` |
| `region_id` | `str \| None` |  | `None` |
| `db_name` | `str \| None` |  | `None` |
| `current_page` | `int \| None` |  | `None` |
| `page_size` | `int \| None` |  | `None` |
