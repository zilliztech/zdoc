---
title: "list_ray_cluster_workers() | Cloud"
slug: /cloud-sdk/services/notebooks/list_ray_cluster_workers
sidebar_label: "list_ray_cluster_workers()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "返回属于某个 Ray 集群的 Ray 工作进程分页集合（GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/workers）。 | Cloud"
sidebar_position: 241
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_ray_cluster_workers()

返回属于某个 Ray 集群的 Ray 工作进程分页集合（GET /v2/ray/clusters/\{rayJobId\}/ray-history/workers）。

## 请求语法\{#request-syntax}

```python
list_ray_cluster_workers(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    node_id: str | None = None,
    job_id: str | None = None,
    state: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API 操作: `GET /v2/ray/clusters/{rayJobId}/ray-history/workers`

**参数:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**

    要列出其工作进程的 Ray 作业的标识符。
- **project_id** (*str | None*) -

    要在其中列出 Ray 工作进程的 Zilliz Cloud 项目的标识符。
- **region_id** (*str | None*) -

    要查询的云区域标识符，例如 `aws-us-west-2`。
- **node_id** (*str | None*) -

    用于筛选返回的工作进程的 Ray 节点 ID。
- **job_id** (*str | None*) -

    列出 Ray 工作进程时要匹配的作业标识符。
- **state** (*str | None*) -

    用于筛选返回的 Ray 历史记录的生命周期状态。
- **after_id** (*int | None*) -

    上一页返回的不透明分页游标（`nextAfterId`）；不能与 `page` 同时使用。
- **limit** (*int | None*) -

    每页返回的 Ray worker 记录最大数量。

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

**迭代:** `iter_ray_cluster_workers(...)` walks every page of this operation — see [`iter_ray_cluster_workers()`](./iter_ray_cluster_workers.md).

**返回类型:**

*Any*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_ray_cluster_workers(
        ray_job_id="rayjob-xxxxxxxx",
        limit=10,
    )
```
