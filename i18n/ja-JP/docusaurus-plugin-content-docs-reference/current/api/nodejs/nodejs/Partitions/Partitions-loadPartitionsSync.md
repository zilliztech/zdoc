---
title: "loadPartitionsSync() | Node.js"
slug: /node/node/Partitions-loadPartitionsSync
sidebar_label: "loadPartitionsSync()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作は、特定のパーティションのデータをメモリに読み込みます。これは、指定したパーティションが読み込まれていることを確認するための同期関数です。| Node.js"
type: docx
token: VGofdSRi0o6EagxNkokc9Iinndf
sidebar_position: 7
keywords: 
  - Zilliz
  - milvus ベクトル データベース
  - milvus db
  - milvus ベクトル db
  - zilliz
  - zilliz cloud
  - cloud
  - loadPartitionsSync()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# loadPartitionsSync()

この操作は、特定のパーティションのデータをメモリに読み込みます。これは、指定したパーティションが読み込まれていることを確認するための同期関数です。

```javascript
await milvusClient.loadPartitionsSync(data)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.loadPartitionsSync({ 
    db_name: string,
    collection_name: string,
    partition_names: string[],
    replica_number?: number,
    resource_groups?: string[],
    timeout?: number
})
```

**パラメータ:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    対象のコレクションを保持するデータベースの名前。

- **collection_name** (*string*) -

    **[REQUIRED]**

    既存のコレクションの名前。

- **partition_names** (string[]) -

    **[REQUIRED]**

    読み込むパーティション名のリスト。

- **replica_number** (*number*) -

    パーティションのレプリカ数。

- **resource_groups** (*string[]*) -

    パーティション内のリソースグループのリスト。

- **timeout** (*number*)  

    この操作のタイムアウト時間です。これを **None** に設定すると、何らかのレスポンスが到着するか、エラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    対象のコレクションを保持するデータベースの名前。

- **collection_name** (*string*)

    **[REQUIRED]**

    既存のコレクションの名前。

- **partition_names** (string[])

    **[REQUIRED]**

    読み込むパーティション名のリスト。

- **replica_number** (*number*)

    パーティションのレプリカ数。

- **resource_groups** (*string[]*)

    パーティション内のリソースグループのリスト。

- **timeout** (*number*)  

    この操作のタイムアウト時間です。これを **None** に設定すると、何らかのレスポンスが到着するか、エラーが発生した時点でこの操作はタイムアウトします。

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

    報告されたエラーの理由を示します。この操作が成功した場合は空文字列のままです。

</NextChannel>

<NextChannel action="include">

- **code** (*number*)

    操作結果を示すコード。この操作が成功した場合は **0** のままです。

- **error_code** (*string* | *number*)

    発生したエラーを示すエラーコード。この操作が成功した場合は **Success** のままです。 

- **reason** (*string*)

    報告されたエラーの理由を示します。この操作が成功した場合は空文字列のままです。

</NextChannel>

**例外:**

- **Error**

    この操作中に何らかのエラーが発生すると、この例外が発生します。

## 例\{#example}

```javascript
new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
}).loadPartitionsSync({
    collection_name: 'my_collection',
    partition_names: ['my_partition'],
 });
```
