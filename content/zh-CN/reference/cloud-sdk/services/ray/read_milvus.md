---
title: "read_milvus() | Cloud"
slug: /cloud-sdk/services/ray/read_milvus
sidebar_label: "read_milvus()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "读取指定名称的快照，并在已连接的 Ray 集群上运行 ``transform(dataset)``。 | Cloud"
sidebar_position: 498
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# read_milvus()

读取指定名称的快照，并在已连接的 Ray 集群上运行 ``transform(dataset)``。

服务使用您当前的权限和已连接集群的读取授权来解析快照。集群使用其工作负载身份读取解析后的文件。请返回一个小的、可序列化的结果，例如计数或样本。

包含 ``ARRAY<STRUCT>``（``struct_array_fields``）的集合目前不受支持。

## 请求语法\{#request-syntax}

```python
read_milvus(
    instance_id: str,
    collection_name: str,
    snapshot_name: str,
    transform: Callable[[Dataset], _R],
    db_name: str = 'default',
    columns: list[str] | None = None,
    filter: str | None = None,
) -> _R
```

**参数:**

- **instance_id** (*str*) -

    **[REQUIRED]**

    `instance_id` 参数。
- **collection_name** (*str*) -

    **[REQUIRED]**

    集合名称。
- **snapshot_name** (*str*) -

    **[REQUIRED]**

    快照名称。
- **transform** (*Callable[[Dataset], _R]*) -

    **[REQUIRED]**

    `transform` 参数。
- **db_name** (*str*) -

    数据库名称。
- **columns** (*list[str] | None*) -

    `columns` 参数。
- **filter** (*str | None*) -

    标量布尔过滤表达式。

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

*_R*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.ray.read_milvus(
        instance_id="",
        collection_name="my_collection",
        snapshot_name="my_snapshot",
        transform=None,
    )
```
