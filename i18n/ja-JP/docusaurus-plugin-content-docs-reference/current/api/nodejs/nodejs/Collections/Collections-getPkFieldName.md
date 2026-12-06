---
title: "getPkFieldName() | Node.js"
slug: /node/node/Collections-getPkFieldName
sidebar_label: "getPkFieldName()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作は、コレクションの主キーフィールド名を取得します。これは、コレクションの情報を取得し、主キーフィールド名を抽出する便利なメソッドです。 | Node.js"
type: docx
token: WiVnd8VXooFQ9PxVgiyc7FkqnAg
sidebar_position: 26
keywords: 
  - Milvus はどのように動作するか
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - 非構造化データ
  - zilliz
  - zilliz cloud
  - クラウド
  - getPkFieldName()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# getPkFieldName()

この操作は、コレクションの主キーフィールド名を取得します。これは、コレクションの情報を取得し、主キーフィールド名を抽出する便利なメソッドです。

```javascript
await milvusClient.getPkFieldName(data: DescribeCollectionReq)
```

## リクエスト構文\{#request-syntax}

```javascript
getPkFieldName({
    collection_name: string,
    db_name?: string,
    cache?: boolean,
    timeout: number
})
```

**パラメータ:**

<NextChannel action="exclude">

- **collection_name** (*string*) -

    **[必須]**

    コレクション名。

- **db_name** (*string*) -

    対象コレクションが属するデータベースの名前です。

- **cache** (*boolean*) -

    コレクションのキャッシュされた説明を使用するかどうか。省略可能です。

- **timeout** (*number*) -

    ミリ秒単位の RPC タイムアウト。省略可能です。

</NextChannel>

<NextChannel action="include">

- **collection_name** (*string*)

    **[必須]**

    コレクション名。

- **db_name** (*string*)

    対象コレクションが属するデータベースの名前です。

- **cache** (*boolean*)

    コレクションのキャッシュされた説明を使用するかどうか。省略可能です。

- **timeout** (*number*)

    ミリ秒単位の RPC タイムアウト。省略可能です。

</NextChannel>

**戻り値:**

*Promise&lt;string&gt;*

主キーフィールドの名前。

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
const pkName = await client.getPkFieldName({
    collection_name: 'my_collection',
});
console.log(pkName); // e.g., "id"
```
