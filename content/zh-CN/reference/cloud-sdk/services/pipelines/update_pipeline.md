---
title: "update_pipeline() | Cloud"
slug: /cloud-sdk/services/pipelines/update_pipeline
sidebar_label: "update_pipeline()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过 `PATCH /v2/pipelines/{pipelineId}` 修改已发布的 Pipeline。 | Cloud"
sidebar_position: 303
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_pipeline()

通过 `PATCH /v2/pipelines/{pipelineId}` 修改已发布的 Pipeline。

## 请求语法\{#request-syntax}

```python
update_pipeline(
    pipeline_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    name: str | None = None,
    description: str | None = None,
    notebook_version_id: str | None = None,
    run_as_principal_id: str | None = None,
    general_spec_id: str | None = None,
    clear_general_spec: bool | None = None,
    default_params: Mapping[str, Any] | None = None,
    max_concurrent_runs: int | None = None,
    queue_enabled: bool | None = None,
    max_queue_size: int | None = None,
    run_timeout_minutes: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API 操作: `PATCH /v2/pipelines/{pipelineId}`

**参数:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**

    要更新的 Pipeline 的 ID。
- **project_id** (*str | None*) -

    Zilliz Cloud 项目 ID。
- **region_id** (*str | None*) -

    云区域的 ID，例如 `aws-us-west-2`。
- **name** (*str | None*) -

    Pipeline 的替换名称。
- **description** (*str | None*) -

    Pipeline 的可选描述。
- **notebook_version_id** (*str | None*) -

    不可变的 HISTORY Notebook 版本的 ID。
- **run_as_principal_id** (*str | None*) -

    用作 Pipeline 运行执行身份的主体 ID。
- **general_spec_id** (*str | None*) -

    分配给 Pipeline 的通用计算规格的标识符。
- **clear_general_spec** (*bool | None*) -

    当为 true 时，移除分配给 Pipeline 的通用计算规格。
- **default_params** (*Mapping[str, Any] | None*) -

    默认应用于 Pipeline 运行的运行时参数。
- **max_concurrent_runs** (*int | None*) -

    可同时运行的 Pipeline 运行数量上限。
- **queue_enabled** (*bool | None*) -

    达到并发上限后，是否将 Pipeline 运行加入队列。
- **max_queue_size** (*int | None*) -

    队列中可等待的 Pipeline 运行数量的上限。
- **run_timeout_minutes** (*int | None*) -

    Pipeline 运行的时间限制，以分钟为单位（1 至 1440）。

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
    result = client.pipelines.update_pipeline(
        pipeline_id="pl-xxxxxxxx",
        name="my-pipeline",
        notebook_version_id="nbv-xxxxxxxx",
        run_timeout_minutes=60,
    )
```
