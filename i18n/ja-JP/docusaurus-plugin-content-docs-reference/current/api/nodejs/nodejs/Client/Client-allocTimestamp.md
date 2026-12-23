---
title: "allocTimestamp() | Node.js"
slug: /node/node/Client-allocTimestamp
sidebar_label: "allocTimestamp()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "プロキシから Milvus のハイブリッド論理タイムスタンプを割り当て、10 進数の文字列として返します。 | Node.js"
type: origin
token: shared-Client-allocTimestamp
sidebar_position: 1
keywords: 
  - allocTimestamp
  - ハイブリッド論理タイムスタンプ
  - タイムスタンプ
  - MilvusClient
  - node.js SDK
displayed_sidebar: nodeSidebar

---

# allocTimestamp()

この操作は、プロキシから Milvus のハイブリッド論理タイムスタンプを割り当てます。

```javascript
await milvusClient.allocTimestamp(data?: GrpcTimeOut)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.allocTimestamp({
    timeout?: number,
    client_request_id?: string,
})
```

**パラメーター：**

- **timeout** (*number*)

    RPC に許容される時間をミリ秒単位で指定します。省略可能です。`undefined` に設定した場合、クライアントはサーバーから応答があるかエラーが発生するまで待ち続けます。デフォルトは `undefined` です。

- **client_request_id** (*string*)

    リクエストの追跡と、ログまたはトレースの関連付けに使用する、呼び出し元が指定する省略可能な ID です。SDK はこの ID を `client-request-id` gRPC メタデータヘッダーとして送信し、ID を生成することはありません。リクエストごとに、UUID などの一意の値を使用してください。OpenTelemetry のトレース ID 形式（小文字の 16 進数 32 文字）の値も、クライアントテレメトリーによってトレース ID として使用されます。

**戻り値：**

*Promise&lt;AllocTimestampResponse&gt;*

このメソッドは、**AllocTimestampResponse** オブジェクトに解決される promise を返します。

```javascript
{
    status:  ResStatus,
    timestamp: string
}
```

**パラメーター：**

- **timestamp** (*string*)

    Milvus のハイブリッド論理タイムスタンプです。デフォルトでは 10 進数の文字列として返されます。

- **ResStatus**

    **ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコードです。この操作が成功した場合、この値は **0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコードです。この操作が成功した場合、この値は **Success** のままです。

    - **reason** (*string*)

        報告されたエラーの理由を示します。この操作が成功した場合、空の文字列のままです。

**例外：**

- **Error**

    この操作中に何らかのエラーが発生した場合にこの例外がスローされます。

## 例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.allocTimestamp();
console.log(res.timestamp);
```
