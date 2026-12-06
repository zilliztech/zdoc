---
title: "getRestoreSnapshotState() | Node.js"
slug: /node/node/Snapshot-getRestoreSnapshotState
sidebar_label: "getRestoreSnapshotState()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、スナップショット復元ジョブの状態を確認します。restoreSnapshot() によって返される jobid を使用します。 | Node.js"
type: docx
token: IHY0di5uzooBe8xOCJqci9vinNh
sidebar_position: 4
keywords: 
  - コンテキストウィンドウ
  - 自然言語検索
  - 類似検索
  - マルチモーダル RAG
  - zilliz
  - zilliz cloud
  - クラウド
  - getRestoreSnapshotState()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# getRestoreSnapshotState()

この操作は、スナップショット復元ジョブの状態を確認します。restoreSnapshot() によって返される job_id を使用します。

```javascript
await milvusClient.getRestoreSnapshotState(data: GetRestoreSnapshotStateReq)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.getRestoreSnapshotState({
    job_id: number | string,
    timeout?: number,
    client_request_id?: string,
})
```

**パラメーター:**

<NextChannel action="exclude">

- **job_id** (*number | string*) -
**[必須]**
restoreSnapshot() によって返される復元ジョブ ID です。

- **timeout** (*number*) -
RPC に許可する時間をミリ秒単位で指定するオプションです。undefined に設定した場合、クライアントはサーバーが応答するかエラーが発生するまで待機し続けます。デフォルトは undefined です。

- **client_request_id** (*string*) -
リクエスト追跡用のトレース ID です。任意です。

</NextChannel>

<NextChannel action="include">

- **job_id** (*number | string*)
**[必須]**
restoreSnapshot() によって返される復元ジョブ ID です。

- **timeout** (*number*)
RPC に許可する時間をミリ秒単位で指定するオプションです。undefined に設定した場合、クライアントはサーバーが応答するかエラーが発生するまで待機し続けます。デフォルトは undefined です。

- **client_request_id** (*string*)
呼び出し元が指定する省略可能な ID で、リクエストの追跡およびログまたはトレースの関連付けに使用します。SDK はこれを `client-request-id` gRPC メタデータヘッダーとして送信し、自動生成は行いません。リクエストごとに UUID などの一意の値を使用してください。OpenTelemetry のトレース ID 形式（小文字 16 進数 32 文字）の値も、クライアントテレメトリーでトレース ID として使用されます。

</NextChannel>

**戻り値:**

*Promise&lt;GetRestoreSnapshotStateResponse&gt;*

このメソッドは、**GetRestoreSnapshotStateResponse** オブジェクトに解決される Promise を返します。

```javascript
{
    info: RestoreSnapshotJobInfo,
    status:  ResStatus
}
```

**パラメーター:**

<NextChannel action="exclude">

- **info** (*[RestoreSnapshotJobInfo](./Snapshot-RestoreSnapshotJobInfo)*) -

</NextChannel>

<NextChannel action="include">

- **info** (*[RestoreSnapshotJobInfo](./Snapshot-RestoreSnapshotJobInfo)*)

</NextChannel>

復元ジョブの現在の状態です。

<NextChannel action="exclude">

    - **job_id** (*string*) -

        ジョブの識別子です。

    - **snapshot_name** (*string*) -

        復元対象のスナップショットです。

    - **db_name** (*string*) -

        対象のデータベースです。

    - **collection_name** (*string*) -

        対象のコレクション名です。

    - **state** (*RestoreSnapshotState*) -

        現在のジョブ状態です。取り得る値は **RestoreSnapshotNone**、**RestoreSnapshotPending**、**RestoreSnapshotExecuting**、**RestoreSnapshotCompleted**、**RestoreSnapshotFailed** です。

    - **progress** (*number*) -

        **0** から **100** までの整数で表される完了率です。

    - **reason** (*string*) -

        **state** が **RestoreSnapshotFailed** の場合の失敗理由です。それ以外の場合は空文字列です。

    - **start_time** (*string*) -

        ジョブが開始された時刻です。

    - **time_cost** (*string*) -

        ジョブ開始からの総経過時間です。

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*) -

        操作結果を示すコードです。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*) -

        発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*) -

        報告されたエラーの理由を示す理由です。この操作が成功した場合は空文字列のままです。

</NextChannel>

<NextChannel action="include">

    - **job_id** (*string*)

        ジョブの識別子です。

    - **snapshot_name** (*string*)

        復元対象のスナップショットです。

    - **db_name** (*string*)

        対象のデータベースです。

    - **collection_name** (*string*)

        対象のコレクション名です。

    - **state** (*RestoreSnapshotState*)

        現在のジョブ状態です。取り得る値は **RestoreSnapshotNone**、**RestoreSnapshotPending**、**RestoreSnapshotExecuting**、**RestoreSnapshotCompleted**、**RestoreSnapshotFailed** です。

    - **progress** (*number*)

        **0** から **100** までの整数で表される完了率です。

    - **reason** (*string*)

        **state** が **RestoreSnapshotFailed** の場合の失敗理由です。それ以外の場合は空文字列です。

    - **start_time** (*string*)

        ジョブが開始された時刻です。

    - **time_cost** (*string*)

        ジョブ開始からの総経過時間です。

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコードです。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*)

        報告されたエラーの理由を示す理由です。この操作が成功した場合は空文字列のままです。

</NextChannel>

**例外:**

- **Error**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.getRestoreSnapshotState({
    job_id: 'job_12345',
});
```
