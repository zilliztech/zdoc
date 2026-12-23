---
title: "getExportSnapshotState() | Node.js"
slug: /node/node/Snapshot-getExportSnapshotState
sidebar_label: "getExportSnapshotState()"
beta: FALSE
added_since: v3.0.6
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "エクスポートスナップショットジョブの進捗状況と、完了したバンドルのメタデータ URI を取得します。 | Node.js"
type: origin
token: shared-Snapshot-getExportSnapshotState
sidebar_position: 2
keywords: 
  - getExportSnapshotState
  - スナップショットエクスポート
  - ジョブステータス
  - job_id
  - 進捗状況
displayed_sidebar: nodeSidebar

---

# getExportSnapshotState()

この操作は、エクスポートスナップショットジョブの進捗状況と、完了したバンドルのメタデータ URI を取得します。Milvus 3.0.6 以降が必要です。

```javascript
await milvusClient.getExportSnapshotState(data: GetExportSnapshotStateReq)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.getExportSnapshotState({
    job_id: number | string,
    timeout?: number,
    client_request_id?: string,
})
```

**パラメーター:**

- **job_id** (*number* | *string*)

    **[必須]**

    `exportSnapshot()` によって返されるエクスポートジョブ ID です。

- **timeout** (*number*)

    RPC に許可する時間をミリ秒単位で指定するオプションです。`undefined` に設定した場合、クライアントはサーバーが応答するかエラーが発生するまで待機し続けます。デフォルトは `undefined` です。

- **client_request_id** (*string*)

    リクエストの追跡に使用するトレース ID です。省略可能です。

**戻り値:**

*Promise&lt;GetExportSnapshotStateResponse&gt;*

このメソッドは、**GetExportSnapshotStateResponse** オブジェクトに解決される Promise を返します。

```javascript
{
    info: ExportSnapshotJobInfo,
    status:  ResStatus
}
```

**パラメーター:**

- **info** (*ExportSnapshotJobInfo*)

    エクスポートジョブの現在の状態です。各エントリには、以下のメンバーが含まれます。

    - **job_id** (*string*)

        ジョブの識別子です。

    - **snapshot_name** (*string*)

        エクスポート対象のスナップショットです。

    - **db_name** (*string*)

        スナップショットを所有するデータベースです。

    - **collection_name** (*string*)

        スナップショットを所有するコレクションです。

    - **state** (*ExportSnapshotState*)

        現在のジョブ状態です。取り得る値は **ExportSnapshotNone**、**ExportSnapshotPending**、**ExportSnapshotExecuting**、**ExportSnapshotCompleted**、**ExportSnapshotFailed** です。

    - **progress** (*number*)

        **0** から **100** までの整数で表される完了率です。

    - **reason** (*string*)

        **state** が **ExportSnapshotFailed** の場合の失敗理由です。それ以外の場合は空文字列です。

    - **start_time** (*string*)

        ジョブが開始された時刻です。

    - **time_cost** (*string*)

        ジョブ開始からの総経過時間です。

    - **total_files** (*string*)

        エクスポートバンドル内のファイル総数です。

    - **copied_files** (*string*)

        これまでにコピーされたファイル数です。

    - **total_bytes** (*string*)

        エクスポートバンドルの合計サイズ（バイト単位）です。

    - **snapshot_metadata_uri** (*string*)

        完了したエクスポートバンドルのメタデータ URI です。

- **ResStatus**

    **ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコードです。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*)

        報告されたエラーの理由です。この操作が成功した場合は空文字列のままです。

**例外:**

- **Error**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const client = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await client.getExportSnapshotState({
    job_id: 'job_12345',
});
console.log(res.info);
```
