---
title: "rest() | Cloud"
slug: /cloud-sdk/services/milvus/rest
sidebar_label: "rest()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "返回一个不依赖 pymilvus 的 Milvus v2 REST 客户端，绑定到集群、端点或项目 Kite。 | Cloud"
sidebar_position: 307
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# rest()

返回一个不依赖 pymilvus 的 Milvus v2 REST 客户端，绑定到集群、端点或项目 Kite。

## 请求语法\{#request-syntax}

```python
rest(
    cluster_id: str | None = None,
    endpoint: str | None = None,
    db_name: str = '',
    token: str | None = None,
    timeout: float | tuple[float, float] | None = None,
    on_demand: bool | None = None,
    allow_custom_endpoint: bool = False,
) -> MilvusRestClient
```

**参数:**

- **cluster_id** (*str | None*) -

    REST 客户端绑定到的集群的标识符。
- **endpoint** (*str | None*) -

    客户端使用的 Milvus 端点 URL。
- **db_name** (*str*) -

    REST 客户端所使用的数据库名称。
- **token** (*str | None*) -

    Milvus 的认证令牌或 `user:password` 凭据；省略时，SDK 会注入当前 API 密钥。
- **on_demand** (*bool | None*) -

    指定按需 Kite 查询集群；对于带有 `in07-` 前缀的集群 ID，该值会自动推断。
- **allow_custom_endpoint** (*bool*) -

    允许使用标准 Zilliz Cloud 域名之外显式提供的端点。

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

*MilvusRestClient*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    rest = client.milvus.rest(
        "in01-xxxxxxxxxxxxxxxxxxxx",
        db_name="analytics",
    )
    hits = rest.vectors.search(
        collection_name="documents",
        data=[[0.1, 0.2, 0.3, 0.4]],
        limit=5,
        output_fields=["text"],
    )
    print(hits)
```
