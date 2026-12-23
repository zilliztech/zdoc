---
title: "exportSnapshot() | Node.js"
slug: /node/node/Snapshot-exportSnapshot
sidebar_label: "exportSnapshot()"
beta: FALSE
added_since: v3.0.6
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "将快照作为自包含包导出到目标 S3 路径，并返回导出任务 ID。 | Node.js"
type: origin
token: shared-Snapshot-exportSnapshot
sidebar_position: 1
keywords: 
  - exportSnapshot
  - 快照导出
  - target_s3_path
  - job_id
  - MilvusClient
displayed_sidebar: nodeSidebar

---

# exportSnapshot()

此操作将快照作为自包含包导出，并返回其任务 ID。需要 Milvus 3.0.6 或更高版本。

```javascript
await milvusClient.exportSnapshot(data: ExportSnapshotReq)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.exportSnapshot({
    collection_name: string,
    snapshot_name: string,
    target_s3_path: string,
    external_spec?: string,
    db_name?: string,
    timeout?: number,
    client_request_id?: string,
})
```

**参数：**

- **collection_name** （*string*）

    **[必需]**

    快照所属 Collection 的名称。

- **snapshot_name** （*string*）

    **[必需]**

    要导出的快照的名称。

- **target_s3_path** （*string*）

    **[必需]**

    自包含导出包的目标根路径。

- **external_spec** （*string*）

    可选的 JSON 外部存储配置。

- **db_name** （*string*）

    Database 的名称。可选。

- **timeout** （*number*）

    允许 RPC 执行的可选时长，单位为毫秒。如果将其设置为 `undefined`，客户端会持续等待，直到服务器响应或发生错误。该值默认为 `undefined`。

- **client_request_id** （*string*）

    用于请求跟踪的 trace ID。可选。

**返回：**

*Promise&lt;ExportSnapshotResponse&gt;*

此方法返回一个 promise，解析为 **ExportSnapshotResponse** 对象。

```javascript
{
    job_id: string,
    status:  ResStatus
}
```

**参数：**

- **job_id** （*string*）

    异步导出任务的标识符。将此值传递给 `getExportSnapshotState()` 以轮询完成情况。

- **ResStatus**

    一个 **ResStatus** 对象。

    - **code** （*number*）

        表示操作结果的代码。如果此操作成功，该值保持为 **0**。

    - **error_code** （*string* | *number*）

        指示所发生错误的错误代码。如果此操作成功，该值保持为 **Success**。

    - **reason** （*string*）

        指示所报告错误原因的说明。如果此操作成功，该值为空字符串。

**异常：**

- **Error**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.exportSnapshot({
    collection_name: 'my_collection',
    snapshot_name: 'snapshot_2024_01',
    target_s3_path: 's3://bucket/exports',
});
console.log(res.job_id);
```
