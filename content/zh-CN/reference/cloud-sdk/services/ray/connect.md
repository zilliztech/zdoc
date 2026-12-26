---
title: "connect() | Cloud"
slug: /cloud-sdk/services/ray/connect
sidebar_label: "connect()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "使用 50ms 版本预检通过 ComputeProxy/Prepare 准备 Ray 集群，然后通过 ray.init() 建立连接。 | Cloud"
sidebar_position: 435
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# connect()

使用 50ms 版本预检通过 ComputeProxy/Prepare 准备 Ray 集群，然后通过 ray.init() 建立连接。

若要在固定集群大小上运行，请传入 worker_cu（1、2、4 或 8）以及 worker_count。如果未指定 head_cu，则默认为 worker_cu；省略这三个参数则使用服务默认值。退出 ``with client.ray.connect() as ray_ctx:`` 块只会断开本地 Ray Client 会话，并保持远程集群处于热状态。若要在退出时自动停止远程配套集群，请使用 ``client.ray.cluster()``。

## 请求语法\{#request-syntax}

```python
connect(
    head_cu: int | None = None,
    worker_cu: int | None = None,
    worker_count: int | None = None,
    use_gpu: bool = False,
    timeout: float = 900,
    poll_interval: float = 3,
    rpc_timeout: float = 30,
    max_transient_unavailable: int = 3,
    on_stage: Callable[[PrepareStatus], None] | None = None,
    reconnect_grace_period: int | None = None,
    force_rebuild: bool = False,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
    _metadata: Sequence[tuple[str, str]] | None = None,
    **ray_init_kwargs,
) -> ClientContext
```

**参数:**

- **head_cu** (*int | None*) -

    Ray 头节点的计算单元数量。
- **worker_cu** (*int | None*) -

    分配给 Ray 工作节点的计算单元。
- **worker_count** (*int | None*) -

    集群中 Ray 工作节点的数量。
- **use_gpu** (*bool*) -

    `use_gpu` 参数。
- **rpc_timeout** (*float*) -

    应用于 gRPC 请求的单次调用超时时间，单位为秒。
- **max_transient_unavailable** (*int*) -

    在等待集群时，临时 `UNAVAILABLE` 重试的最大次数。
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    可选回调函数，在每次阶段更新时接收一个 `PrepareStatus` 对象。
- **reconnect_grace_period** (*int | None*) -

    Ray Client 允许重新连接的宽限时间，单位为秒。
- **force_rebuild** (*bool*) -

    强制重建计算集群。
- **target** (*str | None*) -

    显式指定的要连接的 gRPC 目标端点。
- **insecure** (*bool | None*) -

    通过不安全的明文 gRPC 通道连接。
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    以 `(name, value)` 对形式提供的额外 gRPC 通道选项。
- **root_certificates** (*bytes | None*) -

    用于验证 TLS 连接的 PEM 编码根证书。
- **_metadata** (*Sequence[tuple[str, str]] | None*) -

    附加到 Ray Client 请求的额外 gRPC 元数据键/值对。
- **ray_init_kwargs** -

    建立 Ray Client 会话时转发给 `ray.init()` 的额外关键字参数。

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

*ClientContext*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    # Requires the [ray] extra: pip install "zilliz-sdk[ray]"
    result = client.ray.connect(
        worker_cu=2,
        worker_count=2,
    )
```
