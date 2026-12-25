---
title: "restore_cluster_backup() | Cloud"
slug: /cloud-sdk/services/backups/restore_cluster_backup
sidebar_label: "restore_cluster_backup()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过向 `/v2/clusters/{CLUSTER_ID}/backups/{BACKUP_ID}/restoreCluster` 发送 `POST` 请求来恢复集群备份。 | Cloud"
sidebar_position: 54
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_cluster_backup()

通过向 `/v2/clusters/{CLUSTER_ID}/backups/{BACKUP_ID}/restoreCluster` 发送 `POST` 请求来恢复集群备份。

## 请求语法\{#request-syntax}

```python
restore_cluster_backup(
    cluster_id: str,
    backup_id: str,
    cluster_name: str,
    cu_size: int,
    project_id: str,
    description: str | None = None,
    collection_status: str | None = None,
    restore_version_policy: str | None = None,
    version: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** 同一操作见 RESTful API 参考： [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/backups/{BACKUP_ID}/restoreCluster`

**参数:**

- **cluster_id** (*str*) -

    **[REQUIRED]**

    用于恢复操作的集群标识符。
- **backup_id** (*str*) -

    **[REQUIRED]**

    要恢复的备份的标识符。
- **cluster_name** (*str*) -

    **[REQUIRED]**

    用于恢复操作的集群名称。
- **cu_size** (*int*) -

    **[REQUIRED]**

    用于恢复的计算单元 (CU) 大小。
- **project_id** (*str*) -

    **[REQUIRED]**

    Zilliz Cloud 项目标识符。
- **description** (*str | None*) -

    与该资源关联的可选描述。
- **collection_status** (*str | None*) -

    要应用于恢复后集群中集合的状态；默认为 `RELEASE`。
- **restore_version_policy** (*str | None*) -

    选择恢复后集群的 Milvus 版本的策略：`LATEST` 或 `ORIGINAL`。
- **version** (*Mapping[str, Any] | None*) -

    恢复操作的版本选择或元数据。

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
    result = client.backups.restore_cluster_backup(
        cluster_id="in01-xxxxxxxxxxxxxxxxxxxx",
        backup_id="backup-xxxxxxxx",
        cluster_name="my-cluster",
        cu_size=8,
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
    )
```
