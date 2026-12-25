---
title: "add_cell() | Cloud"
slug: /cloud-sdk/services/notebooks/add_cell
sidebar_label: "add_cell()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过 PATCH 向 Notebook 插入一个单元格，并返回创建的 cellId（从 1 开始的位置）。 | Cloud"
sidebar_position: 175
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# add_cell()

通过 PATCH 向 Notebook 插入一个单元格，并返回创建的 cellId（从 1 开始的位置）。

## 请求语法\{#request-syntax}

```python
add_cell(
    notebook_id: str,
    code: str,
    cell_type: str | int = 'code',
    name: str | None = None,
    position: int | None = None,
    expected_edit_seq: int | None = None,
    request_id: str | None = None,
    cell_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
    **kwargs,
) -> str
```

**参数:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    目标 Notebook 的标识符。
- **code** (*str*) -

    **[REQUIRED]**

    要插入的单元格源代码。
- **cell_type** (*str | int*) -

    要创建的单元格类型；代码单元格使用 `code` 或 `1`，Markdown 单元格使用 `markdown` 或 `2`。
- **name** (*str | None*) -

    分配给单元格的可选名称。
- **position** (*int | None*) -

    Notebook 中的位置，使用从 1 开始的索引。
- **expected_edit_seq** (*int | None*) -

    调用方期望的 Notebook 编辑序列，用于实施乐观并发控制。
- **request_id** (*str | None*) -

    用于使 Notebook 变更具备幂等性的请求 ID。
- **cell_id** (*str | None*) -

    标识 Notebook 单元格的 UUID 字符串。
- **project_id** (*str | None*) -

    Zilliz Cloud 中的项目标识符。
- **region_id** (*str | None*) -

    云区域标识符，例如 `aws-us-west-2`。
- **kwargs** -

    传递给底层客户端或操作的附加关键字参数。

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

*str*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.add_cell(
        notebook_id="nb-xxxxxxxx",
        code="print('hello from the SDK')",
    )
```
