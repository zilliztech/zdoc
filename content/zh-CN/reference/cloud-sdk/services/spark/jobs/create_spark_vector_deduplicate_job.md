---
title: "create_spark_vector_deduplicate_job() | Cloud"
slug: /cloud-sdk/services/spark/jobs/create_spark_vector_deduplicate_job
sidebar_label: "create_spark_vector_deduplicate_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过向 `/v2/projects/{projectId}/jobs/dedup/vector` 发送 `POST` 请求来创建 Spark 向量去重任务。 | Cloud"
sidebar_position: 458
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_spark_vector_deduplicate_job()

通过向 `/v2/projects/{projectId}/jobs/dedup/vector` 发送 `POST` 请求来创建 Spark 向量去重任务。

## 请求语法\{#request-syntax}

```python
create_spark_vector_deduplicate_job(
    project_id: str,
    idempotency_key: str | None = None,
    description: str | None = None,
    region_id: str | None = None,
    input: Mapping[str, Any] | None = None,
    output: Mapping[str, Any] | None = None,
    resource_size: str | None = None,
    timeout_seconds: int | None = None,
    primary_key_field: str | None = None,
    vector_field: str | None = None,
    keep_by: str | None = None,
    metric: str | None = None,
    similarity_threshold: float | None = None,
    output_mode: str | None = None,
    target_dedup_rate: float | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** 同一操作见 RESTful API 参考： [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/dedup/vector`

**参数:**

- **project_id** (*str*) -

    **[REQUIRED]**

    要在其中创建该作业的 Zilliz Cloud 项目的标识符。
- **idempotency_key** (*str | None*) -

    用于使请求具备幂等性的键。
- **description** (*str | None*) -

    要与该资源关联的可选描述。
- **region_id** (*str | None*) -

    云区域标识符，例如 `aws-us-west-2`。
- **input** (*Mapping[str, Any] | None*) -

    对该作业输入数据资源的引用。
- **output** (*Mapping[str, Any] | None*) -

    对该作业输出数据资源的引用。
- **resource_size** (*str | None*) -

    分配给该作业的资源规模。
- **timeout_seconds** (*int | None*) -

    作业的超时值，单位为秒。
- **primary_key_field** (*str | None*) -

    去重作业使用的主键字段名称。
- **vector_field** (*str | None*) -

    要进行去重的向量字段名称。
- **keep_by** (*str | None*) -

    确定保留哪条重复记录，表示为 `<column>:min` 或 `<column>:max`。
- **metric** (*str | None*) -

    要应用的度量类型，指定为 `L2` 或 `COSINE`。
- **similarity_threshold** (*float | None*) -

    向量去重期间应用的相似度阈值。
- **output_mode** (*str | None*) -

    向量去重的输出模式，可以是 `map` 或 `deduped_rows`。
- **target_dedup_rate** (*float | None*) -

    向量去重作业的目标去重率。

**传输层参数:**

传输关键字参数未在上方参数列表中列出；方法签名显示了该方法接受哪些参数。

- **extra_query** (*Mapping[str, Any] | None*) -

    合并到请求查询中的额外查询字符串参数。对于区域平面操作，与客户端的 `project_id` 或 `region_id` 冲突的值会引发 `ContextMismatchError`。
- **extra_body** (*Mapping[str, Any] | None*) -

    在发送请求体的操作中，合并到请求体中的额外 JSON 体字段。
- **extra_headers** (*Mapping[str, str] | None*) -

    合并到请求头中的额外 HTTP 头。
- **return_raw** (*bool*) -

    返回完整响应信封（`code` 和 `data`），而不是解包后的 `data` 负载。`iter_*` 辅助方法不接受此参数。
- **timeout** (*float | tuple[float, float] | None*) -

    请求超时时间（秒）（`(connect, read)` 元组或单个值）；在连接辅助方法上，它会传递给底层客户端。`None` 使用客户端默认值（HTTP 为 `(10.0, 60.0)`；SSE 请求默认为 `(10.0, 310.0)`）。在同样接受 `poll_interval` 的轮询辅助方法上，`timeout` 限制总等待时间，而 `request_timeout` 限制每个 HTTP 请求。
- **max_pages** (*int*) -

    `iter_*` 辅助方法遍历的最大页数。
- **poll_interval** (*float*) -

    在等待终止状态的辅助方法上，状态轮询之间的延迟秒数。
- **stream** (*bool*) -

    在流式方法上请求流式响应。

HTTP `GET` 请求在超时、连接错误以及 HTTP `500`/`502`/`503`/`504` 时最多重试 3 次，采用指数退避（`0.5s`、`1.0s`）；其他方法不会自动重试。

**返回类型:**

*Any*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.spark.jobs.create_spark_vector_deduplicate_job(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        input={"type": "volume", "volumeName": "incoming", "paths": ["datasets/base/"], "format": "parquet"},
        output={"type": "volume", "volumeName": "incoming", "path": "results/dedup-vector/", "format": "parquet", "writeMode": "ERROR_IF_EXISTS"},
        primary_key_field="id",
        vector_field="vector",
        keep_by="createdAt:max",
        metric="COSINE",
        similarity_threshold=0.9,
    )
```
