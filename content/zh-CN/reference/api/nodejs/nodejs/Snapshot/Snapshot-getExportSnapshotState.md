---
title: "getExportSnapshotState() | Node.js"
slug: /node/node/Snapshot-getExportSnapshotState
sidebar_label: "getExportSnapshotState()"
beta: FALSE
added_since: v3.0.6
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "获取导出快照任务的进度和已完成包的元数据 URI。 | Node.js"
type: origin
token: shared-Snapshot-getExportSnapshotState
sidebar_position: 2
keywords: 
  - getExportSnapshotState
  - 快照导出
  - 任务状态
  - job_id
  - 进度
displayed_sidebar: nodeSidebar

---

# getExportSnapshotState()

此操作获取导出快照任务的进度和已完成包的元数据 URI。需要 Milvus 3.0.6 或更高版本。

```javascript
await milvusClient.getExportSnapshotState(data: GetExportSnapshotStateReq)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.getExportSnapshotState({
    job_id: number | string,
    timeout?: number,
    client_request_id?: string,
})
```

**参数：**

- **job_id** （*number* | *string*）

    **[必需]**

    由 `exportSnapshot()` 返回的导出任务 ID。

- **timeout** （*number*）

    允许 RPC 执行的可选时长，单位为毫秒。如果将其设置为 `undefined`，客户端会持续等待，直到服务器响应或发生错误。该值默认为 `undefined`。

- **client_request_id** （*string*）

    用于请求跟踪的 trace ID。可选。

**返回：**

*Promise&lt;GetExportSnapshotStateResponse&gt;*

此方法返回一个 promise，解析为 **GetExportSnapshotStateResponse** 对象。

```javascript
{
    info: ExportSnapshotJobInfo,
    status:  ResStatus
}
```

**参数：**

- **info** （*ExportSnapshotJobInfo*）

    导出任务的当前状态。每个条目包含以下成员：

    - **job_id** （*string*）

        任务标识符。

    - **snapshot_name** （*string*）

        正在导出的快照。

    - **db_name** （*string*）

        该快照所属的 Database。

    - **collection_name** （*string*）

        该快照所属的 Collection。

    - **state** （*ExportSnapshotState*）

        当前任务状态。可能的值包括 **ExportSnapshotNone**、**ExportSnapshotPending**、**ExportSnapshotExecuting**、**ExportSnapshotCompleted** 和 **ExportSnapshotFailed**。

    - **progress** （*number*）

        完成百分比，为 **0** 到 **100** 之间的整数。

    - **reason** （*string*）

        当 **state** 为 **ExportSnapshotFailed** 时，表示失败原因；否则为空字符串。

    - **start_time** （*string*）

        任务开始的时间。

    - **time_cost** （*string*）

        任务开始以来的总耗时。

    - **total_files** （*string*）

        导出包中的文件总数。

    - **copied_files** （*string*）

        目前已复制的文件数。

    - **total_bytes** （*string*）

        导出包的总大小，以字节为单位。

    - **snapshot_metadata_uri** （*string*）

        已完成导出包的元数据 URI。

- **ResStatus**

    一个 **ResStatus** 对象。

    - **code** （*number*）

        表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** （*string* | *number*）

        表示已发生错误的错误码。如果此操作成功，则其值保持为 **Success**。

    - **reason** （*string*）

        表示所报告错误原因的说明。如果此操作成功，则其值保持为空字符串。

**异常：**

- **Error**

    当此操作过程中发生任何错误时，将引发此异常。

## 示例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.getExportSnapshotState({
    job_id: 'job_12345',
});
console.log(res.info);
```
