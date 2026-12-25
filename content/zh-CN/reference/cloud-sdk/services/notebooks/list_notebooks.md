---
title: "list_notebooks() | Cloud"
slug: /cloud-sdk/services/notebooks/list_notebooks
sidebar_label: "list_notebooks()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "列出项目和区域内的 Notebooks（GET /v2/notebooks）。 | Cloud"
sidebar_position: 236
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_notebooks()

列出项目和区域内的 Notebooks（GET /v2/notebooks）。

## 请求语法\{#request-syntax}

```python
list_notebooks(
    project_id: str | None = None,
    region_id: str | None = None,
    after_id: str | None = None,
    page: int | None = None,
    limit: int | None = None,
    folder_id: str | None = None,
    include_subfolders: bool | None = None,
    search: str | None = None,
    created_by: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API 操作: `GET /v2/notebooks`

**参数:**

- **project_id** (*str | None*) -

    用于限定请求范围的 Zilliz Cloud 项目标识符。
- **region_id** (*str | None*) -

    云区域标识符，例如 `aws-us-west-2`。
- **after_id** (*str | None*) -

    上一页提供的游标（`nextAfterId`）；不能与 `page` 同时使用。
- **page** (*int | None*) -

    要获取的页码，从 1 开始，范围为 1 到 10000。
- **limit** (*int | None*) -

    每页返回的最大项目数。
- **folder_id** (*str | None*) -

    Notebook 文件夹的 ID；在支持的情况下，传递空字符串以选择项目根目录。
- **include_subfolders** (*bool | None*) -

    是否包含位于子文件夹中的 Notebook。
- **search** (*str | None*) -

    不区分大小写应用的关键字筛选条件。
- **created_by** (*str | None*) -

    将结果限制为由该主体 ID 创建的 Notebook。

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

**分页:** 分页模式 `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**迭代:** `iter_notebooks(...)` walks every page of this operation — see [`iter_notebooks()`](./iter_notebooks.md).

**返回类型:**

*Any*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_notebooks(limit=10)
```
