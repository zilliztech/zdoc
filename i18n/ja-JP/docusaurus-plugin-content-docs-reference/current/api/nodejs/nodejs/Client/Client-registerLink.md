---
title: "registerLink() | Node.js"
slug: /node/node/Client-registerLink
sidebar_label: "registerLink()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "レガシープロキシリンク登録 RPC を呼び出し、プロキシのアドレスが提供された場合はそれを返します。 | Node.js"
type: origin
token: shared-Client-registerLink
sidebar_position: 11
keywords: 
  - registerLink
  - レガシープロキシリンク登録
  - client_request_id
  - RegisterLinkResponse
  - ResStatus
  - MilvusClient
  - node.js SDK
displayed_sidebar: nodeSidebar

---

# registerLink()

この操作では、レガシープロキシリンク登録 RPC を呼び出します。

```javascript
await milvusClient.registerLink(data?: GrpcTimeOut)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.registerLink({
    timeout?: number,
    client_request_id?: string,
})
```

**パラメーター：**

- **timeout** (*number*)

    RPC の実行に割り当てる任意の時間（ミリ秒）です。`undefined` に設定されている場合、クライアントはサーバーが応答するかエラーが発生するまで待機し続けます。デフォルトは `undefined` です。

- **client_request_id** (*string*)

    リクエストの追跡、およびログやトレースの関連付けに使用する、呼び出し元が指定する任意の ID です。SDK はこれを `client-request-id` gRPC メタデータヘッダーとして送信し、ID を生成することはありません。リクエストごとに UUID などの一意の値を使用してください。OpenTelemetry のトレース ID 形式（32 桁の小文字 16 進数）の値は、クライアントテレメトリーでもトレース ID として使用されます。

**戻り値：**

*Promise&lt;RegisterLinkResponse&gt;*

このメソッドは、**RegisterLinkResponse** オブジェクトに解決される promise を返します。

```javascript
{
    status:  ResStatus,
    address: { ip: string, port: string } | null
}
```

**パラメーター：**

- **address** (*\{ ip: string, port: string }* | *null*)

    提供された場合に、プロキシリンク登録によって返されるアドレスです。

- **ResStatus**

    **ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコードです。この操作が成功した場合、**0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコードです。この操作が成功した場合、**Success** のままです。

    - **reason** (*string*)

        報告されたエラーの理由を示す値です。この操作が成功した場合、空の文字列のままです。

**例外：**

- **Error**

    この操作中に何らかのエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.registerLink();
console.log(res.address);
```
