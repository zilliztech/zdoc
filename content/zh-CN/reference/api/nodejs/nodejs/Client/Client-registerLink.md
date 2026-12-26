---
title: "registerLink() | Node.js"
slug: /node/node/Client-registerLink
sidebar_label: "registerLink()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "调用旧版代理链接注册 RPC，并在提供代理地址时返回该地址。 | Node.js"
type: origin
token: shared-Client-registerLink
sidebar_position: 11
keywords: 
  - registerLink
  - 旧版代理链接注册
  - client_request_id
  - RegisterLinkResponse
  - ResStatus
  - MilvusClient
  - node.js SDK
displayed_sidebar: nodeSidebar

---

# registerLink()

此操作调用旧版代理链接注册 RPC。

```javascript
await milvusClient.registerLink(data?: GrpcTimeOut)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.registerLink({
    timeout?: number,
    client_request_id?: string,
})
```

**参数：**

- **timeout** (*number*)

    用于 RPC 的可选时长，单位为毫秒。如果将其设置为 `undefined`，客户端会持续等待，直到服务器响应或发生错误。默认值为 `undefined`。

- **client_request_id** (*string*)

    用于请求跟踪以及日志或跟踪关联的可选调用方提供 ID。SDK 会将其作为 `client-request-id` gRPC 元数据标头发送，且绝不会自行生成。请为每个请求使用唯一值，例如 UUID。OpenTelemetry trace-ID 形式的值（32 个小写十六进制字符）也会被客户端遥测用作 trace ID。

**返回：**

*Promise&lt;RegisterLinkResponse&gt;*

此方法返回一个 promise，解析为 **RegisterLinkResponse** 对象。

```javascript
{
    status:  ResStatus,
    address: { ip: string, port: string } | null
}
```

**参数：**

- **address** (*\{ ip: string, port: string }* | *null*)

    代理链接注册返回的地址（如果提供）。

- **ResStatus**

    一个 **ResStatus** 对象。

    - **code** (*number*)

        表示操作结果的代码。如果此操作成功，该值保持为 **0**。

    - **error_code** (*string* | *number*)

        表示已发生错误的错误代码。如果此操作成功，该值保持为 **Success**。

    - **reason** (*string*)

        用于说明所报告错误的原因。如果此操作成功，该值保持为空字符串。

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

const res = await client.registerLink();
console.log(res.address);
```
