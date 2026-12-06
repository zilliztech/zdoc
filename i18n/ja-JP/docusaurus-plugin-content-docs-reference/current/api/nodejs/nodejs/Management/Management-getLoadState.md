---
title: "getLoadState() | Node.js"
slug: /node/node/Management-getLoadState
sidebar_label: "getLoadState()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation displays whether a specified コレクション or partition is loaded or not. | Node.js"
type: docx
token: J17ZdPNwqo4nt3x5b8pc0H5Nnph
sidebar_position: 14
keywords: 
  - セマンティック検索とは
  - Embedding model
  - 画像類似検索
  - Context Window
  - zilliz
  - zilliz cloud
  - cloud
  - getLoadState()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# getLoadState()

This operation displays whether a specified コレクション or partition is loaded or not.

```javascript
await milvusClient.getLoadState(data)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.getLoadState({
   db_name: string,
   collection_name: string,
   partition_names?: string[],
   timeout?: number
 })
```

**パラメーター:**

<NextChannel action="exclude">

- **db_name** (*string*) -

    The name of the データベース that holds the target コレクション.

- **collection_name** (*string*) -

    **[REQUIRED]**

    The name of a コレクション.

- **partition_names** (*string[]*) -

    1 つ以上の partition の名前。

- **timeout** (*number*) -

    この操作のタイムアウト時間。これを **None** に設定すると、いずれかのレスポンスが返されるかエラーが発生した時点で、この操作はタイムアウトします。

</NextChannel>

<NextChannel action="include">

- **db_name** (*string*)

    The name of the データベース that holds the target コレクション.

- **collection_name** (*string*)

    **[REQUIRED]**

    The name of a コレクション.

- **partition_names** (*string[]*)

    1 つ以上の partition の名前。

- **timeout** (*number*)

    この操作のタイムアウト時間。これを **None** に設定すると、いずれかのレスポンスが返されるかエラーが発生した時点で、この操作はタイムアウトします。

</NextChannel>

**戻り値:**

*Promise&lt;GetLoadStateResponse&gt;*

このメソッドは、**GetLoadStateResponse** オブジェクトに解決される promise を返します。

```javascript
{
    state: LoadState,
    status:  ResStatus
}
```

**パラメーター:**

<NextChannel action="exclude">

- **state** (*LoadState*) -
現在のロード状態。指定可能な値は **LoadStateNotExist**、**LoadStateNotLoad**、**LoadStateLoading**、および **LoadStateLoaded** です。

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

- **state** (*LoadState*)
現在のロード状態。指定可能な値は **LoadStateNotExist**、**LoadStateNotLoad**、**LoadStateLoading**、および **LoadStateLoaded** です。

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

## 例\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
 const resStatus = await milvusClient.getLoadState({
   collection_name: 'my_collection',
 });
```
