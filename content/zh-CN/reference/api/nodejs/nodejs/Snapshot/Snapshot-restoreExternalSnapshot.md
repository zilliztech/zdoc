---
title: "restoreExternalSnapshot() | Node.js"
slug: /node/node/Snapshot-restoreExternalSnapshot
sidebar_label: "restoreExternalSnapshot()"
beta: FALSE
added_since: v3.0.6
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会将导出的快照恢复到新的 Collection 中，并返回其恢复作业 ID。 | Node.js"
type: origin
token: shared-Snapshot-restoreExternalSnapshot
sidebar_position: 3
keywords: 
  - restoreExternalSnapshot
  - 快照恢复
  - snapshot_metadata_uri
  - target_collection_name
  - MilvusClient
displayed_sidebar: nodeSidebar

---

# restoreExternalSnapshot()

此操作会将导出的快照恢复到新的 Collection 中，并返回其恢复作业 ID。需要 Milvus 3.0.6 或更高版本。

```javascript
await milvusClient.restoreExternalSnapshot(data: RestoreExternalSnapshotReq)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.restoreExternalSnapshot({
    target_collection_name: string,
    snapshot_metadata_uri: string,
    external_spec?: string,
    db_name?: string,
    timeout?: number,
    client_request_id?: string,
})
```

**参数：**

- **target_collection_name** （*string*）

    **[必需]**

    要恢复到其中的 Collection 的名称。

- **snapshot_metadata_uri** （*string*）

    **[必需]**

    导出的快照包的元数据 URI。

- **external_spec** （*string*）

    可选的 JSON 外部存储配置。

- **db_name** （*string*）

    Database 的名称。可选。

- **timeout** （*number*）

    可选，允许 RPC 的时长，单位为毫秒。如果将其设置为 `undefined`，客户端会持续等待，直到服务器响应或发生错误。该值默认为 `undefined`。

- **client_request_id** （*string*）

    用于请求跟踪的追踪 ID。可选。

**返回：**

*Promise&lt;RestoreSnapshotResponse&gt;*

此方法返回一个 promise，其解析结果为 **RestoreSnapshotResponse** 对象。

```javascript
{
    job_id: string,
    status:  ResStatus
}
```

**参数：**

- **job_id** （*string*）

    异步恢复作业的标识符。将此值传递给 `getRestoreSnapshotState()` 以轮询完成情况。

- **ResStatus**

    一个 **ResStatus** 对象。

    - **code** （*number*）

        指示操作结果的代码。如果此操作成功，该值保持为 **0**。

    - **error_code** （*string* | *number*）

        指示所发生错误的错误代码。如果此操作成功，该值保持为 **Success**。

    - **reason** （*string*）

        指示所报告错误原因的说明。如果此操作成功，该值保持为空字符串。

**异常：**

- **Error**

    此操作期间发生任何错误都会引发此异常。

## 示例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.restoreExternalSnapshot({
    target_collection_name: 'restored_collection',
    snapshot_metadata_uri: 's3://bucket/exports/metadata.json',
});
console.log(res.job_id);
```
