---
title: "restoreExternalSnapshot() | Node.js"
slug: /node/node/Snapshot-restoreExternalSnapshot
sidebar_label: "restoreExternalSnapshot()"
beta: FALSE
added_since: v3.0.6
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "エクスポートされたスナップショットを新しいコレクションに復元し、復元ジョブ ID を返します。 | Node.js"
type: origin
token: shared-Snapshot-restoreExternalSnapshot
sidebar_position: 3
keywords: 
  - restoreExternalSnapshot
  - スナップショット復元
  - snapshot_metadata_uri
  - target_collection_name
  - MilvusClient
displayed_sidebar: nodeSidebar

---

# restoreExternalSnapshot()

この操作は、エクスポートされたスナップショットを新しいコレクションに復元し、復元ジョブ ID を返します。Milvus 3.0.6 以降が必要です。

```javascript
await milvusClient.restoreExternalSnapshot(data: RestoreExternalSnapshotReq)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.restoreExternalSnapshot({
    target_collection_name: string,
    snapshot_metadata_uri: string,
    external_spec?: string,
    db_name?: string,
    timeout?: number,
    client_request_id?: string,
})
```

**パラメーター：**

- **target_collection_name** (*string*)

    **[必須]**

    復元先となるコレクションの名前です。

- **snapshot_metadata_uri** (*string*)

    **[必須]**

    エクスポートされたスナップショットバンドルのメタデータ URI です。

- **external_spec** (*string*)

    JSON 形式の外部ストレージ構成（任意）です。

- **db_name** (*string*)

    データベースの名前です。任意です。

- **timeout** (*number*)

    RPC に許可する時間をミリ秒単位で指定するオプションです。`undefined` に設定した場合、クライアントはサーバーが応答するかエラーが発生するまで待機し続けます。デフォルトは `undefined` です。

- **client_request_id** (*string*)

    リクエストを追跡するためのトレース ID です。任意です。

**戻り値：**

*Promise&lt;RestoreSnapshotResponse&gt;*

このメソッドは、**RestoreSnapshotResponse** オブジェクトに解決される promise を返します。

```javascript
{
    job_id: string,
    status:  ResStatus
}
```

**パラメーター：**

- **job_id** (*string*)

    非同期復元ジョブの識別子です。完了をポーリングするには、この値を `getRestoreSnapshotState()` に渡します。

- **ResStatus**

    **ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコードです。この操作が成功した場合、**0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコードです。この操作が成功した場合、**Success** のままです。

    - **reason** (*string*)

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

const res = await client.restoreExternalSnapshot({
    target_collection_name: 'restored_collection',
    snapshot_metadata_uri: 's3://bucket/exports/metadata.json',
});
console.log(res.job_id);
```
