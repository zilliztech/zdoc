---
title: "connect() | Cloud"
slug: /cloud-sdk/services/milvus/connect
sidebar_label: "connect()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "为在线集群、in07 查询集群或项目 Kite 构造原生 pymilvus.MilvusClient。 | Cloud"
sidebar_position: 306
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# connect()

为在线集群、in07 查询集群或项目 Kite 构造原生 pymilvus.MilvusClient。

省略 ``token`` 时，会安装一个按 RPC 生效的 gRPC ``ClientInterceptor``，以便在每次出站 RPC 时刷新当前 API key。这可防止沙箱凭证在 30 分钟后过期。

## 请求语法\{#request-syntax}

```python
connect(
    cluster_id: str | None = None,
    db_name: str = '',
    timeout: float | None = None,
    token: str | None = None,
    on_demand: bool | None = None,
    **kwargs,
) -> MilvusClient
```

**参数:**

- **cluster_id** (*str | None*) -

    要连接的集群的标识符。
- **db_name** (*str*) -

    连接所使用的数据库名称。
- **token** (*str | None*) -

    可选的 Milvus 身份验证令牌或 `user:password` 凭据。如果省略，SDK 会注入当前有效的 API 密钥，并在每次对外 RPC 时刷新它。
- **on_demand** (*bool | None*) -

    选择按需 Kite 查询集群；对于带有 `in07-` 前缀的集群 ID，SDK 会自动推断此设置。
- **kwargs** -

    传递给底层客户端或操作的额外关键字参数。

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

*MilvusClient*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    # Requires the [milvus] extra: pip install "zilliz-sdk[milvus]"
    mc = client.milvus.connect(
        "in01-xxxxxxxxxxxxxxxxxxxx",
        db_name="default",
    )
    print(mc.list_collections())
```
