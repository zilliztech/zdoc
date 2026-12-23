---
title: "pushClientCommand() | Node.js"
slug: /node/node/Client-pushClientCommand
sidebar_label: "pushClientCommand()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "選択したクライアントまたはデータベースにテレメトリーコマンドをキューに入れ、各クライアントの次回のハートビートで配信します。 | Node.js"
type: origin
token: shared-Client-pushClientCommand
sidebar_position: 5
keywords: 
  - pushClientCommand
  - テレメトリーコマンド
  - target_client_id
  - target_database
  - MilvusClient
displayed_sidebar: nodeSidebar

---

# pushClientCommand()

この操作は、選択したクライアントまたはデータベースにテレメトリーコマンドをキューに入れます。キューに入ったコマンドは、対象クライアントの次回のテレメトリーハートビートで配信されます。サーバーで認可が有効になっている場合、この操作には root 接続が必要です。

```javascript
await milvusClient.pushClientCommand(data: PushClientCommandReq)
```

## リクエスト構文\{#request-syntax}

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

**パラメーター：**

- **command_type** （*string*）

    **[必須]**

    プッシュするテレメトリーコマンドの種類です。

- **payload** （*Uint8Array* | *string*）

    バイト列または base64 文字列としてのコマンドペイロードです。省略可能です。

- **target_client_id** （*string*）

    コマンドを受信するクライアントの ID です。省略可能です。

    この値は、対象クライアントがテレメトリーハートビートで報告する ID と一致する必要があります。テレメトリーが無効になっているクライアントや、まだハートビートを報告していないクライアントは、コマンドを受信できません。ランダムに生成される ID はクライアントの再起動ごとに変わるため、対象クライアントに設定された安定した `clientId` を優先してください。

- **target_database** （*string*）

    接続しているクライアントがコマンドを受信するデータベースです。省略可能です。

- **ttl_seconds** （*number* | *string*）

    コマンドの有効期間を秒単位で表します。省略可能です。

- **persistent** （*boolean*）

    コマンドが実行されるか削除されるまで永続化するかどうかを指定します。省略可能です。

- **timeout** （*number*）

    RPC に許容する時間をミリ秒単位で指定します。省略可能です。`undefined` に設定すると、サーバーが応答するかエラーが発生するまで、クライアントは待機し続けます。既定値は `undefined` です。

**戻り値：**

*Promise&lt;PushClientCommandResponse&gt;*

このメソッドは、**PushClientCommandResponse** オブジェクトに解決される Promise を返します。

```javascript
{
    status:  ResStatus,
    command_id: string
}
```

**パラメーター：**

- **command_id** （*string*）

    キューに入ったコマンドの識別子です。サーバーによって生成されます。この値を `deleteClientCommand()` に渡すことで、コマンドを削除できます。キューに入ったコマンドを一覧表示する操作はないため、後でコマンドを削除する必要がある場合は、この値を保持してください。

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

const res = await client.pushClientCommand({
    command_type: 'SetDatabase',
    target_database: 'my_db',
});
console.log(res.command_id);
```
