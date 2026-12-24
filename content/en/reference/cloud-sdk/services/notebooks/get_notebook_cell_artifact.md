---
title: "get_notebook_cell_artifact() | Cloud"
slug: /cloud-sdk/services/notebooks/get_notebook_cell_artifact
sidebar_label: "get_notebook_cell_artifact()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Stream a binary artifact produced by a Notebook execution cell through `GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellId}/artifacts/{artifactId}`. | Cloud"
sidebar_position: 194
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_notebook_cell_artifact()

Stream a binary artifact produced by a Notebook execution cell through `GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellId}/artifacts/{artifactId}`.

## Request syntax\{#request-syntax}

```python
get_notebook_cell_artifact(
    notebook_id: str,
    execution_id: str,
    cell_id: str,
    artifact_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    byte_start: int | None = None,
    byte_end: int | None = None,
    if_none_match: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellId}/artifacts/{artifactId}`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Notebook that contains the artifact.
- **execution_id** (*str*) -

    **[REQUIRED]**

    ID of the Notebook or Pipeline execution.
- **cell_id** (*str*) -

    **[REQUIRED]**

    Notebook cell identifier, provided as a UUID string.
- **artifact_id** (*str*) -

    **[REQUIRED]**

    Identifier of the cell artifact to stream.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project for the request.
- **region_id** (*str | None*) -

    Identifier of the cloud region, such as `aws-us-west-2`.
- **byte_start** (*int | None*) -

    Byte offset at which a partial artifact download starts.
- **byte_end** (*int | None*) -

    Exclusive end byte offset for a partial artifact download.
- **if_none_match** (*str | None*) -

    ETag value used to make the artifact download conditional.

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
    result = client.notebooks.get_notebook_cell_artifact(
        notebook_id="nb-xxxxxxxx",
        execution_id="nbe-xxxxxxxx",
        cell_id="00000000-0000-0000-0000-000000000001",
        artifact_id="artifact-xxxxxxxx",
    )
```
