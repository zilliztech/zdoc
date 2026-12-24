---
title: "patch_notebook() | Cloud"
slug: /cloud-sdk/services/notebooks/patch_notebook
sidebar_label: "patch_notebook()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Apply edits to Notebook cells under optimistic concurrency control (PATCH /v2/notebooks/\\{notebookId\\}). | Cloud"
sidebar_position: 250
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# patch_notebook()

Apply edits to Notebook cells under optimistic concurrency control (PATCH /v2/notebooks/\{notebookId\}).

## Request syntax\{#request-syntax}

```python
patch_notebook(
    notebook_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    request_id: str | None = None,
    expected_edit_seq: int | None = None,
    operations: list[Mapping[str, Any]] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `PATCH /v2/notebooks/{notebookId}`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    Notebook identifier targeted by the patch request.
- **project_id** (*str | None*) -

    Zilliz Cloud project identifier that scopes the request.
- **region_id** (*str | None*) -

    Cloud region identifier for the request, for example `aws-us-west-2`.
- **request_id** (*str | None*) -

    Idempotency request identifier for the Notebook mutation call.
- **expected_edit_seq** (*int | None*) -

    Edit sequence number the Notebook is expected to have for optimistic concurrency.
- **operations** (*list[Mapping[str, Any]] | None*) -

    List of cell-level patch operations to apply to the Notebook.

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
    result = client.notebooks.patch_notebook(
        notebook_id="nb-xxxxxxxx",
        operations=[{"op": "UPDATE", "cellId": "00000000-0000-0000-0000-000000000001", "source": "print('updated')"}],
        expected_edit_seq=1,
    )
```
