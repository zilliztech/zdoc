---
title: "stream_pipeline_run() | Cloud"
slug: /cloud-sdk/services/pipelines/stream_pipeline_run
sidebar_label: "stream_pipeline_run()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "使用服务器发送事件（Server-Sent Events）流式获取 Pipeline 运行的实时单元格输出增量和状态转换（GET /v2/pipelines/\\{pipelineId\\}/runs/\\{runId\\}/stream）。 | Cloud"
sidebar_position: 300
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# stream_pipeline_run()

使用服务器发送事件（Server-Sent Events）流式获取 Pipeline 运行的实时单元格输出增量和状态转换（GET /v2/pipelines/\{pipelineId\}/runs/\{runId\}/stream）。

## 请求语法\{#request-syntax}

```python
stream_pipeline_run(
    pipeline_id: str,
    run_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    after_seq: int | None = None,
    last_event_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API 操作: `GET /v2/pipelines/{pipelineId}/runs/{runId}/stream`

**参数:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**

    与正在流式传输的运行关联的 Pipeline 标识符。
- **run_id** (*str*) -

    **[REQUIRED]**

    正在流式传输其实时单元格输出的 Pipeline 运行的标识符。
- **project_id** (*str | None*) -

    用于此流的 Zilliz Cloud 项目的标识符。
- **region_id** (*str | None*) -

    云区域标识符，例如 `aws-us-west-2`。
- **after_seq** (*int | None*) -

    从此序列号之后恢复 SSE 流。
- **last_event_id** (*str | None*) -

    从此事件 ID 之后恢复 SSE 流。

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
    for event in client.pipelines.stream_pipeline_run(
        pipeline_id="pl-xxxxxxxx",
        run_id="run-xxxxxxxx",
    ):
        print(event)
```
