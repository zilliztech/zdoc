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

    Idempotency key for the request.
- **cluster_id** (*str | None*) -

    Identifier of the cluster.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project.
- **region_id** (*str | None*) -

    Identifier of the cloud region (for example, `aws-us-west-2`).
- **db_name** (*str | None*) -

    Name of the database.
- **collection_name** (*str | None*) -

    Name of the collection.
- **partition_name** (*str | None*) -

    Name of the partition.
- **object_url** (*str | None*) -

    URL of the object to import.
- **object_urls** (*list[list[str]] | None*) -

    List of object URL groups to import.
- **access_key** (*str | None*) -

    Access key used to access the source objects.
- **secret_key** (*str | None*) -

    Secret key used to access the source objects.
- **token** (*str | None*) -

    Session token used to access the source objects.
- **inner_call** (*bool | None*) -

    Whether the request is an internal service call.
- **options** (*Mapping[str, Any] | None*) -

    Additional import options.
- **stage_name** (*str | None*) -

    Name of the import stage.
- **volume_name** (*str | None*) -

    Name of the volume.
- **data_paths** (*list[list[str]] | None*) -

    Paths of data files to import from the stage or Volume.

**TRANSPORT PARAMETERS:**

Transport keyword arguments are omitted from the parameter list above; the method signature shows which ones the method accepts.

- **extra_query** (*Mapping[str, Any] | None*) -

    Additional query-string parameters merged into the request query. For region-plane operations, values that conflict with the client's `project_id` or `region_id` raise `ContextMismatchError`.
- **extra_body** (*Mapping[str, Any] | None*) -

    Additional JSON body fields merged into the request body on operations that send a body.
- **extra_headers** (*Mapping[str, str] | None*) -

    Additional HTTP headers merged into the request headers.
- **return_raw** (*bool*) -

    Return the full response envelope (`code` and `data`) instead of the unwrapped `data` payload. Not accepted by `iter_*` helpers.
- **timeout** (*float | tuple[float, float] | None*) -

    Request timeout in seconds (`(connect, read)` tuple or a single value); on connect helpers it is passed to the underlying client. `None` uses the client default (`(10.0, 60.0)` for HTTP; SSE requests default to `(10.0, 310.0)`). On polling helpers that also accept `poll_interval`, `timeout` bounds the overall wait and `request_timeout` bounds each HTTP request.
- **max_pages** (*int*) -

    Maximum number of pages walked by `iter_*` helpers.
- **poll_interval** (*float*) -

    Delay in seconds between status polls on helpers that wait for a terminal state.
- **stream** (*bool*) -

    Request a streaming response on streaming methods.

HTTP `GET` requests are retried up to 3 attempts with exponential backoff (`0.5s`, `1.0s`) on timeouts, connection errors, and HTTP `500`/`502`/`503`/`504`; other methods are not retried automatically.

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.imports.create_import_job()
```
