---
title: "pinSnapshotData() | Node.js"
slug: /node/node/Snapshot-pinSnapshotData
sidebar_label: "pinSnapshotData()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、スナップショットデータがガベージコレクションされないように固定します。これを使用して、スナップショットを復元できる状態に維持します。 | Node.js"
type: docx
token: Bx6FdwVlUoqZjVxZwSFcnUr2nDe
sidebar_position: 7
keywords: 
  - Agentic RAG
  - rag llm architecture
  - private llms
  - nn search
  - zilliz
  - zilliz cloud
  - cloud
  - pinSnapshotData()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# pinSnapshotData()

この操作は、スナップショットデータを固定してガベージコレクションの対象にならないようにします。スナップショットを復元可能な状態に維持するために使用します。

```javascript
await milvusClient.pinSnapshotData(data: PinSnapshotDataReq)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.pinSnapshotData({
    collection_name: string,
    snapshot_name: string,
    ttl_seconds?: number | string,
    db_name?: string,
    timeout?: number,
    client_request_id?: string,
})
```

**パラメータ:**

<NextChannel action="exclude">

- **collection_name** (*string*) -
**[REQUIRED]**
スナップショットが属するコレクションの名前です。

- **snapshot_name** (*string*) -
**[REQUIRED]**
固定するスナップショットの名前です。

- **ttl_seconds** (*number | string*) -
ピン TTL（秒単位）を指定するオプションです。指定しない場合、スナップショットは無期限に固定されます。

- **db_name** (*string*) -
データベースの名前です。省略可能です。

- **timeout** (*number*) -
RPC に許容される時間をミリ秒単位で指定します。省略可能です。undefined に設定すると、サーバーが応答するかエラーが発生するまでクライアントは待機します。デフォルトは undefined です。

- **client_request_id** (*string*) -
リクエスト追跡用のトレース ID です。省略可能です。

</NextChannel>

<NextChannel action="include">

- **collection_name** (*string*)
**[REQUIRED]**
スナップショットが属するコレクションの名前です。

- **snapshot_name** (*string*)
**[REQUIRED]**
固定するスナップショットの名前です。

- **ttl_seconds** (*number | string*)
ピン TTL（秒単位）を指定するオプションです。指定しない場合、スナップショットは無期限に固定されます。

- **db_name** (*string*)
データベースの名前です。省略可能です。

- **timeout** (*number*)
RPC に許容される時間をミリ秒単位で指定します。省略可能です。undefined に設定すると、サーバーが応答するかエラーが発生するまでクライアントは待機します。デフォルトは undefined です。

- **client_request_id** (*string*)
リクエストの追跡およびログまたはトレースの関連付けに使用する、呼び出し元が指定する省略可能な ID です。SDK はこれを `client-request-id` gRPC メタデータヘッダーとして送信し、自動生成することはありません。UUID など、リクエストごとに一意の値を使用してください。OpenTelemetry のトレース ID 形式（小文字の 16 進数 32 文字）の値は、クライアントテレメトリーによってトレース ID としても使用されます。

</NextChannel>

**戻り値:**

*Promise&lt;PinSnapshotDataResponse&gt;*

このメソッドは、**PinSnapshotDataResponse** オブジェクトに解決される promise を返します。

```javascript
{
    pin_id: string,
    status:  ResStatus
}
```

**パラメータ:**

<NextChannel action="exclude">

- **pin_id** (*string*) -
ピンリースの識別子です。TTL の有効期限が切れる前にピンを解放するには、この値を `unpinSnapshotData()` に渡します。

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*) -

        操作結果を示すコードです。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*) -

        発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*) -

        報告されたエラーの理由を示します。この操作が成功した場合は空文字列のままです。

</NextChannel>

<NextChannel action="include">

- **pin_id** (*string*)
ピンリースの識別子です。TTL の有効期限が切れる前にピンを解放するには、この値を `unpinSnapshotData()` に渡します。

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコードです。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*)

        報告されたエラーの理由を示します。この操作が成功した場合は空文字列のままです。

</NextChannel>

**例外:**

- **Error**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.pinSnapshotData({
    collection_name: 'my_collection',
    snapshot_name: 'snapshot_2024_01',
});
```
