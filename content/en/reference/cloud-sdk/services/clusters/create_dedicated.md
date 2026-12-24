---
title: "create_dedicated() | Cloud"
slug: /cloud-sdk/services/clusters/create_dedicated
sidebar_label: "create_dedicated()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a dedicated cluster via `POST /v2/clusters/createDedicated`. | Cloud"
sidebar_position: 69
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_dedicated()

Create a dedicated cluster via `POST /v2/clusters/createDedicated`.

## Request syntax\{#request-syntax}

```python
create_dedicated(
    cluster_name: str,
    project_id: str,
    cu_type: str,
    region_id: str | None = None,
    description: str | None = None,
    plan: str | None = None,
    cu_size: int | None = None,
    replica: int | None = None,
    autoscaling: Mapping[str, Any] | None = None,
    labels: Mapping[str, Any] | None = None,
    bucket_info: Mapping[str, Any] | None = None,
    key_identifier: str | None = None,
    version: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/createDedicated`

**PARAMETERS:**

- **cluster_name** (*str*) -

    **[REQUIRED]**

    The name of the cluster to create.
- **project_id** (*str*) -

    **[REQUIRED]**

    The Zilliz Cloud project identifier used when creating the cluster.
- **cu_type** (*str*) -

    **[REQUIRED]**

    The compute unit (CU) type to use for the cluster.
- **region_id** (*str | None*) -

    The identifier of the cloud region, such as `aws-us-west-2`.
- **description** (*str | None*) -

    An optional description for the cluster.
- **plan** (*str | None*) -

    The subscription plan associated with the project.
- **cu_size** (*int | None*) -

    The compute unit (CU) size for the cluster.
- **replica** (*int | None*) -

    Number of replicas configured for the cluster.
- **autoscaling** (*Mapping[str, Any] | None*) -

    Autoscaling settings applied to the cluster.
- **labels** (*Mapping[str, Any] | None*) -

    The labels to apply to the cluster.
- **bucket_info** (*Mapping[str, Any] | None*) -

    Configuration for a custom bucket.
- **key_identifier** (*str | None*) -

    The identifier of the Cloud KMS key.
- **version** (*Mapping[str, Any] | None*) -

    Version selection or related version metadata for the cluster.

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
    result = client.clusters.create_dedicated(
        cluster_name="my-cluster",
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        cu_type="Performance-optimized",
        region_id="aws-us-west-2",
        plan="Standard",
        cu_size=8,
        replica=1,
    )
```
