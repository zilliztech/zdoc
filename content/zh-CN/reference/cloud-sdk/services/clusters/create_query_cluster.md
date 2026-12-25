---
title: "create_query_cluster() | Cloud"
slug: /cloud-sdk/services/clusters/create_query_cluster
sidebar_label: "create_query_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过 `POST /v2/clusters/createOnDemandCluster` 创建按需集群。 | Cloud"
sidebar_position: 71
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_query_cluster()

通过 `POST /v2/clusters/createOnDemandCluster` 创建按需集群。

## 请求语法\{#request-syntax}

```python
create_query_cluster(
    project_id: str,
    region_id: str,
    cu_size: int,
    cluster_name: str,
    auto_suspend: str | None = None,
    max_query_node_cu: int | None = None,
    max_query_node_replicas: int | None = None,
    description: str | None = None,
    keep_warm: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** 同一操作见 RESTful API 参考： [RESTful API](/reference/restful) — `POST /v2/clusters/createOnDemandCluster`

**参数:**

- **project_id** (*str*) -

    **[REQUIRED]**

    新集群所属的 Zilliz Cloud 项目标识符。
- **region_id** (*str*) -

    **[REQUIRED]**

    创建集群所在云区域的标识符（例如 `aws-us-west-2`）。
- **cu_size** (*int*) -

    **[REQUIRED]**

    分配给集群的计算单元（CU）大小。
- **cluster_name** (*str*) -

    **[REQUIRED]**

    分配给按需集群的名称。
- **auto_suspend** (*str | None*) -

    空闲自动暂停窗口的时长字符串，例如 `60s`、`5m`、`1h` 或 `10d`。
- **max_query_node_cu** (*int | None*) -

    查询节点可用的最大计算单元数。
- **max_query_node_replicas** (*int | None*) -

    可运行的最大查询节点副本数。
- **description** (*str | None*) -

    正在创建的集群的可选描述。
- **keep_warm** (*Mapping[str, Any] | None*) -

    集群的可选保活计划。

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

*Any*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.clusters.create_query_cluster(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        region_id="aws-us-west-2",
        cu_size=8,
        cluster_name="my-cluster",
    )
```
