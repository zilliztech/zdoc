---
title: "add_cell() | Cloud"
slug: /cloud-sdk/services/notebooks/add_cell
sidebar_label: "add_cell()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Insert a single cell into a Notebook via PATCH and return the created cellId (1-based position). | Cloud"
sidebar_position: 175
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# add_cell()

Insert a single cell into a Notebook via PATCH and return the created cellId (1-based position).

## Request syntax\{#request-syntax}

```python
add_cell(
    notebook_id: str,
    code: str,
    cell_type: str | int = 'code',
    name: str | None = None,
    position: int | None = None,
    expected_edit_seq: int | None = None,
    request_id: str | None = None,
    cell_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
    **kwargs,
) -> str
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Notebook.
- **code** (*str*) -

    **[REQUIRED]**

    Cell source code.
- **cell_type** (*str | int*) -

    Cell type: `code`/`1` for code or `markdown`/`2` for Markdown.
- **name** (*str | None*) -

    Optional cell name.
- **position** (*int | None*) -

    1-based position within the Notebook.
- **expected_edit_seq** (*int | None*) -

    Expected Notebook edit sequence for optimistic concurrency.
- **request_id** (*str | None*) -

    Idempotency request ID for the Notebook mutation.
- **cell_id** (*str | None*) -

    Identifier of the Notebook cell as a UUID string.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project.
- **region_id** (*str | None*) -

    Identifier of the cloud region (for example, `aws-us-west-2`).
- **kwargs** -

    Additional keyword arguments forwarded to the underlying client or operation.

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

*str*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.add_cell(
        notebook_id="nb-xxxxxxxx",
        code="print('hello from the SDK')",
    )
```
