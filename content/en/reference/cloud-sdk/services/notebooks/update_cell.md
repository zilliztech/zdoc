---
title: "update_cell() | Cloud"
slug: /cloud-sdk/services/notebooks/update_cell
sidebar_label: "update_cell()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Modify an existing Notebook cell's source and, optionally, its type or name with a PATCH request. | Cloud"
sidebar_position: 264
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_cell()

Modify an existing Notebook cell's source and, optionally, its type or name with a PATCH request.

## Request syntax\{#request-syntax}

```python
update_cell(
    notebook_id: str,
    cell_id: str,
    code: str,
    cell_type: str | int | None = None,
    name: str | None = None,
    expected_content_version: int | None = None,
    expected_edit_seq: int | None = None,
    request_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    ID of the Notebook whose cell is being updated.
- **cell_id** (*str*) -

    **[REQUIRED]**

    UUID string that identifies the Notebook cell.
- **code** (*str*) -

    **[REQUIRED]**

    Source code for the cell.
- **cell_type** (*str | int | None*) -

    Type of the cell: `code` or `1` for code cells, and `markdown` or `2` for Markdown cells.
- **name** (*str | None*) -

    Name to assign to the cell, if provided.
- **expected_content_version** (*int | None*) -

    Cell content version the caller expects, used for optimistic concurrency.
- **expected_edit_seq** (*int | None*) -

    Notebook edit sequence the caller expects, used for optimistic concurrency.
- **request_id** (*str | None*) -

    Idempotency key that identifies this Notebook mutation request.
- **project_id** (*str | None*) -

    Zilliz Cloud project identifier that scopes the operation.
- **region_id** (*str | None*) -

    Cloud region identifier, such as `aws-us-west-2`.
- **kwargs** -

    Extra keyword arguments passed through to the underlying client or operation.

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
    result = client.notebooks.update_cell(
        notebook_id="nb-xxxxxxxx",
        cell_id="00000000-0000-0000-0000-000000000001",
        code="print('updated')",
    )
```
