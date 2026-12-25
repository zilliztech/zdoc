---
title: "run_cells() | Cloud"
slug: /cloud-sdk/services/notebooks/run_cells
sidebar_label: "run_cells()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "执行选定的 Notebook 单元格，可附带运行时参数，并可选择等待操作达到终态。 | Cloud"
sidebar_position: 257
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# run_cells()

执行选定的 Notebook 单元格，可附带运行时参数，并可选择等待操作达到终态。

## 请求语法\{#request-syntax}

```python
run_cells(
    notebook_id: str,
    cell_ids: Sequence[str] | None = None,
    params: Mapping[str, str] | None = None,
    expected_edit_seq: int | None = None,
    request_id: str | None = None,
    poll_interval: float = 1,
    timeout: float | None = 300,
    wait: bool = True,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    request_timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**参数:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    将执行其单元格的 Notebook 的标识符。
- **cell_ids** (*Sequence[str] | None*) -

    要执行的 Notebook 单元格的有序 ID；省略时，将运行所有代码单元格。
- **params** (*Mapping[str, str] | None*) -

    Notebook 执行的运行时参数字符串键值对。
- **expected_edit_seq** (*int | None*) -

    调用方预期的 Notebook 编辑序列，用于乐观并发控制。
- **request_id** (*str | None*) -

    用于使 Notebook 变更具备幂等性的请求 ID。
- **wait** (*bool*) -

    启用后，轮询 Notebook 执行状态，直至其达到终止状态。
- **project_id** (*str | None*) -

    请求所针对的 Zilliz Cloud 项目标识符。
- **region_id** (*str | None*) -

    云区域标识符，例如 `aws-us-west-2`。
- **request_timeout** (*float | tuple[float, float] | None*) -

    每次请求的 HTTP 超时时间，单位为秒；当为 `None` 时，使用客户端默认值。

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
    result = client.notebooks.run_cells(
        notebook_id="nb-xxxxxxxx",
        cell_ids=["00000000-0000-0000-0000-000000000001"],
        params={"env": "prod"},
        wait=True,
        poll_interval=1.0,
        timeout=300.0,
    )
```
