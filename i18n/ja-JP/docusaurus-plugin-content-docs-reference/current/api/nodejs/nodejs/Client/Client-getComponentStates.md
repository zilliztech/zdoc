---
title: "getComponentStates() | Node.js"
slug: /node/node/Client-getComponentStates
sidebar_label: "getComponentStates()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "プロキシのコンポーネント状態（自身の状態とサブコンポーネントの状態を含む）を取得します。 | Node.js"
type: origin
token: shared-Client-getComponentStates
sidebar_position: 4
keywords: 
  - getComponentStates
  - コンポーネント状態
  - プロキシ
  - ヘルス
  - MilvusClient
displayed_sidebar: nodeSidebar

---

# getComponentStates()

この操作は、プロキシのコンポーネント状態を取得します。

```javascript
await milvusClient.getComponentStates(data?: GrpcTimeOut)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.getComponentStates({
    timeout?: number,
    client_request_id?: string,
})
```

**パラメーター：**

- **timeout** (*number*)

    RPC に許容される時間をミリ秒単位で指定するオプションです。`undefined` に設定すると、クライアントはサーバーが応答するかエラーが発生するまで待機し続けます。デフォルト値は `undefined` です。

- **client_request_id** (*string*)

    リクエストの追跡と、ログまたはトレースの関連付けに使用する、呼び出し元が指定するオプションの ID です。SDK はこれを `client-request-id` gRPC メタデータヘッダーとして送信し、ID を生成することはありません。リクエストごとに、UUID などの一意の値を使用してください。OpenTelemetry のトレース ID 形式（32 文字の小文字 16 進数）の値は、クライアントのテレメトリーでもトレース ID として使用されます。

**戻り値：**

*Promise&lt;GetComponentStatesResponse&gt;*

このメソッドは、**GetComponentStatesResponse** オブジェクトに解決される Promise を返します。

```javascript
{
    status:  ResStatus,
    state: MilvusComponentInfo | null,
    subcomponent_states: MilvusComponentInfo[]
}
```

**パラメーター：**

- **state** (*MilvusComponentInfo* | *null*)

    プロキシコンポーネント自体の状態です。各 **MilvusComponentInfo** には、以下のメンバーがあります。

    - **nodeID** (*string*)

        コンポーネントノードの ID です。

    - **role** (*string*)

        コンポーネントのロールです（例：`proxy`）。

    - **state_code** (*string*)

        コンポーネントの現在の状態です。指定できる値は **Initializing**、**Healthy**、**Abnormal**、**StandBy**、および **Stopping** です。

    - **extra_info** (*KeyValuePair&lt;string, string&gt;[]*)

        コンポーネントによって報告される追加のキーと値の情報です。

- **subcomponent_states** (*MilvusComponentInfo[]*)

    プロキシのサブコンポーネントの状態です。各エントリは、上記のメンバーを持つ **MilvusComponentInfo** です。

- **ResStatus**

    **ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコードです。この操作が成功した場合、値は **0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコードです。この操作が成功した場合、値は **Success** のままです。

    - **reason** (*string*)

        報告されたエラーの理由を示す文字列です。この操作が成功した場合、空の文字列のままです。

**例外：**

- **Error**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.getComponentStates();
console.log(res.state);
```
