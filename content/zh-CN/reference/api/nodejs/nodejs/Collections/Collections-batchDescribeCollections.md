---
title: "batchDescribeCollections() | Node.js"
slug: /node/node/Collections-batchDescribeCollections
sidebar_label: "batchDescribeCollections()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作通过一次调用检索多个 Collection 的 Schema 和元数据。 | Node.js"
type: docx
token: ByKKdHVcAojjyZxKK3PciOTVnQg
sidebar_position: 23
keywords: 
  - AI Agent
  - 语义搜索
  - 异常检测
  - sentence transformers
  - zilliz
  - zilliz cloud
  - cloud
  - batchDescribeCollections()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# batchDescribeCollections()

此操作通过一次调用检索多个 Collection 的 Schema 和元数据。

```javascript
await milvusClient.batchDescribeCollections(data: BatchDescribeCollectionReq)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.batchDescribeCollections({
    collection_names: string[],
    db_name?: string,
    collectionIDs?: number[],
    timeout?: number,
    client_request_id?: string,
})
```

**参数：**

<NextChannel action="exclude">

- **collection_names** （*string[]*） -
**[必需]**
要描述的 Collection 的名称。

- **db_name** （*string*） -
Database 名称。可选。

- **collectionIDs** （*number[]*） -
要描述的 Collection 的 ID。可选。

- **timeout** （*number*） -
允许 RPC 执行的可选时长，单位为毫秒。如果将其设置为 undefined，客户端会持续等待，直到服务器响应或发生错误。默认为 undefined。

- **client_request_id** （*string*） -
用于请求跟踪的追踪 ID。可选。

</NextChannel>

<NextChannel action="include">

- **collection_names** （*string[]*）
**[必需]**
要描述的 Collection 的名称。

- **db_name** （*string*）
Database 名称。可选。

- **collectionIDs** （*number[]*）
要描述的 Collection 的 ID。可选。

- **timeout** （*number*）
允许 RPC 执行的可选时长，单位为毫秒。如果将其设置为 undefined，客户端会持续等待，直到服务器响应或发生错误。默认为 undefined。

- **client_request_id** （*string*）
一个可选的、由调用方提供的 ID，用于请求跟踪以及日志或追踪关联。SDK 会将其作为 `client-request-id` gRPC 元数据头发送，并且绝不会生成该 ID。请为每个请求使用唯一值，例如 UUID。采用 OpenTelemetry trace-ID 形式的值（32 个小写十六进制字符）也会被客户端遥测用作追踪 ID。

</NextChannel>

**返回：**

*Promise&lt;BatchDescribeCollectionResponse&gt;*

此方法返回一个 promise，解析为 **BatchDescribeCollectionResponse** 对象。

```javascript
{
    responses: DescribeCollectionResponse[],
    status:  ResStatus
}
```

**参数：**

<NextChannel action="exclude">

- **responses** （*DescribeCollectionResponse[]*） -
包含每个所请求的 Collection 的 Schema 和元数据的数组。条目顺序与输入 Collection 名称的顺序相同。有关 **DescribeCollectionResponse** 的完整字段参考，请参阅 `describeCollection()` 文档。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** (*number*) -

        表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** (*string* | *number*) -

        表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。

    - **reason** (*string*) -

        表示所报告错误原因的原因。如果此操作成功，则其值保持为空字符串。

</NextChannel>

<NextChannel action="include">

- **responses** （*DescribeCollectionResponse[]*）
包含每个所请求的 Collection 的 Schema 和元数据的数组。条目顺序与输入 Collection 名称的顺序相同。有关 **DescribeCollectionResponse** 的完整字段参考，请参阅 `describeCollection()` 文档。

- **ResStatus**
一个 **ResStatus** 对象。

    - **code** (*number*)

        表示操作结果的代码。如果此操作成功，则其值保持为 **0**。

    - **error_code** (*string* | *number*)

        表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。

    - **reason** (*string*)

        表示所报告错误原因的原因。如果此操作成功，则其值保持为空字符串。

</NextChannel>

**异常：**

- **Error**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.batchDescribeCollections({
    collection_names: ['my_collection', 'hello_milvus'],
});
```
