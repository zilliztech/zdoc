---
title: "clone() | Cloud"
slug: /cloud-sdk/services/notebooks/clone
sidebar_label: "clone()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a new Notebook by copying the cells, compute specification, and default environment from an existing Notebook. | Cloud"
sidebar_position: 177
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# clone()

Create a new Notebook by copying the cells, compute specification, and default environment from an existing Notebook.

By default, the cloned Notebook remains in the source Notebook's folder: omit ``folder_id`` and leave ``to_root=False``.
To place the clone in the project root instead, set ``to_root=True`` or pass ``folder_id=""``.

## Request syntax\{#request-syntax}

```python
clone(
    notebook_id: str,
    name: str,
    folder_id: str | None = None,
    to_root: bool = False,
    version_id: str | None = None,
    request_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    Identifier of the source Notebook to clone.
- **name** (*str*) -

    **[REQUIRED]**

    Name of the new Notebook created by the clone.
- **folder_id** (*str | None*) -

    ID of the destination Notebook folder for the clone; an empty string selects the project root where supported.
- **to_root** (*bool*) -

    When set, place the clone in the project root rather than preserving the source folder.
- **version_id** (*str | None*) -

    Version identifier for the Notebook.
- **request_id** (*str | None*) -

    Request ID used to make the Notebook mutation idempotent.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project for the Notebook clone operation.
- **region_id** (*str | None*) -

    Cloud region identifier, such as `aws-us-west-2`.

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
    result = client.notebooks.clone(
        notebook_id="nb-xxxxxxxx",
        name="my-resource",
    )
```
