---
title: "iter_project_pipeline_runs() | Cloud"
slug: /cloud-sdk/services/pipelines/iter_project_pipeline_runs
sidebar_label: "iter_project_pipeline_runs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "使用迭代器分页遍历 `list_project_pipeline_runs` 返回的所有结果。 | Cloud"
sidebar_position: 290
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_project_pipeline_runs()

使用迭代器分页遍历 `list_project_pipeline_runs` 返回的所有结果。

## 请求语法\{#request-syntax}

```python
iter_project_pipeline_runs(
    project_id: str | None = None,
    region_id: str | None = None,
    pipeline_id: str | None = None,
    notebook_id: str | None = None,
    trigger_type: str | None = None,
    states: list[str] | None = None,
    search: str | None = None,
    include_interactive: bool | None = None,
    execution_mode: str | None = None,
    after_id: str | None = None,
    page: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**参数:**

- **project_id** (*str | None*) -

    Zilliz Cloud 项目标识符。
- **region_id** (*str | None*) -

    云区域标识符；例如，`aws-us-west-2`。
- **pipeline_id** (*str | None*) -

    目标 Pipeline 的标识符。
- **notebook_id** (*str | None*) -

    Notebook 标识符。
- **trigger_type** (*str | None*) -

    将结果限制为具有给定触发类型的 Pipeline 运行。
- **states** (*list[str] | None*) -

    将结果限制为处于指定执行状态的 Pipeline 运行。
- **search** (*str | None*) -

    不区分大小写的关键词筛选。
- **include_interactive** (*bool | None*) -

    是否将交互式 Notebook 执行与 Pipeline 运行一并包含在内。
- **execution_mode** (*str | None*) -

    按执行模式筛选结果，其中 `BATCH` 选择 Pipeline 运行，`INTERACTIVE` 选择 Notebook 执行。
- **after_id** (*str | None*) -

    上一页的游标令牌（`nextAfterId`），不能与 `page` 同时使用。
- **page** (*int | None*) -

    要获取的页码索引，采用从 1 开始的编号，范围为 1 到 10000。
- **limit** (*int | None*) -

    返回项目数量的上限。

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

*Iterator[dict[str, Any]]*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    for item in client.pipelines.iter_project_pipeline_runs(limit=10):
        print(item)
```
