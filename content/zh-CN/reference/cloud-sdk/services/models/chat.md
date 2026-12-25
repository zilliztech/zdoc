---
title: "chat() | Cloud"
slug: /cloud-sdk/services/models/chat
sidebar_label: "chat()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "向统一模型网关发送对话补全请求（`POST /v2/model/chat/completions`）。 | Cloud"
sidebar_position: 384
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# chat()

向统一模型网关发送对话补全请求（`POST /v2/model/chat/completions`）。

## 请求语法\{#request-syntax}

```python
chat(
    messages: Sequence[Mapping[str, Any]],
    model: str,
    temperature: float | None = None,
    max_tokens: int | None = None,
    stream: bool = False,
    extra_body: Mapping[str, Any] | None = None,
    timeout: float | tuple[float, float] | None = None,
    headers: Mapping[str, str] | None = None,
) -> dict[str, Any] | Iterator[dict[str, Any]]
```

**参数:**

- **messages** (*Sequence[Mapping[str, Any]]*) -

    **[REQUIRED]**

    要发送的消息，格式为 OpenAI 聊天消息。
- **model** (*str*) -

    **[REQUIRED]**

    要使用的聊天模型标识符，例如 `openai/gpt-4o-mini`。
- **temperature** (*float | None*) -

    聊天补全的可选采样温度。
- **max_tokens** (*int | None*) -

    聊天补全允许的最大 token 数。
- **headers** (*Mapping[str, str] | None*) -

    要在 Model Gateway 请求中包含的额外 HTTP 标头。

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

*dict[str, Any] | Iterator[dict[str, Any]]*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    reply = client.models.chat(
        [{"role": "user", "content": "Summarize how On-Demand Kite works."}],
        model="openai/gpt-4o-mini",
        temperature=0.2,
        max_tokens=256,
    )
    print(reply["choices"][0]["message"]["content"])

    with client.models.chat(
        [{"role": "user", "content": "Give 3 tips for vector indexing."}],
        model="openai/gpt-4o-mini",
        stream=True,
    ) as stream:
        for chunk in stream:
            print(chunk)
```
