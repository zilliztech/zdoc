---
title: "restoreSnapshot() | Node.js"
slug: /node/node/Snapshot-restoreSnapshot
sidebar_label: "restoreSnapshot()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会从快照将一个 Collection 恢复到新的或现有 Collection。 | Node.js"
type: docx
token: PpuUdB9bLoL1UUxfIH4cxXkXnSb
sidebar_position: 8
keywords: 
  - 自然语言处理
  - AI 聊天机器人
  - 余弦距离
  - 什么是向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - restoreSnapshot()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# restoreSnapshot()

此操作会从快照将一个 Collection 恢复到新的或现有 Collection。

```javascript
await milvusClient.restoreSnapshot(data: RestoreSnapshotReq)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.restoreSnapshot({
    snapshot_name: string,
    source_collection_name: string,
    target_collection_name: string,
    source_db_name?: string,
    target_db_name?: string,
    timeout?: number,
    client_request_id?: string,
})
```

**参数：**

<NextChannel action="exclude">

- **snapshot_name** (*string*) -
**[必需]**
要从中恢复的快照的名称。

- **source_collection_name** (*string*) -
**[必需]**
源 Collection 的名称。

- **target_collection_name** (*string*) -
**[必需]**
要恢复到其中的目标 Collection 的名称。

- **source_db_name** (*string*) -
源 Database 名称。可选。

- **target_db_name** (*string*) -
目标 Database 名称。可选。

- **timeout** (*number*) -
可选，允许 RPC 的时长，单位为毫秒。如果将其设置为 undefined，客户端会持续等待，直到服务器响应或发生错误。该值默认为 undefined。

- **client_request_id** (*string*) -
用于请求跟踪的跟踪 ID。可选。

</NextChannel>

<NextChannel action="include">

- **snapshot_name** (*string*)
**[必需]**
要从中恢复的快照的名称。

- **source_collection_name** (*string*)
**[必需]**
源 Collection 的名称。

- **target_collection_name** (*string*)
**[必需]**
要恢复到其中的目标 Collection 的名称。

- **source_db_name** (*string*)
源 Database 名称。可选。

- **target_db_name** (*string*)
目标 Database 名称。可选。

- **timeout** (*number*)
可选，允许 RPC 的时长，单位为毫秒。如果将其设置为 undefined，客户端会持续等待，直到服务器响应或发生错误。该值默认为 undefined。

- **client_request_id** (*string*)
可选，由调用方提供的 ID，用于请求跟踪以及日志或跟踪关联。SDK 会将其作为 `client-request-id` gRPC 元数据标头发送，且绝不会自动生成。请为每个请求使用唯一值，例如 UUID。客户端遥测还会将符合 OpenTelemetry 跟踪 ID 形式的值（32 个小写十六进制字符）用作跟踪 ID。

</NextChannel>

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

<NextChannel action="exclude">

- **job_id** (*string*) -
异步恢复作业的标识符。将此值传递给 `getRestoreSnapshotState()` 以轮询完成情况。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code**（*number*）-

        指示操作结果的代码。如果此操作成功，则该值保持为 **0**。

    - **error_code**（*string* | *number*）-

        指示所发生错误的错误代码。如果此操作成功，则该值保持为 **Success**。

    - **reason**（*string*）-

        指示所报告错误原因的 reason 值。如果此操作成功，则该值保持为空字符串。

</NextChannel>

<NextChannel action="include">

- **job_id** (*string*)
异步恢复作业的标识符。将此值传递给 `getRestoreSnapshotState()` 以轮询完成情况。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** (*number*)

        指示操作结果的代码。如果此操作成功，则该值保持为 **0**。

    - **error_code** (*string* | *number*)

        指示所发生错误的错误代码。如果此操作成功，则该值保持为 **Success**。

    - **reason** (*string*)

        指示所报告错误原因的 reason 值。如果此操作成功，则该值保持为空字符串。

</NextChannel>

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

const res = await client.restoreSnapshot({
    snapshot_name: 'snapshot_2024_01',
    source_collection_name: 'my_collection',
    target_collection_name: 'restored_collection',
});
```
