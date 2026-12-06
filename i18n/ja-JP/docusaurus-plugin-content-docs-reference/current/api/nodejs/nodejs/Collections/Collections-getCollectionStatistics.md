---
title: "getCollectionStatistics() | Node.js"
slug: /node/node/Collections-getCollectionStatistics
sidebar_label: "getCollectionStatistics()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation lists the statistics collected on a specific コレクション. | Node.js"
type: docx
token: LQMGdRHjKogdeMxekCtcdBLqnNf
sidebar_position: 12
keywords: 
  - nn search
  - llm eval
  - Sparse vs Dense
  - Dense ベクトル
  - zilliz
  - zilliz cloud
  - cloud
  - getCollectionStatistics()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# getCollectionStatistics()

This operation lists the statistics collected on a specific コレクション.

```javascript
await milvusClient.getCollectionStatistics(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.getCollectionStatistics({ 
    db_name: string,
    collection_name: string,
    timeout?: number 
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    対象のコレクションを保持するデータベースの名前です。

- **collection_name** (*string*) -

    **[REQUIRED]**

    コレクションの名前です。

- **timeout** (*number*) -

    この操作のタイムアウト時間。 

    これを **None** に設定すると、いずれかのレスポンスが返るかエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    対象のコレクションを保持するデータベースの名前です。

- **collection_name** (*string*)

    **[REQUIRED]**

    コレクションの名前です。

- **timeout** (*number*)

    この操作のタイムアウト時間。 

    これを **None** に設定すると、いずれかのレスポンスが返るかエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

**戻り値:**

*Promise&lt;StatisticsResponse&gt;*

このメソッドは、**StatisticsResponse** オブジェクトに解決される promise を返します。

```javascript
{
    stats: KeyValuePair[],
    data: { [x: string]: any },
    status:  ResStatus
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **stats** (*KeyValuePair[]*) -
Milvus から返される生の統計リストです。各エントリーには **key**（例：**row_count**）と、文字列の **value** があります。

- **data** (*Record&lt;string, any&gt;*) -
便宜上、**stats** をキーでインデックス付けしたフラットなビューです。例えば、`data.row_count` は行数を文字列として返します。

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*) -

        操作結果を示すコード。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*) -

        発生したエラーを示すエラーコード。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*) -

        報告されたエラーの理由を示す内容。この操作が成功した場合は空文字列のままです。

</NextChannel>

<NextChannel action="include">

- **stats** (*KeyValuePair[]*)
Milvus から返される生の統計リストです。各エントリーには **key**（例：**row_count**）と、文字列の **value** があります。

- **data** (*Record&lt;string, any&gt;*)
便宜上、**stats** をキーでインデックス付けしたフラットなビューです。例えば、`data.row_count` は行数を文字列として返します。

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコード。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコード。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*)

        報告されたエラーの理由を示す内容。この操作が成功した場合は空文字列のままです。

</NextChannel>

**例外:**

- **Error**

    この操作中にエラーが発生すると、この例外がスローされます。

## Example\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
 const res = await milvusClient.getCollectionStatistics({ collection_name: 'my_collection' });
```
