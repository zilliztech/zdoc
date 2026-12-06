---
title: "getPartitionStatistics() | Node.js"
slug: /node/node/Partitions-getPartitionStatistics
sidebar_label: "getPartitionStatistics()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、特定の partition で収集された統計情報を表示します。 | Node.js"
type: docx
token: XDXid6aZ8oCHnVxxFpPcKAB9n0c
sidebar_position: 3
keywords: 
  - openai ベクトル db
  - 自然言語処理データベース
  - cheap ベクトル データベース
  - Managed ベクトル データベース
  - zilliz
  - zilliz cloud
  - cloud
  - getPartitionStatistics()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# getPartitionStatistics()

この操作は、特定の partition で収集された統計情報を表示します。

```javascript
await milvusClient.getPartitionStatistics(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.getPartitionStatistics({
    db_name: string,
    collection_name: string,
    partition_name: string,
    timeout?: number
 })
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    The name of the データベース that holds the target コレクション.

- **collection_name** (*string*) -

    **[REQUIRED]**

    The name of an existing コレクション.

- **partition_name** (*string*) -

    **[REQUIRED]**

    既存の partition の名前。

- **timeout** (*number*)  

    この操作のタイムアウト時間。 

    これを **None** に設定すると、何らかの応答が到着した時点、または何らかのエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    The name of the データベース that holds the target コレクション.

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of an existing コレクション.

- **partition_name** (*string*)

    **[REQUIRED]**

    既存の partition の名前。

- **timeout** (*number*)  

    この操作のタイムアウト時間。 

    これを **None** に設定すると、何らかの応答が到着した時点、または何らかのエラーが発生した時点でこの操作はタイムアウトします。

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
Milvus から返される生の統計情報リストです。各エントリには **key**（たとえば **row_count**）と、文字列としての **value** があります。

- **data** (*Record&lt;string, any&gt;*) -
**stats** を利便性のためにフラット化し、キーでインデックス付けしたビューです。たとえば、`data.row_count` は partition の行数を文字列として返します。

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*) -

        操作結果を示すコード。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*) -

        発生したエラーを示すエラーコード。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*) -

        報告されたエラーの理由を示す理由。この操作が成功した場合は空文字列のままです。

</NextChannel>

<NextChannel action="include">

- **stats** (*KeyValuePair[]*)
Milvus から返される生の統計情報リストです。各エントリには **key**（たとえば **row_count**）と、文字列としての **value** があります。

- **data** (*Record&lt;string, any&gt;*)
**stats** を利便性のためにフラット化し、キーでインデックス付けしたビューです。たとえば、`data.row_count` は partition の行数を文字列として返します。

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコード。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコード。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*)

        報告されたエラーの理由を示す理由。この操作が成功した場合は空文字列のままです。

</NextChannel>

**例外:**

- **Error**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

## Example\{#example}

```javascript
new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
}).getPartitionStatistics({
    collection_name: 'my_collection',
    partition_name: "_default",
 });
```
