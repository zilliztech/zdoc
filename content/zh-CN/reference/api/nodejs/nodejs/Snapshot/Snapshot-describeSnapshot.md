---
title: "describeSnapshot() | Node.js"
slug: /node/node/Snapshot-describeSnapshot
sidebar_label: "describeSnapshot()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作用于检索特定快照的详细信息。 | Node.js"
type: docx
token: KNOwdbcYXoVwGEx8ysScLO1CnUd
sidebar_position: 2
keywords: 
  - 向量搜索算法
  - 问答系统
  - llm-as-a-judge
  - 混合向量搜索
  - zilliz
  - zilliz cloud
  - 云
  - describeSnapshot()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# describeSnapshot()

此操作检索特定快照的详细信息。

```javascript
await milvusClient.describeSnapshot(data: DescribeSnapshotReq)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.describeSnapshot({
    collection_name: string,
    snapshot_name: string,
    db_name?: string,
    timeout?: number,
    client_request_id?: string,
})
```

**参数：**

<NextChannel action="exclude">

- **collection_name** (*string*) -
**[必需]**
快照所属 Collection 的名称。

- **snapshot_name** (*string*) -
**[必需]**
要描述的快照名称。

- **db_name** (*string*) -
Database 的名称。可选。

- **timeout** (*number*) -
允许 RPC 执行的可选时长，单位为毫秒。如果将其设置为 undefined，客户端会持续等待，直到服务器响应或发生错误。默认值为 undefined。

- **client_request_id** (*string*) -
用于请求跟踪的追踪 ID。可选。

</NextChannel>

<NextChannel action="include">

- **collection_name** (*string*)
**[REQUIRED]**
快照所属 Collection 的名称。

- **snapshot_name** (*string*)
**[REQUIRED]**
要描述的快照名称。

- **db_name** (*string*)
Database 的名称。可选。

- **timeout** (*number*)
允许 RPC 执行的可选时长，单位为毫秒。如果将其设置为 undefined，客户端会持续等待，直到服务器响应或发生错误。默认值为 undefined。

- **client_request_id** (*string*)
由调用方提供的可选 ID，用于请求跟踪以及日志或追踪关联。SDK 会将其作为 `client-request-id` gRPC 元数据头发送，且绝不会自动生成该值。请为每个请求使用唯一值，例如 UUID。采用 OpenTelemetry trace-ID 形式的值（由 32 个小写十六进制字符组成）也会被客户端遥测用作 trace ID。

</NextChannel>

**返回：**

*Promise&lt;DescribeSnapshotResponse&gt;*

此方法返回一个 promise，该 promise 会解析为 **DescribeSnapshotResponse** 对象。

```javascript
{
    name: string,
    description: string,
    collection_name: string,
    partition_names: string[],
    create_ts: string,
    s3_location: string,
    status:  ResStatus
}
```

**参数：**

<NextChannel action="exclude">

- **name** (*string*) -
快照名称。

- **description** (*string*) -
创建快照时提供的描述；如果未提供，则为空字符串。

- **collection_name** (*string*) -
拥有该快照的 Collection。

- **partition_names** (*string[]*) -
快照捕获的 Partition 名称。

- **create_ts** (*string*) -
创建快照时的混合时间戳。

- **s3_location** (*string*) -
持久化存储快照数据的对象存储 URI。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** (*number*) -

        表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** (*string* | *number*) -

        表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。

    - **reason** (*string*) -

        用于说明所报告错误原因的原因。如果此操作成功，则其值保持为空字符串。

</NextChannel>

<NextChannel action="include">

- **name** (*string*)
快照名称。

- **description** (*string*)
创建快照时提供的描述；如果未提供，则为空字符串。

- **collection_name** (*string*)
拥有该快照的 Collection。

- **partition_names** (*string[]*)
快照捕获的 Partition 名称。

- **create_ts** (*string*)
创建快照时的混合时间戳。

- **s3_location** (*string*)
持久化存储快照数据的对象存储 URI。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** (*number*)

        表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** (*string* | *number*)

        表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。

    - **reason** (*string*)

        用于说明所报告错误原因的原因。如果此操作成功，则其值保持为空字符串。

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

const res = await client.describeSnapshot({
    collection_name: 'my_collection',
    snapshot_name: 'snapshot_2024_01',
});
```
