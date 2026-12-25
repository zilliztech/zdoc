---
title: "list_ray_cluster_tasks() | Cloud"
slug: /cloud-sdk/services/notebooks/list_ray_cluster_tasks
sidebar_label: "list_ray_cluster_tasks()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "检索某个集群的分页 Ray 任务列表，包括 parent_task_id 层级信息和日志字节范围（GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/tasks）。 | Cloud"
sidebar_position: 240
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_ray_cluster_tasks()

检索某个集群的分页 Ray 任务列表，包括 parent_task_id 层级信息和日志字节范围（GET /v2/ray/clusters/\{rayJobId\}/ray-history/tasks）。

## 请求语法\{#request-syntax}

```python
list_ray_cluster_tasks(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    job_id: str | None = None,
    func_name: str | None = None,
    state: str | None = None,
    parent_task_id: str | None = None,
    actor_id: str | None = None,
    node_id: str | None = None,
    worker_id: str | None = None,
    cell_execution_id: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API 操作: `GET /v2/ray/clusters/{rayJobId}/ray-history/tasks`

**参数:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**

    拥有该请求返回任务的 Ray 作业。
- **project_id** (*str | None*) -

    用于限定请求范围的 Zilliz Cloud 项目标识符。
- **region_id** (*str | None*) -

    请求所用的云区域，例如 `aws-us-west-2`。
- **job_id** (*str | None*) -

    用于筛选所列 Ray 任务的作业标识符。
- **func_name** (*str | None*) -

    按所执行函数的名称筛选 Ray 任务。
- **state** (*str | None*) -

    仅返回生命周期状态与指定值匹配的 Ray 历史记录。
- **parent_task_id** (*str | None*) -

    仅返回父任务 ID 与指定值匹配的 Ray 任务。
- **actor_id** (*str | None*) -

    用于筛选 Ray 日志的 Actor ID。
- **node_id** (*str | None*) -

    仅返回与给定 Ray 节点 ID 关联的 Ray 任务。
- **worker_id** (*str | None*) -

    仅返回与指定 Ray worker ID 关联的 Ray 任务。
- **cell_execution_id** (*str | None*) -

    单元格执行的标识符。
- **after_id** (*int | None*) -

    由上一页的 `nextAfterId` 提供的游标；不能与 `page` 同时使用。
- **limit** (*int | None*) -

    每页返回的最大条目数。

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

**迭代:** `iter_ray_cluster_tasks(...)` walks every page of this operation — see [`iter_ray_cluster_tasks()`](./iter_ray_cluster_tasks.md).

**返回类型:**

*Any*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_ray_cluster_tasks(
        ray_job_id="rayjob-xxxxxxxx",
        limit=10,
    )
```
