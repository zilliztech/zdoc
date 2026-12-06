---
title: "getRestoreSnapshotState() | Node.js"
slug: /node/node/Snapshot-getRestoreSnapshotState
sidebar_label: "getRestoreSnapshotState()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作用于检查快照恢复任务的状态。请使用 restoreSnapshot() 返回的 jobid。 | Node.js"
type: docx
token: IHY0di5uzooBe8xOCJqci9vinNh
sidebar_position: 4
keywords: 
  - 上下文窗口
  - 自然语言搜索
  - 相似性搜索
  - 多模态 RAG
  - zilliz
  - zilliz cloud
  - cloud
  - getRestoreSnapshotState()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# getRestoreSnapshotState()

此操作用于检查快照恢复任务的状态。请使用 restoreSnapshot() 返回的 job_id。

```javascript
await milvusClient.getRestoreSnapshotState(data: GetRestoreSnapshotStateReq)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.getRestoreSnapshotState({
    job_id: number | string,
    timeout?: number,
    client_request_id?: string,
})
```

**参数：**

<NextChannel action="exclude">

- **job_id** （*number | string*） -
**[必需]**
restoreSnapshot() 返回的恢复任务 ID。

- **timeout** （*number*） -
允许 RPC 执行的可选时长，单位为毫秒。如果将其设置为 undefined，客户端会持续等待，直到服务器响应或发生错误。该值默认为 undefined。

- **client_request_id** （*string*） -
用于请求跟踪的追踪 ID。可选。

</NextChannel>

<NextChannel action="include">

- **job_id** （*number | string*）
**[必需]**
restoreSnapshot() 返回的恢复任务 ID。

- **timeout** （*number*）
允许 RPC 执行的可选时长，单位为毫秒。如果将其设置为 undefined，客户端会持续等待，直到服务器响应或发生错误。该值默认为 undefined。

- **client_request_id** （*string*）
可选的、由调用方提供的 ID，用于请求跟踪以及日志或追踪关联。SDK 会将其作为 `client-request-id` gRPC 元数据头发送，并且绝不会生成该值。请为每个请求使用唯一的值，例如 UUID。采用 OpenTelemetry 追踪 ID 形式的值（32 个小写十六进制字符）也会被客户端遥测用作追踪 ID。

</NextChannel>

**返回：**

*Promise&lt;GetRestoreSnapshotStateResponse&gt;*

此方法返回一个 promise，解析为 **GetRestoreSnapshotStateResponse** 对象。

```javascript
{
    info: RestoreSnapshotJobInfo,
    status:  ResStatus
}
```

**参数：**

<NextChannel action="exclude">

- **info** (*[RestoreSnapshotJobInfo](./Snapshot-RestoreSnapshotJobInfo)*) -

</NextChannel>

<NextChannel action="include">

- **info** (*[RestoreSnapshotJobInfo](./Snapshot-RestoreSnapshotJobInfo)*)

</NextChannel>

恢复任务的当前状态。

<NextChannel action="exclude">

    - **job_id** (*string*) -

        任务标识符。

    - **snapshot_name** (*string*) -

        正在恢复的快照。

    - **db_name** (*string*) -

        目标 Database。

    - **collection_name** (*string*) -

        目标 Collection 名称。

    - **state** (*RestoreSnapshotState*) -

        当前任务状态。可能的值包括 **RestoreSnapshotNone**、**RestoreSnapshotPending**、**RestoreSnapshotExecuting**、**RestoreSnapshotCompleted** 和 **RestoreSnapshotFailed**。

    - **progress** (*number*) -

        完成百分比，为 **0** 到 **100** 之间的整数。

    - **reason** (*string*) -

        当 **state** 为 **RestoreSnapshotFailed** 时，表示失败原因；否则为空字符串。

    - **start_time** (*string*) -

        任务开始的时间。

    - **time_cost** (*string*) -

        任务开始以来的总耗时。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** (*number*) -

        表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** (*string* | *number*) -

        表示已发生错误的错误码。如果此操作成功，则其值保持为 **Success**。

    - **reason** (*string*) -

        表示所报告错误原因的说明。如果此操作成功，则其值保持为空字符串。

</NextChannel>

<NextChannel action="include">

    - **job_id** (*string*)

        任务标识符。

    - **snapshot_name** (*string*)

        正在恢复的快照。

    - **db_name** (*string*)

        目标 Database。

    - **collection_name** (*string*)

        目标 Collection 名称。

    - **state** (*RestoreSnapshotState*)

        当前任务状态。可能的值包括 **RestoreSnapshotNone**、**RestoreSnapshotPending**、**RestoreSnapshotExecuting**、**RestoreSnapshotCompleted** 和 **RestoreSnapshotFailed**。

    - **progress** (*number*)

        完成百分比，为 **0** 到 **100** 之间的整数。

    - **reason** (*string*)

        当 **state** 为 **RestoreSnapshotFailed** 时，表示失败原因；否则为空字符串。

    - **start_time** (*string*)

        任务开始的时间。

    - **time_cost** (*string*)

        任务开始以来的总耗时。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** (*number*)

        表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** (*string* | *number*)

        表示已发生错误的错误码。如果此操作成功，则其值保持为 **Success**。

    - **reason** (*string*)

        表示所报告错误原因的说明。如果此操作成功，则其值保持为空字符串。

</NextChannel>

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

const res = await client.getRestoreSnapshotState({
    job_id: 'job_12345',
});
```
