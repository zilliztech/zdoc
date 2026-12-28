---
title: "cluster() | Cloud"
slug: /cloud-sdk/services/spark/cluster
sidebar_label: "cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "上下文管理器，提供已连接的 SparkSession，并在离开代码块时调用 stop()。 | Cloud"
sidebar_position: 443
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# cluster()

上下文管理器，提供已连接的 SparkSession，并在离开代码块时调用 stop()。

当完整的 Spark 阶段应在 `with` 块退出时立即终止远程伴生集群（从而停止计费）时，请使用此上下文管理器；若要进行交互式探索并在跨单元格时保持热远程集群存活，请改用 `connect()`。

## 请求语法\{#request-syntax}

```python
cluster(
    driver_cu: int | None = None,
    executor_cu: int | None = None,
    executor_count: int | None = None,
    use_gpu: bool = False,
    timeout: float = 900,
    poll_interval: float = 3,
    rpc_timeout: float = 30,
    max_transient_unavailable: int = 3,
    on_stage: Callable[[PrepareStatus], None] | None = None,
    collect_row_limit: int | None = 100000,
    enable_row_cap: bool = True,
    enable_progress: bool = True,
    enable_cell_tags: bool = True,
    session_tags: Sequence[str] = (),
    max_retries: int | None = None,
    force_rebuild: bool = False,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
    user_id: str | None = None,
    session_id: str | None = None,
    params: Mapping[str, str] | None = None,
    frame_output: Callable[[Any], dict[str, Any]] | None = None,
    interrupt: bool = True,
) -> Iterator[SparkSession]
```

**参数:**

- **driver_cu** (*int | None*) -

    分配给 Spark driver 的计算单元。
- **executor_cu** (*int | None*) -

    分配给每个 Spark executor 的计算单元。
- **executor_count** (*int | None*) -

    集群使用的 Spark executor 数量。
- **use_gpu** (*bool*) -

    `use_gpu` 参数。
- **rpc_timeout** (*float*) -

    应用于每个 gRPC 调用的超时时间（秒）。
- **max_transient_unavailable** (*int*) -

    在等待集群时，针对暂时性 `UNAVAILABLE` 错误的最大重试次数。
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    可选回调，接收每次 `PrepareStatus` 更新。
- **collect_row_limit** (*int | None*) -

    限制 Spark DataFrame 操作可收集的行数上限。
- **enable_row_cap** (*bool*) -

    是否强制执行客户端对已收集行数的上限限制。
- **enable_progress** (*bool*) -

    控制是否显示 Spark 进度输出。
- **enable_cell_tags** (*bool*) -

    控制 Spark 请求是否携带单元关联标签。
- **session_tags** (*Sequence[str]*) -

    附加到 Spark 会话的额外标签。
- **max_retries** (*int | None*) -

    最大重试次数。
- **force_rebuild** (*bool*) -

    强制重建计算集群。
- **target** (*str | None*) -

    连接的显式 gRPC 目标端点。
- **insecure** (*bool | None*) -

    是否通过不安全的明文 gRPC 通道进行连接。
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    以 `(name, value)` 对形式提供的额外 gRPC 通道选项。
- **root_certificates** (*bytes | None*) -

    用于验证 TLS 的 PEM 编码根证书。
- **user_id** (*str | None*) -

    组织成员的用户 ID。
- **session_id** (*str | None*) -

    要使用的 Spark Connect 会话的标识符。
- **params** (*Mapping[str, str] | None*) -

    Spark Connect 通道的附加参数。
- **frame_output** (*Callable[[Any], dict[str, Any]] | None*) -

    可选的可调用对象，用于将 Spark DataFrame 结果转换为字典。
- **interrupt** (*bool*) -

    会话停止或关闭时是否中断正在运行的 Spark 语句。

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

*Iterator[SparkSession]*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    with client.spark.cluster(executor_cu=2, executor_count=2) as spark:
        spark.read.parquet("volume://incoming/docs.parquet").show()
```
