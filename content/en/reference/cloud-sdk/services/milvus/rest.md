---
title: "rest() | Cloud"
slug: /cloud-sdk/services/milvus/rest
sidebar_label: "rest()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Return a pymilvus-free Milvus v2 REST client bound to a cluster, endpoint, or project Kite. | Cloud"
sidebar_position: 307
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# rest()

Return a pymilvus-free Milvus v2 REST client bound to a cluster, endpoint, or project Kite.

## Request syntax\{#request-syntax}

```python
rest(
    cluster_id: str | None = None,
    endpoint: str | None = None,
    db_name: str = '',
    token: str | None = None,
    timeout: float | tuple[float, float] | None = None,
    on_demand: bool | None = None,
    allow_custom_endpoint: bool = False,
) -> MilvusRestClient
```

**PARAMETERS:**

- **cluster_id** (*str | None*) -

    Identifier of the cluster that the REST client binds to.
- **endpoint** (*str | None*) -

    Milvus endpoint URL used by the client.
- **db_name** (*str*) -

    Name of the database used by the REST client.
- **token** (*str | None*) -

    Authentication token or `user:password` credential for Milvus; when omitted, the SDK injects the current API key.
- **on_demand** (*bool | None*) -

    Targets an On-Demand Kite query cluster; the value is inferred for cluster IDs with an `in07-` prefix.
- **allow_custom_endpoint** (*bool*) -

    Permits using an explicitly provided endpoint that is outside the standard Zilliz Cloud domains.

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

*MilvusRestClient*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    rest = client.milvus.rest(
        "in01-xxxxxxxxxxxxxxxxxxxx",
        db_name="analytics",
    )
    hits = rest.vectors.search(
        collection_name="documents",
        data=[[0.1, 0.2, 0.3, 0.4]],
        limit=5,
        output_fields=["text"],
    )
    print(hits)
```
