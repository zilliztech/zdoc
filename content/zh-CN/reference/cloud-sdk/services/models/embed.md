---
title: "embed() | Cloud"
slug: /cloud-sdk/services/models/embed
sidebar_label: "embed()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过统一模型网关生成文本嵌入（`POST /v2/model/embeddings`）。 | Cloud"
sidebar_position: 386
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# embed()

通过统一模型网关生成文本嵌入（`POST /v2/model/embeddings`）。

## 请求语法\{#request-syntax}

```python
embed(
    texts: str | Sequence[str],
    model: str,
    encoding_format: str | None = None,
    dimensions: int | None = None,
    input_type: str | None = None,
    extra_body: Mapping[str, Any] | None = None,
    timeout: float | tuple[float, float] | None = None,
    headers: Mapping[str, str] | None = None,
) -> dict[str, Any]
```

**参数:**

- **texts** (*str | Sequence[str]*) -

    **[REQUIRED]**

    要嵌入的单个文本或文本序列。
- **model** (*str*) -

    **[REQUIRED]**

    要使用的嵌入模型标识符，例如 `openai/text-embedding-3-small`。
- **encoding_format** (*str | None*) -

    用于编码输出嵌入的格式，例如 `float`。
- **dimensions** (*int | None*) -

    输出中每个嵌入的维度数。
- **input_type** (*str | None*) -

    描述嵌入输入类型的提示，例如 `search_query` 或 `search_document`。
- **headers** (*Mapping[str, str] | None*) -

    要随 Model Gateway 请求一起包含的额外 HTTP 标头。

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
    result = client.models.embed(
        ["Zilliz Cloud manages scalable vector search."],
        model="openai/text-embedding-3-small",
        dimensions=1536,
    )
```
