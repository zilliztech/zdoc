---
title: "cluster() | Cloud"
slug: /cloud-sdk/services/ray/cluster
sidebar_label: "cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "连接到 Ray 并在上下文退出时调用 stop() 的上下文管理器。 | Cloud"
sidebar_position: 434
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# cluster()

连接到 Ray 并在上下文退出时调用 stop() 的上下文管理器。

当完整的 Ray 阶段应在 ``with`` 块退出后立即终止远程配套集群（从而停止计费）时，请选择此项。若要在保留远程集群热状态的同时跨单元格进行交互式探索，请改用 ``connect()``。

## 请求语法\{#request-syntax}

```python
cluster(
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
) -> Iterator[ClientContext]
```

**参数:**

- **head_cu** (*int | None*) -

    分配给 Ray head 的计算单元数量。
- **worker_cu** (*int | None*) -

    Ray worker 的计算单元数。
- **worker_count** (*int | None*) -

    Ray 集群中的 worker 数量。
- **use_gpu** (*bool*) -

    `use_gpu` 参数。
- **rpc_timeout** (*float*) -

    应用于 gRPC 调用的超时时间，单位为秒。
- **max_transient_unavailable** (*int*) -

    等待集群时，对瞬态 `UNAVAILABLE` 错误的最大重试次数。
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    可选回调，用于接收每次 `PrepareStatus` 更新。
- **reconnect_grace_period** (*int | None*) -

    Ray Client 重连宽限期，以秒为单位。
- **force_rebuild** (*bool*) -

    是否强制重建计算集群。
- **target** (*str | None*) -

    显式提供的 gRPC 目标端点。
- **insecure** (*bool | None*) -

    是否使用不安全的明文 gRPC 通道。
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    额外的 gRPC 通道选项，以 `(name, value)` 对的形式提供。
- **root_certificates** (*bytes | None*) -

    验证 TLS 时使用的 PEM 编码根证书。
- **_metadata** (*Sequence[tuple[str, str]] | None*) -

    随 Ray Client 请求一同包含的额外 gRPC 元数据键/值对。
- **ray_init_kwargs** -

    转发给 `ray.init()` 的额外关键字参数。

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

*Iterator[ClientContext]*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    with client.ray.cluster(worker_cu=2, worker_count=2):
        result = client.ray.run(lambda: "hello from Ray", num_cpus=0)
```
