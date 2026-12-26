---
title: "connect() | Cloud"
slug: /cloud-sdk/services/spark/connect
sidebar_label: "connect()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过 ComputeProxy/Prepare 准备集群，并返回连接到该集群的 SparkSession。 | Cloud"
sidebar_position: 444
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# connect()

通过 ComputeProxy/Prepare 准备集群，并返回连接到该集群的 SparkSession。

若要在固定集群大小上运行，请传入 `executor_cu`（1、2、4 或 8）以及 `executor_count`。省略 `driver_cu` 时，其默认值为 `executor_cu`；省略这三个参数则使用服务默认值。退出 ``with client.spark.connect() as spark:`` 块只会关闭本地 Spark 会话，并保持热状态的远程集群继续运行。若要在退出时自动停止远程配套集群，请使用 ``client.spark.cluster()``。

## 请求语法\{#request-syntax}

```python
connect(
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
) -> SparkSession
```

**参数:**

- **driver_cu** (*int | None*) -

    分配给 Spark 驱动器的计算单元。
- **executor_cu** (*int | None*) -

    执行器计算单元（1、2、4 或 8），与 `executor_count` 一起用于选择固定集群大小。
- **executor_count** (*int | None*) -

    选择固定集群大小时使用的 Spark 执行器数量。
- **use_gpu** (*bool*) -

    `use_gpu` 参数。
- **rpc_timeout** (*float*) -

    gRPC 调用的时间限制（秒）。
- **max_transient_unavailable** (*int*) -

    等待集群时，对瞬时 `UNAVAILABLE` 错误的重试次数上限。
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    接收每次 `PrepareStatus` 更新的回调（如果提供）。
- **collect_row_limit** (*int | None*) -

    Spark DataFrame 操作可收集的行数上限。
- **enable_row_cap** (*bool*) -

    启用后，对从 Spark DataFrame 收集的行数强制执行客户端限制。
- **enable_progress** (*bool*) -

    控制是否显示 Spark 进度输出。
- **enable_cell_tags** (*bool*) -

    控制是否将单元格关联标签附加到 Spark 请求。
- **session_tags** (*Sequence[str]*) -

    要附加到 Spark 会话的额外标签。
- **max_retries** (*int | None*) -

    重试尝试次数的上限。
- **force_rebuild** (*bool*) -

    为 true 时，强制重新构建计算集群。
- **target** (*str | None*) -

    显式指定的 gRPC 目标端点。
- **insecure** (*bool | None*) -

    是否使用不安全的明文 gRPC 通道。
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    额外的 gRPC 通道选项，以 `(name, value)` 对的形式提供。
- **root_certificates** (*bytes | None*) -

    用于验证 TLS 的 PEM 编码根证书。
- **user_id** (*str | None*) -

    组织成员的用户 ID。
- **session_id** (*str | None*) -

    Spark Connect 会话的会话标识符。
- **params** (*Mapping[str, str] | None*) -

    应用于 Spark Connect 通道的额外参数。
- **frame_output** (*Callable[[Any], dict[str, Any]] | None*) -

    将 Spark DataFrame 结果转换为 dict 的可选回调。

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

*SparkSession*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    # Requires the [spark] extra: pip install "zilliz-sdk[spark]"
    spark = client.spark.connect(
        executor_cu=2,
        executor_count=2,
    )
    spark.read.parquet("volume://incoming/docs.parquet").show()
```
