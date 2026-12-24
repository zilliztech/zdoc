---
title: "submit_pyspark() | Cloud"
slug: /cloud-sdk/services/spark/jobs/submit_pyspark
sidebar_label: "submit_pyspark()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Launch a PySpark batch job defined by a ``volume://<volume>/<path>.py`` URI or an artifact mapping. | Cloud"
sidebar_position: 473
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# submit_pyspark()

Launch a PySpark batch job defined by a ``volume://<volume>/<path>.py`` URI or an artifact mapping.

## Request syntax\{#request-syntax}

```python
submit_pyspark(
    artifact: str | Mapping[str, Any],
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **artifact** (*str | Mapping[str, Any]*) -

    **[REQUIRED]**

    Artifact for the Spark job, provided as a `volume://` URI or a mapping that specifies the artifact location.
- **project_id** (*str | None*) -

    Zilliz Cloud project identifier.
- **region_id** (*str | None*) -

    Cloud region identifier, such as `aws-us-west-2`.
- **kwargs** -

    Extra keyword arguments that pass through to the underlying client or operation.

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
    result = client.spark.jobs.submit_pyspark(
        "volume://incoming/jobs/example.py",
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        region_id="aws-us-west-2",
        input={"type": "volume", "volumeName": "incoming", "paths": ["datasets/base/"], "format": "parquet"},
        output={"type": "volume", "volumeName": "incoming", "path": "results/pyspark/", "format": "parquet", "writeMode": "ERROR_IF_EXISTS"},
    )
```
