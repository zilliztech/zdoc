---
title: "dropIndex() | Node.js"
slug: /node/node/Management-dropIndex
sidebar_label: "dropIndex()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation drops an インデックス from a specific コレクション. | Node.js"
type: docx
token: UBbndftiQo2HdOxUNtocIISnnVh
sidebar_position: 5
keywords: 
  - how do ベクトル データベース work
  - ベクトル db comparison
  - openai ベクトル db
  - natural language processing データベース
  - zilliz
  - zilliz cloud
  - cloud
  - dropIndex()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# dropIndex()

This operation drops an インデックス from a specific コレクション.

```javascript
await milvusClient.dropIndex(data)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.dropIndex({
    db_name: string,
    collection_name: string,
    field_name?: string,
    index_name?: string,
    timeout?: number
 });
```

**パラメータ:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    対象のコレクションを保持するデータベースの名前です。

- **collection_name** (*string*) -

    **[REQUIRED]**

    既存のコレクションの名前です。

- **field_name** (*string*) -

    コレクション内の既存のフィールドの名前です。

- **index_name** (string) -

    削除するインデックスの名前です。

- **timeout** (*number*) -

    この操作のタイムアウト時間です。これを **None** に設定すると、何らかのレスポンスが到着した時点、またはエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    対象のコレクションを保持するデータベースの名前です。

- **collection_name** (*string*)

    **[REQUIRED]**

    既存のコレクションの名前です。

- **field_name** (*string*)

    コレクション内の既存のフィールドの名前です。

- **index_name** (string)

    削除するインデックスの名前です。

- **timeout** (*number*)

    この操作のタイムアウト時間です。これを **None** に設定すると、何らかのレスポンスが到着した時点、またはエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

**戻り値:**

*Promise\<ResStatus\>*

このメソッドは、**ResStatus** オブジェクトに解決される promise を返します。

```javascript
{
    code: number,
    error_code: string | number,
    reason: string
}
```

**パラメータ:**

<NextChannel action="exclude">

- **code** (*number*) -

    操作結果を示すコード。この操作が成功した場合は **0** のままです。

- **error_code** (*string* | *number*) -

    発生したエラーを示すエラーコード。この操作が成功した場合は **Success** のままです。 

- **reason** (*string*) - 

    報告されたエラーの理由を示す理由。この操作が成功した場合は空文字列のままです。

</NextChannel>

<NextChannel action="include">

- **code** (*number*)

    操作結果を示すコード。この操作が成功した場合は **0** のままです。

- **error_code** (*string* | *number*)

    発生したエラーを示すエラーコード。この操作が成功した場合は **Success** のままです。 

- **reason** (*string*)

    報告されたエラーの理由を示す理由。この操作が成功した場合は空文字列のままです。

</NextChannel>

**例外:**

- **Error**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```javascript
const milvusClient = new MilvusClient(MILUVS_ADDRESS);
const dropIndexReq = {
  collection_name: 'my_collection',
  index_name: 'my_index',
};
const res = await milvusClient.dropIndex(dropIndexReq);
console.log(res);
```
