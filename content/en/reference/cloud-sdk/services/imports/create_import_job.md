---
title: "create_import_job() | Cloud"
slug: /cloud-sdk/services/imports/create_import_job
sidebar_label: "create_import_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create Import Jobs (POST /v2/vectordb/jobs/import/create). | Cloud"
sidebar_position: 117
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_import_job()

Create Import Jobs (POST /v2/vectordb/jobs/import/create).

## Request syntax\{#request-syntax}

```python
create_import_job(
    idempotency_key: str | None = None,
    cluster_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    db_name: str | None = None,
    collection_name: str | None = None,
    partition_name: str | None = None,
    object_url: str | None = None,
    object_urls: list[list[str]] | None = None,
    access_key: str | None = None,
    secret_key: str | None = None,
    token: str | None = None,
    inner_call: bool | None = None,
    options: Mapping[str, Any] | None = None,
    stage_name: str | None = None,
    volume_name: str | None = None,
    data_paths: list[list[str]] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/vectordb/jobs/import/create`

**PARAMETERS:**

- **idempotency_key** (*str | None*) -
- **cluster_id** (*str | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **db_name** (*str | None*) -
- **collection_name** (*str | None*) -
- **partition_name** (*str | None*) -
- **object_url** (*str | None*) -
- **object_urls** (*list[list[str]] | None*) -
- **access_key** (*str | None*) -
- **secret_key** (*str | None*) -
- **token** (*str | None*) -
- **inner_call** (*bool | None*) -
- **options** (*Mapping[str, Any] | None*) -
- **stage_name** (*str | None*) -
- **volume_name** (*str | None*) -
- **data_paths** (*list[list[str]] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
