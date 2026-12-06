---
title: "createDatabase() | Node.js"
slug: /node/node/Database-createDatabase
sidebar_label: "createDatabase()"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作はデータベースを作成します。 | Node.js"
type: docx
token: UouKd4h01oL9Rqx73jjcHM3enSh
sidebar_position: 2
keywords: 
  - milvus データベース
  - milvus lite
  - milvus benchmark
  - managed milvus
  - zilliz
  - zilliz cloud
  - cloud
  - createDatabase()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# createDatabase()

この操作はデータベースを作成します。

```javascript
await milvusClient.createDatabase(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.createDatabase({
    db_name: string,
    properties?: Object
    timeout?: number
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    作成するデータベースの名前です。

    指定した名前のデータベースが存在していてはいけません。存在する場合は、例外が発生します。

- **properties** (*Object*) -

    データベースの作成とともに設定するプロパティです。設定可能なデータベースプロパティは次のとおりです。

    - **データベース.replica.number** (*number*) -

        データベースのレプリカ数です。

    - **データベース.resource_groups** (*string[]*) -

        データベース専用のリソースグループです。

    - **データベース.diskQuota.mb** (*number*) -

        データベースに割り当てられるディスククォータ（メガバイト（**MB**）単位）です。

    - **データベース.max.コレクション** (*number*) -

        データベースで許可されるコレクションの最大数です。

    - **データベース.force.deny.writing** (*boolean*) -

        データベース内のすべての書き込み操作を拒否するかどうかです。

    - **データベース.force.deny.reading** (*boolean*) -

        データベース内のすべての読み取り操作を拒否するかどうかです。

- **timeout** (*number*) -

    この操作のタイムアウト時間です。 

    これを **None** に設定すると、何らかのレスポンスが到着するか、何らかのエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    作成するデータベースの名前です。

    指定した名前のデータベースが存在していてはいけません。存在する場合は、例外が発生します。

- **properties** (*Object*)

    データベースの作成とともに設定するプロパティです。設定可能なデータベースプロパティは次のとおりです。

    - **データベース.replica.number** (*number*)

        データベースのレプリカ数です。

    - **データベース.resource_groups** (*string[]*)

        データベース専用のリソースグループです。

    - **データベース.diskQuota.mb** (*number*)

        データベースに割り当てられるディスククォータ（メガバイト（**MB**）単位）です。

    - **データベース.max.コレクション** (*number*)

        データベースで許可されるコレクションの最大数です。

    - **データベース.force.deny.writing** (*boolean*)

        データベース内のすべての書き込み操作を拒否するかどうかです。

    - **データベース.force.deny.reading** (*boolean*)

        データベース内のすべての読み取り操作を拒否するかどうかです。

- **timeout** (*number*)

    この操作のタイムアウト時間です。 

    これを **None** に設定すると、何らかのレスポンスが到着するか、何らかのエラーが発生した時点でこの操作はタイムアウトします。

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

    報告されたエラーの理由を示す理由です。この操作が成功した場合は空文字列のままです。

</NextChannel>

<NextChannel action="include">

- **code** (*number*)

    操作結果を示すコードです。この操作が成功した場合は **0** のままです。

- **error_code** (*string* | *number*)

    発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。 

- **reason** (*string*)

    報告されたエラーの理由を示す理由です。この操作が成功した場合は空文字列のままです。

</NextChannel>

**例外:**

- **Error**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

## Example\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.createDatabase({
    db_name: 'new_db',
    properties: { 'database.resource_groups': 'rg1' },
});
```
