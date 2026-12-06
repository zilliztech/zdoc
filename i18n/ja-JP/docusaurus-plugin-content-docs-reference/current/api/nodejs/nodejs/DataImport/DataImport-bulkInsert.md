---
title: "bulkInsert() | Node.js"
slug: /node/node/DataImport-bulkInsert
sidebar_label: "bulkInsert()"
beta: false
added_since: inherit
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定されたデータファイルから Milvus にデータをインポートします。 | Node.js"
type: docx
token: V65MdZWnsoMwpfxkt0sc5qQPnbb
sidebar_position: 9
keywords: 
  - 自然言語検索
  - 類似性検索
  - マルチモーダルRAG
  - llm hallucinations
  - zilliz
  - zilliz cloud
  - cloud
  - bulkInsert()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# bulkInsert()

この操作は、指定されたデータファイルから Milvus にデータをインポートします。

```javascript
await milvusClient.bulkInsert(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.bulkInsert({
    db_name?: string,
    collection_name: string,
    partition_name?: string,
    channel_names?: string[],
    files: string[],
    timeout?: number,
    options?: KeyValuePair<string, string | number>[]
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    The name of the データベース to which the target コレクション belongs.

- **collection_name** (*string*) -

    **[REQUIRED]**

    The name of the target コレクション.

- **partition_name** (*string*) -

    対象 partition の名前。

- **channel_names** (*string[]*) -

    インポートに使用するメッセージチャネルです。任意です。

- **files** (*string[]*) -

    インポート元となるデータファイルのパスのリスト。

- **timeout** (*number*) -

    この操作のタイムアウト時間。 

    これを **None** に設定すると、何らかの応答が到着するか、何らかのエラーが発生した時点でこの操作はタイムアウトします。

- **options** (*KeyValuePair&lt;string, string | number&gt;[]*) -   

    現在の操作に対する追加オプション（キーと値のペア）。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    The name of the データベース to which the target コレクション belongs.

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of the target コレクション.

- **partition_name** (*string*)

    対象 partition の名前。

- **channel_names** (*string[]*)

    インポートに使用するメッセージチャネルです。任意です。

- **files** (*string[]*)

    インポート元となるデータファイルのパスのリスト。

- **timeout** (*number*)

    この操作のタイムアウト時間。 

    これを **None** に設定すると、何らかの応答が到着するか、何らかのエラーが発生した時点でこの操作はタイムアウトします。

- **options** (*KeyValuePair&lt;string, string | number&gt;[]*)

    現在の操作に対する追加オプション（キーと値のペア）。

</NextChannel>

**戻り値:**

*Promise&lt;ImportResponse&gt;*

このメソッドは、**ImportResponse** オブジェクトに解決される promise を返します。

```javascript
{
    tasks: number[],
    status:  ResStatus
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **tasks** (*number[]*) -
データノードにディスパッチされた非同期インポートタスクの識別子です。完了をポーリングするには、これらの値を `listImportTasks()` に渡します。

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*) -

        操作結果を示すコードです。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*) -

        発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*) -

        報告されたエラーの理由を示します。この操作が成功した場合は空文字列のままです。

</NextChannel>

<NextChannel action="include">

- **tasks** (*number[]*)
データノードにディスパッチされた非同期インポートタスクの識別子です。完了をポーリングするには、これらの値を `listImportTasks()` に渡します。

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコードです。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*)

        報告されたエラーの理由を示します。この操作が成功した場合は空文字列のままです。

</NextChannel>

**例外:**

- **Error**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const importResponse = await milvusClient.bulkInsert({
  collection_name: 'my_collection',
  files: ['path-to-data-file.json'],
});
```
