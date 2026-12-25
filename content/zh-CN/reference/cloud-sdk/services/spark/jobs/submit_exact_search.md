---
title: "submit_exact_search() | Cloud"
slug: /cloud-sdk/services/spark/jobs/submit_exact_search
sidebar_label: "submit_exact_search()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "提交一个用于暴力精确搜索的托管 Spark 作业。 | Cloud"
sidebar_position: 470
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# submit_exact_search()

提交一个用于暴力精确搜索的托管 Spark 作业。

## 请求语法\{#request-syntax}

```python
submit_exact_search(
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**参数:**

- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project.
- **region_id** (*str | None*) -

    Identifier of the cloud region (for example, `aws-us-west-2`).
- **kwargs** -

    Additional keyword arguments forwarded to the underlying client or operation.

**传输层参数:**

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

**返回类型:**

*Any*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.spark.jobs.submit_exact_search(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        region_id="aws-us-west-2",
        input={"type": "volume", "volumeName": "incoming", "paths": ["datasets/base/"], "format": "parquet", "primaryKeyField": "id", "vectorField": "vector"},
        output={"type": "volume", "volumeName": "incoming", "path": "results/exact-search/", "format": "parquet", "writeMode": "ERROR_IF_EXISTS"},
        query={"volumeName": "incoming", "paths": ["queries/"], "format": "parquet", "primaryKeyField": "id", "vectorField": "vector", "metric": "COSINE", "topK": 10},
    )
```
