---
title: "stop() | Cloud"
slug: /cloud-sdk/services/spark/stop
sidebar_label: "stop()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "立即停止远程配套 Spark 集群并关闭本地 SparkSession。 | Cloud"
sidebar_position: 446
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# stop()

立即停止远程配套 Spark 集群并关闭本地 SparkSession。

该调用是幂等的：如果没有正在运行的活动 Spark 配套集群，它返回 ``StopStatus(state="STOP_STATE_NOT_FOUND", stopped=False, ...)``。之后调用 ``connect()`` 会启动一个新集群，从而可按需选择新的 CU 大小。

## 请求语法\{#request-syntax}

```python
stop(
    interrupt: bool = True,
    rpc_timeout: float = 30,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
) -> StopStatus
```

**参数:**

- **interrupt** (*bool*) -

    停止或关闭会话时是否中断正在运行的 Spark 语句。
- **rpc_timeout** (*float*) -

    gRPC 调用的超时时间，以秒为单位。
- **target** (*str | None*) -

    用于该调用的显式 gRPC 目标端点。
- **insecure** (*bool | None*) -

    是否使用不安全的明文 gRPC 通道。
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    可选的额外 gRPC 通道选项，每个选项以 `(name, value)` 对的形式提供。
- **root_certificates** (*bytes | None*) -

    用于验证 TLS 连接的 PEM 编码根证书。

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

*StopStatus*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.spark.stop()
```
