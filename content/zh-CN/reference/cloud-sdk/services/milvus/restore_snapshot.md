---
title: "restore_snapshot() | Cloud"
slug: /cloud-sdk/services/milvus/restore_snapshot
sidebar_label: "restore_snapshot()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "恢复集合的快照，可选择等待恢复作业完成。 | Cloud"
sidebar_position: 309
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_snapshot()

恢复集合的快照，可选择等待恢复作业完成。

## 请求语法\{#request-syntax}

```python
restore_snapshot(
    source_collection_name: str,
    target_collection_name: str,
    snapshot_name: str,
    cluster_id: str | None = None,
    endpoint: str | None = None,
    db_name: str = '',
    source_db_name: str | None = None,
    target_db_name: str | None = None,
    wait: bool = True,
    poll_interval: float = 2,
    timeout: float | None = 600,
    token: str | None = None,
    on_demand: bool | None = None,
    allow_custom_endpoint: bool = False,
    extra_body: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, str] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    request_timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**参数:**

- **source_collection_name** (*str*) -

    **[REQUIRED]**

    快照恢复的源集合名称。
- **target_collection_name** (*str*) -

    **[REQUIRED]**

    恢复操作的目标集合名称。
- **snapshot_name** (*str*) -

    **[REQUIRED]**

    要恢复的快照名称。
- **cluster_id** (*str | None*) -

    用于恢复操作的集群标识符。
- **endpoint** (*str | None*) -

    Milvus 端点的 URL。
- **db_name** (*str*) -

    请求的数据库名称。
- **source_db_name** (*str | None*) -

    用于恢复的源数据库名称。
- **target_db_name** (*str | None*) -

    用于恢复的目标数据库名称。
- **wait** (*bool*) -

    是否等待操作达到终态后再返回。
- **token** (*str | None*) -

    用于 Milvus 身份验证的 Token 或 `user:password` 凭据；未提供时，SDK 会自动插入当前 API key。
- **on_demand** (*bool | None*) -

    是否以 On-Demand Kite 查询集群为目标；对于 `in07-` 集群 ID，该值会被自动推断。
- **allow_custom_endpoint** (*bool*) -

    是否允许显式提供标准 Zilliz Cloud 域名之外的 endpoint。
- **request_timeout** (*float | tuple[float, float] | None*) -

    应用于此单个请求的 HTTP 超时时间（秒）；当为 `None` 时，使用客户端默认值。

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

*dict[str, Any]*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.milvus.restore_snapshot(
        source_collection_name="my_collection",
        target_collection_name="restored_collection",
        snapshot_name="my_snapshot",
        cluster_id="in01-xxxxxxxxxxxxxxxxxxxx",
        wait=True,
    )
```
