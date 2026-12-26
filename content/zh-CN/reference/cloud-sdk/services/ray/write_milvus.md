---
title: "write_milvus() | Cloud"
slug: /cloud-sdk/services/ray/write_milvus
sidebar_label: "write_milvus()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "将 Ray Data 数据集写入托管的 Dedicated 或 Kite 集合。 | Cloud"
sidebar_position: 501
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# write_milvus()

将 Ray Data 数据集写入托管的 Dedicated 或 Kite 集合。

集群会调用无参数的数据集工厂。省略 schema 以追加到现有集合，或提供序列化的 Milvus CollectionSchema 字节来恢复新集合。写入通过服务快照和 Milvus 批量导入执行，该方式适用于批量加载，而不是高频小批量流式写入。

数据集列名和 Arrow 类型必须与目标集合 schema 匹配。稠密浮点向量列必须使用 Arrow ``float32`` 元素（例如 ``pyarrow.FixedSizeListArray`` 或 ``pyarrow.list_(pyarrow.float32(), dim)``）；通过 ``ray.data.from_items`` 创建的 Python ``float`` 列表默认是 ``double``，会被拒绝，而不会进行隐式收窄。

超时以秒为单位覆盖该操作。已超时的提交仍可能完成。重试前请检查 Milvus 作业。结果会报告作业、行数和清理状态。

## 请求语法\{#request-syntax}

```python
write_milvus(
    instance_id: str,
    collection_name: str,
    dataset: Callable[[], Dataset],
    db_name: str = 'default',
    schema: bytes | None = None,
    timeout: float = 1800,
) -> dict[str, Any]
```

**参数:**

- **instance_id** (*str*) -

    **[REQUIRED]**

    `instance_id` 参数。
- **collection_name** (*str*) -

    **[REQUIRED]**

    集合的名称。
- **dataset** (*Callable[[], Dataset]*) -

    **[REQUIRED]**

    `dataset` 参数。
- **db_name** (*str*) -

    数据库的名称。
- **schema** (*bytes | None*) -

    用于创建集合的完整集合 schema。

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
    result = client.ray.write_milvus(
        instance_id="",
        collection_name="my_collection",
        dataset=None,
    )
```
