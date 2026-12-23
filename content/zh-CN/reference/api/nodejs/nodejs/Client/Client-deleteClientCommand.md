---
title: "deleteClientCommand() | Node.js"
slug: /node/node/Client-deleteClientCommand
sidebar_label: "deleteClientCommand()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "移除先前排队或持久化的遥测命令，并返回 ResStatus。 | Node.js"
type: origin
token: shared-Client-deleteClientCommand
sidebar_position: 2
keywords: 
  - deleteClientCommand
  - 遥测命令
  - command_id
  - MilvusClient
  - node.js SDK
displayed_sidebar: nodeSidebar

---

# deleteClientCommand()

此操作会移除先前排队或持久化的遥测命令。当服务器上启用授权时，此操作需要 root 连接。

```javascript
await milvusClient.deleteClientCommand(data: DeleteClientCommandReq)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.deleteClientCommand({
    command_id: string,
    timeout?: number,
})
```

**参数：**

- **command_id**（*string*）

    **[必需]**

    要移除的命令的标识符，由 `pushClientCommand()` 返回。

- **timeout**（*number*）

    允许 RPC 执行的可选时长，单位为毫秒。如果将其设置为 `undefined`，客户端会一直等待，直到服务器响应或发生错误。该值默认为 `undefined`。

**返回类型：**

*Promise&lt;DeleteClientCommandResponse&gt;*

此方法返回一个 promise，该 promise 解析为 **DeleteClientCommandResponse** 对象。

```javascript
{
    status:  ResStatus
}
```

**参数：**

- **ResStatus**

    一个 **ResStatus** 对象。

    - **code**（*number*）

        表示操作结果的状态码。如果此操作成功，则该值保持为 **0**。

    - **error_code**（*string* | *number*）

        表示已发生错误的错误代码。如果此操作成功，则其值保持为 **Success**。

    - **reason**（*string*）

        用于说明所报告错误的原因。如果此操作成功，则其值保持为空字符串。

**异常：**

- **Error**

    当此操作期间发生任何错误时，会引发此异常。

## 示例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.deleteClientCommand({
    command_id: 'cmd_12345',
});
```
