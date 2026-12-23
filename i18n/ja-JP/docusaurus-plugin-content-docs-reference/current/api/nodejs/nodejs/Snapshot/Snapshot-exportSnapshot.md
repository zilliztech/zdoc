---
title: "exportSnapshot() | Node.js"
slug: /node/node/Snapshot-exportSnapshot
sidebar_label: "exportSnapshot()"
beta: FALSE
added_since: v3.0.6
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "スナップショットを自己完結型バンドルとしてターゲット S3 パスにエクスポートし、エクスポートジョブ ID を返します。 | Node.js"
type: origin
token: shared-Snapshot-exportSnapshot
sidebar_position: 1
keywords: 
  - exportSnapshot
  - スナップショットのエクスポート
  - target_s3_path
  - job_id
  - MilvusClient
displayed_sidebar: nodeSidebar

---

# exportSnapshot()

この操作は、スナップショットを自己完結型バンドルとしてエクスポートし、そのジョブ ID を返します。Milvus 3.0.6 以降が必要です。

```javascript
await milvusClient.exportSnapshot(data: ExportSnapshotReq)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.exportSnapshot({
    collection_name: string,
    snapshot_name: string,
    target_s3_path: string,
    external_spec?: string,
    db_name?: string,
    timeout?: number,
    client_request_id?: string,
})
```

**パラメーター:**

- **collection_name** (*string*)

    **[必須]**

    スナップショットを所有するコレクションの名前です。

- **snapshot_name** (*string*)

    **[必須]**

    エクスポートするスナップショットの名前です。

- **target_s3_path** (*string*)

    **[必須]**

    自己完結型エクスポートバンドルの出力先ルートです。

- **external_spec** (*string*)

    JSON 形式の外部ストレージ設定です。任意です。

- **db_name** (*string*)

    データベースの名前です。任意です。

- **timeout** (*number*)

    RPC に割り当てる時間をミリ秒単位で指定するオプションです。`undefined` に設定した場合、クライアントはサーバーが応答するかエラーが発生するまで待機し続けます。デフォルトは `undefined` です。

- **client_request_id** (*string*)

    リクエスト追跡用のトレース ID です。任意です。

**戻り値:**

*Promise&lt;ExportSnapshotResponse&gt;*

このメソッドは、**ExportSnapshotResponse** オブジェクトに解決される promise を返します。

```javascript
{
    job_id: string,
    status:  ResStatus
}
```

**パラメーター:**

- **job_id** (*string*)

    非同期エクスポートジョブの識別子です。完了状況をポーリングするには、この値を `getExportSnapshotState()` に渡します。

- **ResStatus**

    **ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコードです。この操作が成功した場合、**0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコードです。この操作が成功した場合、**Success** のままです。

    - **reason** (*string*)

        報告されたエラーの理由です。この操作が成功した場合、空の文字列のままです。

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

const res = await client.exportSnapshot({
    collection_name: 'my_collection',
    snapshot_name: 'snapshot_2024_01',
    target_s3_path: 's3://bucket/exports',
});
console.log(res.job_id);
```
