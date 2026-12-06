---
title: "loadPartitions() | Node.js"
slug: /node/node/Partitions-loadPartitions
sidebar_label: "loadPartitions()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation loads a specific set of partitions in a specified コレクション into memory. | Node.js"
type: docx
token: Pyh3dttWKoBqcBx8FGhcArhAnqg
sidebar_position: 6
keywords: 
  - ベクトル データベース
  - IVF
  - knn
  - 画像検索
  - zilliz
  - zilliz cloud
  - クラウド
  - loadPartitions()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# loadPartitions()

This operation loads a specific set of partitions in a specified コレクション into memory.

```javascript
await milvusClient.loadPartitions(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.loadPartitions({
    db_name: string,
    collection_name: string,
    partition_names: string[],
    replica_number?: number,
    resource_groups?: string[],
    timeout?: number
 });
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    The name of the データベース that holds the target コレクション.

- **collection_name** (*string*) -

    **[REQUIRED]**

    The name of an existing コレクション.

- **partition_names** (string[]) -

    **[REQUIRED]**

    ロードする partition の名前のリストです。

- **replica_number** (*number*) -

    partition のレプリカ数です。

- **resource_groups** (*string[]*) -

    partition 内の resource group のリストです。

- **timeout** (*number*)  

    この操作のタイムアウト時間です。これを **None** に設定すると、応答が到着するか、エラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    The name of the データベース that holds the target コレクション.

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of an existing コレクション.

- **partition_names** (string[])

    **[REQUIRED]**

    ロードする partition の名前のリストです。

- **replica_number** (*number*)

    partition のレプリカ数です。

- **resource_groups** (*string[]*)

    partition 内の resource group のリストです。

- **timeout** (*number*)  

    この操作のタイムアウト時間です。これを **None** に設定すると、応答が到着するか、エラーが発生した時点でこの操作はタイムアウトします。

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

**PARAMETERS:**

<NextChannel action="exclude">

- **code** (*number*) -

    操作結果を示すコードです。この操作が成功した場合は **0** のままです。

- **error_code** (*string* | *number*) -

    発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。 

- **reason** (*string*) - 

    報告されたエラーの理由を示します。この操作が成功した場合は空文字列のままです。

</NextChannel>

<NextChannel action="include">

- **code** (*number*)

    操作結果を示すコードです。この操作が成功した場合は **0** のままです。

- **error_code** (*string* | *number*)

    発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。 

- **reason** (*string*)

    報告されたエラーの理由を示します。この操作が成功した場合は空文字列のままです。

</NextChannel>

**例外:**

- **Error**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

## Example\{#example}

```javascript
new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
}).loadPartitions({
    collection_name: 'my_collection',
    partition_names: ['my_partition'],
 });
```
