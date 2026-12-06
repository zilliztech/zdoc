---
title: "listRestoreSnapshotJobs() | Node.js"
slug: /node/node/Snapshot-listRestoreSnapshotJobs
sidebar_label: "listRestoreSnapshotJobs()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、すべてのスナップショットリストアジョブを一覧表示します。対象のコレクション名とデータベース名でフィルターできます。 | Node.js"
type: docx
token: TIXDdW1BmoPA3FxX0ONczHFqnKf
sidebar_position: 5
keywords: 
  - Retrieval Augmented Generation
  - Large language model
  - Vectorization
  - k nearest neighbor algorithm
  - zilliz
  - zilliz cloud
  - cloud
  - listRestoreSnapshotJobs()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# listRestoreSnapshotJobs()

この操作は、すべてのスナップショットリストアジョブを一覧表示します。対象のコレクション名とデータベース名でフィルターできます。

```javascript
await milvusClient.listRestoreSnapshotJobs(data?: ListRestoreSnapshotJobsReq)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.listRestoreSnapshotJobs({
    collection_name?: string,
    db_name?: string,
    timeout?: number,
    client_request_id?: string,
})
```

**パラメーター:**

<NextChannel action="exclude">

- **collection_name** (*string*) -
対象のコレクション名でフィルターするためのオプションです。

- **db_name** (*string*) -
データベース名でフィルターするためのオプションです。

- **timeout** (*number*) -
RPC の実行を許可する時間をミリ秒単位で指定するオプションです。undefined に設定した場合、クライアントはサーバーが応答するかエラーが発生するまで待機し続けます。デフォルトは undefined です。

- **client_request_id** (*string*) -
リクエスト追跡用のトレース ID です。任意です。

</NextChannel>

<NextChannel action="include">

- **collection_name** (*string*)
対象のコレクション名でフィルターするためのオプションです。

- **db_name** (*string*)
データベース名でフィルターするためのオプションです。

- **timeout** (*number*)
RPC の実行を許可する時間をミリ秒単位で指定するオプションです。undefined に設定した場合、クライアントはサーバーが応答するかエラーが発生するまで待機し続けます。デフォルトは undefined です。

- **client_request_id** (*string*)
呼び出し元が指定するオプションの ID で、リクエストの追跡およびログまたはトレースの相関付けに使用します。SDK はこれを `client-request-id` gRPC メタデータヘッダーとして送信し、自動生成することはありません。リクエストごとに UUID などの一意の値を使用してください。OpenTelemetry のトレース ID 形式（32 文字の小文字の 16 進数）の値は、クライアントのテレメトリでもトレース ID として使用されます。

</NextChannel>

**戻り値:**

*Promise&lt;ListRestoreSnapshotJobsResponse&gt;*

このメソッドは、**ListRestoreSnapshotJobsResponse** オブジェクトに解決される promise を返します。

```javascript
{
    jobs: RestoreSnapshotJobInfo[],
    status:  ResStatus
}
```

**パラメーター:**

<NextChannel action="exclude">

- **jobs** (*[RestoreSnapshotJobInfo](./Snapshot-RestoreSnapshotJobInfo)[]*) -

</NextChannel>

<NextChannel action="include">

- **jobs** (*[RestoreSnapshotJobInfo](./Snapshot-RestoreSnapshotJobInfo)[]*)

</NextChannel>

要求されたデータベースフィルターとコレクションフィルターに一致するリストアジョブの一覧です。[RestoreSnapshotJobInfo](./Snapshot-RestoreSnapshotJobInfo) の完全なフィールドリファレンスについては、`getRestoreSnapshotState()` のドキュメントを参照してください。

<NextChannel action="exclude">

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*) -

        操作結果を示すコードです。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*) -

        発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*) -

        報告されたエラーの理由を示す理由です。この操作が成功した場合は空の文字列のままです。

</NextChannel>

<NextChannel action="include">

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコードです。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*)

        報告されたエラーの理由を示す理由です。この操作が成功した場合は空の文字列のままです。

</NextChannel>

**例外:**

- **Error**

    この操作中に何らかのエラーが発生した場合、この例外が発生します。

## 例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.listRestoreSnapshotJobs({
    collection_name: 'restored_collection',
});
```
