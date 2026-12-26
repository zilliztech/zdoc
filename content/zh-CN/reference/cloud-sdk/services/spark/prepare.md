---
title: "prepare() | Cloud"
slug: /cloud-sdk/services/spark/prepare
sidebar_label: "prepare()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "调用 ComputeProxy/Prepare(ENGINE_SPARK)，持续轮询直到 READY 或请求失败。 | Cloud"
sidebar_position: 445
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# prepare()

调用 ComputeProxy/Prepare(ENGINE_SPARK)，持续轮询直到 READY 或请求失败。

## 请求语法\{#request-syntax}

```python
prepare(
    driver_cu: int | None = None,
    executor_cu: int | None = None,
    executor_count: int | None = None,
    use_gpu: bool = False,
    client_engine_version: str | None = None,
    wait: bool = True,
    timeout: float = 900,
    poll_interval: float = 3,
    rpc_timeout: float = 30,
    max_transient_unavailable: int = 3,
    on_stage: Callable[[PrepareStatus], None] | None = None,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
) -> PrepareStatus
```

**参数:**

- **driver_cu** (*int | None*) -

    分配给 driver 的计算单元。
- **executor_cu** (*int | None*) -

    分配给 Spark executor 的计算单元。
- **executor_count** (*int | None*) -

    要使用的 Spark executor 数量。
- **use_gpu** (*bool*) -

    `use_gpu` 参数。
- **client_engine_version** (*str | None*) -

    用于兼容性预检的客户端引擎版本。
- **wait** (*bool*) -

    等待操作达到终止状态。
- **rpc_timeout** (*float*) -

    应用于 gRPC 调用的超时时间（以秒为单位）。
- **max_transient_unavailable** (*int*) -

    等待集群时，针对暂时性 `UNAVAILABLE` 错误的最大重试次数。
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    可选回调，用于接收每次 `PrepareStatus` 更新。
- **target** (*str | None*) -

    gRPC 连接的显式端点目标。
- **insecure** (*bool | None*) -

    启用时使用明文（不安全）gRPC 通道。
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    以 `(name, value)` 对形式提供的额外 gRPC 通道选项。
- **root_certificates** (*bytes | None*) -

    用于验证 TLS 的 PEM 编码根证书。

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

*PrepareStatus*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.spark.prepare(
        executor_cu=2,
        executor_count=2,
    )
```
