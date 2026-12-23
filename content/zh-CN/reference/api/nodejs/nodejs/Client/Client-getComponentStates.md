---
title: "getComponentStates() | Node.js"
slug: /node/node/Client-getComponentStates
sidebar_label: "getComponentStates()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "获取代理的组件状态，包括其自身状态及其子组件的状态。 | Node.js"
type: origin
token: shared-Client-getComponentStates
sidebar_position: 4
keywords: 
  - getComponentStates
  - 组件状态
  - 代理
  - 健康状态
  - MilvusClient
displayed_sidebar: nodeSidebar

---

# getComponentStates()

此操作会获取代理的组件状态。

```javascript
await milvusClient.getComponentStates(data?: GrpcTimeOut)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.getComponentStates({
    timeout?: number,
    client_request_id?: string,
})
```

**参数：**

- **timeout** （*number*）

    允许 RPC 执行的可选时长，以毫秒为单位。如果将其设置为 `undefined`，客户端会一直等待，直到服务器响应或发生错误。该值默认为 `undefined`。

- **client_request_id** （*string*）

    调用方提供的可选 ID，用于请求跟踪以及日志或链路追踪关联。SDK 会将其作为 `client-request-id` gRPC 元数据标头发送，并且绝不会自行生成该值。请为每个请求使用唯一值，例如 UUID。采用 OpenTelemetry trace-ID 格式的值（32 个小写十六进制字符）也会由客户端遥测用作 trace ID。

**返回：**

*Promise&lt;GetComponentStatesResponse&gt;*

此方法返回一个 promise，解析为 **GetComponentStatesResponse** 对象。

```javascript
{
    status:  ResStatus,
    state: MilvusComponentInfo | null,
    subcomponent_states: MilvusComponentInfo[]
}
```

**参数：**

- **state** （*MilvusComponentInfo* | *null*）

    代理组件自身的状态。每个 **MilvusComponentInfo** 均包含以下成员：

    - **nodeID** （*string*）

        组件节点的 ID。

    - **role** （*string*）

        组件的角色（例如 `proxy`）。

    - **state_code** （*string*）

        组件的当前状态。可选值为 **Initializing**、**Healthy**、**Abnormal**、**StandBy** 和 **Stopping**。

    - **extra_info** （*KeyValuePair&lt;string, string&gt;[]*）

        组件报告的额外键值信息。

- **subcomponent_states** （*MilvusComponentInfo[]*）

    代理子组件的状态。每个条目都是一个 **MilvusComponentInfo**，包含上述成员。

- **ResStatus**

    一个 **ResStatus** 对象。

    - **code** （*number*）

        表示操作结果的代码。如果此操作成功，该值保持为 **0**。

    - **error_code** （*string* | *number*）

        表示已发生错误的错误代码。如果此操作成功，该值保持为 **Success**。

    - **reason** （*string*）

        表示所报告错误原因的说明。如果此操作成功，该值保持为空字符串。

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

const res = await client.getComponentStates();
console.log(res.state);
```
