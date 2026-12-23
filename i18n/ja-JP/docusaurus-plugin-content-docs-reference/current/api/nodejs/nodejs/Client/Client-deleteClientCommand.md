---
title: "deleteClientCommand() | Node.js"
slug: /node/node/Client-deleteClientCommand
sidebar_label: "deleteClientCommand()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "以前にキューに入った、または永続化されたテレメトリーコマンドを削除し、ResStatus を返します。 | Node.js"
type: origin
token: shared-Client-deleteClientCommand
sidebar_position: 2
keywords: 
  - deleteClientCommand
  - テレメトリーコマンド
  - command_id
  - MilvusClient
  - node.js SDK
displayed_sidebar: nodeSidebar

---

# deleteClientCommand()

この操作は、以前にキューに入った、または永続化されたテレメトリーコマンドを削除します。サーバーで認可が有効になっている場合、この操作には root 接続が必要です。

```javascript
await milvusClient.deleteClientCommand(data: DeleteClientCommandReq)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.deleteClientCommand({
    command_id: string,
    timeout?: number,
})
```

**パラメーター：**

- **command_id** （*string*）

    **[必須]**

    削除するコマンドの識別子です。`pushClientCommand()` によって返されます。

- **timeout** （*number*）

    RPC に許容する時間をミリ秒単位で指定します。省略可能です。`undefined` に設定すると、サーバーが応答するかエラーが発生するまで、クライアントは待機し続けます。既定値は `undefined` です。

**戻り値：**

*Promise&lt;DeleteClientCommandResponse&gt;*

このメソッドは、**DeleteClientCommandResponse** オブジェクトに解決される Promise を返します。

```javascript
{
    status:  ResStatus
}
```

**パラメーター：**

- **ResStatus**

    **ResStatus** オブジェクトです。

    - **code** （*number*）

        操作結果を示すコードです。この操作が成功した場合、**0** のままです。

    - **error_code** （*string* | *number*）

        発生したエラーを示すエラーコードです。この操作が成功した場合、**Success** のままです。

    - **reason** （*string*）

        報告されたエラーの理由を示します。この操作が成功した場合、空の文字列のままです。

**例外：**

- **Error**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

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
