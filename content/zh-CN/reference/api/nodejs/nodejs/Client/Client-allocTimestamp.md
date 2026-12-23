---
title: "allocTimestamp() | Node.js"
slug: /node/node/Client-allocTimestamp
sidebar_label: "allocTimestamp()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从 Proxy 分配一个 Milvus 混合逻辑时间戳，并将其以十进制字符串形式返回。 | Node.js"
type: origin
token: shared-Client-allocTimestamp
sidebar_position: 1
keywords: 
  - allocTimestamp
  - 混合逻辑时间戳
  - 时间戳
  - MilvusClient
  - Node.js SDK
displayed_sidebar: nodeSidebar

---

# allocTimestamp()

此操作会从 Proxy 分配一个 Milvus 混合逻辑时间戳。

```javascript
await milvusClient.allocTimestamp(data?: GrpcTimeOut)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.allocTimestamp({
    timeout?: number,
    client_request_id?: string,
})
```

**参数：**

- **timeout** （*number*）

    可选的 RPC 允许时长，单位为毫秒。如果将其设置为 `undefined`，客户端会持续等待，直到服务器响应或发生错误。该值默认为 `undefined`。

- **client_request_id** （*string*）

    由调用方提供的可选 ID，用于请求跟踪以及日志或追踪关联。SDK 会将其作为 `client-request-id` gRPC 元数据标头发送，且从不会自动生成该值。请为每个请求使用唯一值，例如 UUID。采用 OpenTelemetry 追踪 ID 格式（32 个小写十六进制字符）的值也会被客户端遥测用作追踪 ID。

**返回：**

*Promise&lt;AllocTimestampResponse&gt;*

此方法返回一个 Promise，其会解析为 **AllocTimestampResponse** 对象。

```javascript
{
    status:  ResStatus,
    timestamp: string
}
```

**参数：**

- **timestamp** （*string*）

    Milvus 混合逻辑时间戳，默认以十进制字符串形式返回。

- **ResStatus**

    **ResStatus** 对象。

    - **code** （*number*）

        指示操作结果的代码。如果操作成功，该值保持为 **0**。

    - **error_code** （*string* | *number*）

        指示所发生错误的错误码。如果操作成功，该值保持为 **Success**。

    - **reason** （*string*）

        指示所报告错误的原因。如果操作成功，该值保持为空字符串。

**异常：**

- **Error**

    在此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.allocTimestamp();
console.log(res.timestamp);
```
