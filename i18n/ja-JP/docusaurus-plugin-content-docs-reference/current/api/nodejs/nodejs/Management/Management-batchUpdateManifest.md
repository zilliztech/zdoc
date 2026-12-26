---
title: "batchUpdateManifest() | Node.js"
slug: /node/node/Management-batchUpdateManifest
sidebar_label: "batchUpdateManifest()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "永続化された Storage V3 セグメントの書き込み済みマニフェストバージョンを公開します。 | Node.js"
type: origin
token: shared-Management-batchUpdateManifest
sidebar_position: 31
keywords: 
  - batchUpdateManifest
  - マニフェストバージョン
  - Storage V3
  - segment_id
  - collection_name
  - BatchUpdateManifestReq
  - MilvusClient
  - node.js SDK
displayed_sidebar: nodeSidebar

---

# batchUpdateManifest()

この操作は、永続化された Storage V3 セグメントの書き込み済みマニフェストバージョンを公開します。

```javascript
await milvusClient.batchUpdateManifest(data: BatchUpdateManifestReq)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.batchUpdateManifest({
    collection_name: string,
    items: BatchUpdateManifestItem[],
    field_names?: string[],
    db_name?: string,
    timeout?: number,
})
```

**パラメーター：**

- **collection_name** (*string*)

    **[必須]**

    コレクションの名前です。

- **items** (*BatchUpdateManifestItem[]*)

    **[必須]**

    マニフェストバージョンを公開する対象となるセグメントです。各項目には、以下のメンバーがあります。

    - **segment_id** (*number* | *string*)

        セグメント ID です。int64 値が JavaScript の安全な整数範囲を超える場合は、10 進数文字列として渡してください。

    - **manifest_version** (*number* | *string*)

        公開するマニフェストバージョンです。

- **field_names** (*string[]*)

    マニフェストを公開するフィールド名です。任意です。

- **db_name** (*string*)

    コレクションを含むデータベースの名前です。デフォルトは、クライアントのアクティブなデータベースです。

- **timeout** (*number*)

    RPC に許可する時間をミリ秒単位で指定するオプションです。`undefined` に設定した場合、クライアントはサーバーが応答するかエラーが発生するまで待機し続けます。デフォルトは `undefined` です。

**戻り値：**

*Promise&lt;ResStatus&gt;*

このメソッドは、**ResStatus** オブジェクトに解決される promise を返します。

```javascript
{
    code: number,
    error_code: string | number,
    reason: string
}
```

**パラメーター：**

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

const res = await client.batchUpdateManifest({
    collection_name: 'my_collection',
    items: [
        { segment_id: '1', manifest_version: '2' },
    ],
});
```
