---
title: "hybrid_search() | Cloud"
slug: /cloud-sdk/services/milvus/vectors/hybrid_search
sidebar_label: "hybrid_search()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "在多个向量字段上运行混合搜索，然后对结果进行重排序。 | Cloud"
sidebar_position: 378
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# hybrid_search()

在多个向量字段上运行混合搜索，然后对结果进行重排序。

## 请求语法\{#request-syntax}

```python
hybrid_search(
    collection_name: str | None = None,
    search: Sequence[Mapping[str, Any]] | None = None,
    rerank: Mapping[str, Any] | None = None,
    limit: int | None = None,
    output_fields: Sequence[str] | None = None,
    partition_names: Sequence[str] | None = None,
    **options,
) -> Any
```

**参数:**

- **collection_name** (*str | None*) -

    要在其上运行混合搜索的集合名称。
- **search** (*Sequence[Mapping[str, Any]] | None*) -

    混合搜索请求的集合，每个向量字段对应一个映射。
- **rerank** (*Mapping[str, Any] | None*) -

    控制混合搜索中结果重排序方式的配置。
- **limit** (*int | None*) -

    限制混合搜索返回的结果数量。
- **output_fields** (*Sequence[str] | None*) -

    搜索返回的每个实体中包含的字段。
- **partition_names** (*Sequence[str] | None*) -

    要包含在混合搜索中的分区名称。
- **options** -

    传递给底层 Milvus REST 操作的额外关键字参数。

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
    result = client.milvus.vectors.hybrid_search(
        collection_name="my_collection",
        search=[{"data": [[0.1, 0.2, 0.3, 0.4]], "anns_field": "vector", "params": {"metric_type": "COSINE"}}],
        rerank={"strategy": "rrf", "params": {"k": 60}},
        limit=5,
        output_fields=["text"],
    )
```
