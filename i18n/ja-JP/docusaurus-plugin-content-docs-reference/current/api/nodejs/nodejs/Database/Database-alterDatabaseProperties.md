---
title: "alterDatabaseProperties() | Node.js"
slug: /node/node/Database-alterDatabaseProperties
sidebar_label: "alterDatabaseProperties()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作は、指定されたデータベースのプロパティを変更します。 | Node.js"
type: docx
token: NNWed9Vd1o7vDkxY4pncM4wYnaf
sidebar_position: 7
keywords: 
  - 最近傍探索
  - Agentic RAG
  - rag llm architecture
  - private llms
  - zilliz
  - zilliz cloud
  - cloud
  - alterDatabaseProperties()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# alterDatabaseProperties()

この操作は、指定されたデータベースのプロパティを変更します。

```javascript
await milvusClient.alterDatabaseProperties(data)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.alterDatabaseProperties({
    db_name: string,
    db_id?: string,
    delete_keys?: string[],
    properties: Record<string, string | number | boolean>
    timeout?: number
})
```

**パラメータ:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    プロパティを変更するデータベースの名前。

    指定された名前のデータベースが存在している必要があります。そうでない場合、例外が発生します。

- **db_id** (*string*) -

    プロパティを変更するデータベースの ID です。任意です。

- **delete_keys** (*string[]*) -

    削除するプロパティ名を配列で指定します。使用可能なデータベースプロパティは次のとおりです。

    - **データベース.replica.number** (*number*) -

        データベースのレプリカ数。

    - **データベース.resource_groups** (*string[]*) -

        データベース専用のリソースグループ。

    - **データベース.diskQuota.mb** (*number*) -

        データベースに割り当てられるディスククォータ（メガバイト（**MB**）単位）。

    - **データベース.max.コレクション** (*number*) -

        データベースで許可されるコレクションの最大数。

    - **データベース.force.deny.writing** (*boolean*) -

        データベース内のすべての書き込み操作を拒否するかどうか。

    - **データベース.force.deny.reading** (*boolean*) -

        データベース内のすべての読み取り操作を拒否するかどうか。

- **properties** (*Record&lt;string, string | number | boolean&gt;*) -

    キーと値のペアで指定するプロパティとその値。

    - **データベース.replica.number** (*number*) -

        データベースのレプリカ数。

    - **データベース.resource_groups** (*string[]*) -

        データベース専用のリソースグループ。

    - **データベース.diskQuota.mb** (*number*) -

        データベースに割り当てられるディスククォータ（メガバイト（**MB**）単位）。

    - **データベース.max.コレクション** (*number*) -

        データベースで許可されるコレクションの最大数。

    - **データベース.force.deny.writing** (*boolean*) -

        データベース内のすべての書き込み操作を拒否するかどうか。

    - **データベース.force.deny.reading** (*boolean*) -

        データベース内のすべての読み取り操作を拒否するかどうか。

- **timeout** (*number*) -

    この操作のタイムアウト時間。 

    これを **None** に設定すると、何らかのレスポンスが到着した時点、または何らかのエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    プロパティを変更するデータベースの名前。

    指定された名前のデータベースが存在している必要があります。そうでない場合、例外が発生します。

- **db_id** (*string*)

    プロパティを変更するデータベースの ID です。任意です。

- **delete_keys** (*string[]*)

    削除するプロパティ名を配列で指定します。使用可能なデータベースプロパティは次のとおりです。

    - **データベース.replica.number** (*number*)

        データベースのレプリカ数。

    - **データベース.resource_groups** (*string[]*)

        データベース専用のリソースグループ。

    - **データベース.diskQuota.mb** (*number*)

        データベースに割り当てられるディスククォータ（メガバイト（**MB**）単位）。

    - **データベース.max.コレクション** (*number*)

        データベースで許可されるコレクションの最大数。

    - **データベース.force.deny.writing** (*boolean*)

        データベース内のすべての書き込み操作を拒否するかどうか。

    - **データベース.force.deny.reading** (*boolean*)

        データベース内のすべての読み取り操作を拒否するかどうか。

- **properties** (*Record&lt;string, string | number | boolean&gt;*)

    キーと値のペアで指定するプロパティとその値。

    - **データベース.replica.number** (*number*)

        データベースのレプリカ数。

    - **データベース.resource_groups** (*string[]*)

        データベース専用のリソースグループ。

    - **データベース.diskQuota.mb** (*number*)

        データベースに割り当てられるディスククォータ（メガバイト（**MB**）単位）。

    - **データベース.max.コレクション** (*number*)

        データベースで許可されるコレクションの最大数。

    - **データベース.force.deny.writing** (*boolean*)

        データベース内のすべての書き込み操作を拒否するかどうか。

    - **データベース.force.deny.reading** (*boolean*)

        データベース内のすべての読み取り操作を拒否するかどうか。

- **timeout** (*number*)

    この操作のタイムアウト時間。 

    これを **None** に設定すると、何らかのレスポンスが到着した時点、または何らかのエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

**戻り値:**

*Promise\<ResStatus\>*

このメソッドは、**ResStatus** オブジェクトに解決される promise を返します。

```javascript
{
    code: number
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

    この操作中にエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.alterDatabaseProperties({ 
    db_name: 'new_db',
    delete_keys: ['database.replica.number'] 
});
```
