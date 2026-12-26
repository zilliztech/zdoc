---
title: "alterCollectionProperties() | Node.js"
slug: /node/node/Collections-alterCollectionProperties
sidebar_label: "alterCollectionProperties()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "This operation modifies the properties of a specified コレクション. | Node.js"
type: docx
token: EHPGdbCP5o7UzCxlDnRc6y5Pn1c
sidebar_position: 3
keywords: 
  - Zilliz Cloud
  - Milvus とは
  - milvus データベース
  - Milvus lite
  - zilliz
  - zilliz cloud
  - cloud
  - alterCollectionProperties()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# alterCollectionProperties()

This operation modifies the properties of a specified コレクション.

```javascript
await milvusClient.alterCollectionProperties(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.alterCollectionProperties({
   db_name?: string
   collection_name: string,
   delete_keys?: string[],
   properties: Properties,
   timeout?: number
 })
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*)

    対象のコレクションを保持するデータベースの名前です。

- **collection_name** (*string*)

    **[REQUIRED]**

    エイリアスを再割り当てする対象コレクションの名前です。

- **delete_keys** (*string[]*)

    削除するプロパティ。

- **properties** (*Properties*)

    **[REQUIRED]**

    変更するプロパティとその期待値を、TypeScript の **Record** で指定します。指定可能な値は以下のとおりです。

    - **コレクション.ttl.seconds** (*number*)

        コレクションの Time-to-live（TTL）を秒単位で指定します。

    - **mmap.enabled** (*boolean*)

        コレクション内のすべてのフィールドの生データとインデックスに対して mmap を有効にするかどうかです。

- **timeout** (*number*)  

    この操作のタイムアウト時間。 

    これを **None** に設定すると、レスポンスが返るか、何らかのエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    対象のコレクションを保持するデータベースの名前です。

- **collection_name** (*string*)

    **[REQUIRED]**

    エイリアスを再割り当てする対象コレクションの名前です。

- **delete_keys** (*string[]*)

    削除するプロパティ。

- **properties** (*Properties*)

    **[REQUIRED]**

    変更するプロパティとその期待値を、TypeScript の **Record** で指定します。指定可能な値は以下のとおりです。

    - **コレクション.ttl.seconds** (*number*)

        コレクションの Time-to-live（TTL）を秒単位で指定します。

    - **mmap.enabled** (*boolean*)

        コレクション内のすべてのフィールドの生データとインデックスに対して mmap を有効にするかどうかです。

    - **コレクション.replica.number** (*number*)

        コレクションのレプリカ数です。Milvus は、コレクションをロードするときにこの値をデフォルトのレプリカ数として使用し、ロード済みのコレクションでこのプロパティを変更すると、コレクションを解放して再ロードすることなく、レプリカをその場でサイズ変更します。

    - **コレクション.resource_groups** (*string*)

        コレクションのレプリカをホストするリソースグループです。空白を入れず、カンマで区切った文字列で指定します（例：**rg1,rg2**）。Milvus は、これらのリソースグループにレプリカをロードし、ロード済みのコレクションでこのプロパティを変更すると、指定したリソースグループ間でレプリカをその場で再配分します。詳細については、[Manage Resource Groups](https://milvus.io/docs/resource_group.md) を参照してください。

- **timeout** (*number*)  

    この操作のタイムアウト時間。 

    これを **None** に設定すると、レスポンスが返るか、何らかのエラーが発生した時点でこの操作はタイムアウトします。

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

- **code** (*number*)

    操作結果を示すコード。この操作が成功した場合は **0** のままです。

- **error_code** (*string* | *number*)

    発生したエラーを示すエラーコード。この操作が成功した場合は **Success** のままです。 

- **reason** (*string*)

    報告されたエラーの理由を示します。この操作が成功した場合は空文字列のままです。

**例外:**

- **Error**

    この操作中に何らかのエラーが発生した場合、この例外が発生します。

## Example\{#example}

<NextChannel action="exclude">

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.alterCollectionProperties({
    collection_name: 'my-collection',
    properties: {"collection.ttl.seconds": 18000}
});
```

</NextChannel>

<NextChannel action="include">

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.alterCollectionProperties({
    collection_name: 'my-collection',
    properties: {"collection.ttl.seconds": 18000}
});

// Scale a loaded collection to two replicas across rg1 and rg2
// without releasing and reloading it
const scaleStatus = await milvusClient.alterCollectionProperties({
    collection_name: 'my-collection',
    properties: {"collection.replica.number": 2, "collection.resource_groups": "rg1,rg2"}
});
```

</NextChannel>
