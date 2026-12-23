---
title: "pushClientCommand() | Node.js"
slug: /node/node/Client-pushClientCommand
sidebar_label: "pushClientCommand()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "为所选客户端或 Database 将遥测命令加入队列，并在其下次心跳时发送。 | Node.js"
type: origin
token: shared-Client-pushClientCommand
sidebar_position: 5
keywords: 
  - pushClientCommand
  - 遥测命令
  - target_client_id
  - target_database
  - MilvusClient
displayed_sidebar: nodeSidebar

---

# pushClientCommand()

此操作会为所选客户端或 Database 将遥测命令加入队列。目标客户端会在下一次遥测心跳时收到已加入队列的命令。当服务器上启用授权时，此操作需要 root 连接。

```javascript
await milvusClient.pushClientCommand(data: PushClientCommandReq)
```

## 请求语法\{#request-syntax}

```javascript
await milvusClient.pushClientCommand({
    command_type: string,
    payload?: Uint8Array | string,
    target_client_id?: string,
    target_database?: string,
    ttl_seconds?: number | string,
    persistent?: boolean,
    timeout?: number,
})
```

**参数：**

- **command_type**（*string*）

    **[必需]**

    要推送的遥测命令的类型。

- **payload**（*Uint8Array* | *string*）

    以字节或 base64 字符串表示的命令有效负载。可选。

- **target_client_id**（*string*）

    接收该命令的客户端的 ID。可选。

    此值必须与目标客户端通过其遥测心跳上报的 ID 一致——已禁用遥测或尚未上报心跳的客户端无法接收该命令。建议使用在目标客户端上配置的稳定 `clientId`，因为客户端每次重启时，随机生成的 ID 都会发生变化。

- **target_database**（*string*）

    其已连接的客户端将接收此命令的 Database。可选。

- **ttl_seconds**（*number* | *string*）

    命令的生存时间，以秒为单位。可选。

- **persistent**（*boolean*）

    命令是否持久化，直到被执行或移除。可选。

- **timeout**（*number*）

    允许 RPC 执行的可选时长，单位为毫秒。如果将其设置为 `undefined`，客户端会一直等待，直到服务器响应或发生错误。该值默认为 `undefined`。

**返回类型：**

*Promise&lt;PushClientCommandResponse&gt;*

此方法返回一个 promise，该 promise 解析为 **PushClientCommandResponse** 对象。

```javascript
{
    status:  ResStatus,
    command_id: string
}
```

**参数：**

- **command_id**（*string*）

    已加入队列的命令的标识符，由服务器生成。将此值传递给 `deleteClientCommand()` 以移除该命令。没有任何操作会列出队列中的命令，因此，如果您之后可能需要移除该命令，请保留此值。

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

const res = await client.pushClientCommand({
    command_type: 'SetDatabase',
    target_database: 'my_db',
});
console.log(res.command_id);
```
