---
title: "run_cells() | Cloud"
slug: /cloud-sdk/services/notebooks/run_cells
sidebar_label: "run_cells()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Submit a Notebook execution with optional runtime params and optionally poll to completion. | Cloud"
sidebar_position: 257
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# run_cells()

Submit a Notebook execution with optional runtime params and optionally poll to completion.

## Request syntax\{#request-syntax}

```python
run_cells(
    notebook_id: str,
    cell_ids: Sequence[str] | None = None,
    params: Mapping[str, str] | None = None,
    expected_edit_seq: int | None = None,
    request_id: str | None = None,
    poll_interval: float = 1,
    timeout: float | None = 300,
    wait: bool = True,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    request_timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Notebook.
- **cell_ids** (*Sequence[str] | None*) -

    Notebook cell IDs to execute, in order; omit to run all code cells.
- **params** (*Mapping[str, str] | None*) -

    Runtime parameters passed to the execution (string keys and values).
- **expected_edit_seq** (*int | None*) -

    Expected Notebook edit sequence for optimistic concurrency.
- **request_id** (*str | None*) -

    Idempotency request ID for the Notebook mutation.
- **wait** (*bool*) -

    Wait for the operation to reach a terminal state.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project.
- **region_id** (*str | None*) -

    Identifier of the cloud region (for example, `aws-us-west-2`).
- **request_timeout** (*float | tuple[float, float] | None*) -

    Per-request HTTP timeout in seconds; `None` uses the client default.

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

*dict[str, Any]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.run_cells(
        notebook_id="nb-xxxxxxxx",
        cell_ids=["00000000-0000-0000-0000-000000000001"],
        params={"env": "prod"},
        wait=True,
        poll_interval=1.0,
        timeout=300.0,
    )
```
