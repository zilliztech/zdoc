---
title: "list_customer_managed_encryption_keys() | Cloud"
slug: /cloud-sdk/services/customer_managed_encryption_key_operations/list_customer_managed_encryption_keys
sidebar_label: "list_customer_managed_encryption_keys()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过 `GET /v2/customerManagedEncryptionKeys` 返回客户管理加密密钥的分页列表。 | Cloud"
sidebar_position: 99
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_customer_managed_encryption_keys()

通过 `GET /v2/customerManagedEncryptionKeys` 返回客户管理加密密钥的分页列表。

## 请求语法\{#request-syntax}

```python
list_customer_managed_encryption_keys(
    project_id: str,
    current_page: int,
    page_size: int,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** 同一操作见 RESTful API 参考： [RESTful API](/reference/restful) — `GET /v2/customerManagedEncryptionKeys`

**参数:**

- **project_id** (*str*) -

    **[REQUIRED]**

    Zilliz Cloud 项目标识符。
- **current_page** (*int*) -

    **[REQUIRED]**

    要检索的页码，从 1 开始计数。
- **page_size** (*int*) -

    **[REQUIRED]**

    每页包含的条目数量。
- **region_id** (*str | None*) -

    云区域标识符，例如 `aws-us-west-2`。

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

**分页:** 分页模式 `page_number`, page=`current_page`, size=`page_size`, items=`customerManagedEncryptionKeys`, count=`count`

**迭代:** `iter_customer_managed_encryption_keys(...)` walks every page of this operation — see [`iter_customer_managed_encryption_keys()`](./iter_customer_managed_encryption_keys.md).

**返回类型:**

*Any*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.customer_managed_encryption_key_operations.list_customer_managed_encryption_keys(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        current_page=1,
        page_size=10,
    )
```
