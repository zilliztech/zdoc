---
title: "getCompactionState() | Node.js"
slug: /node/node/Management-getCompactionState
sidebar_label: "getCompactionState()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation lists the statistics collected on a specific コレクション. | Node.js"
type: docx
token: CRFLdvgkhoeRikxMcMAcJk3qnIc
sidebar_position: 9
keywords: 
  - milvus ベンチマーク
  - managed milvus
  - Serverless ベクトル データベース
  - milvus open source
  - zilliz
  - zilliz cloud
  - cloud
  - getCompactionState()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# getCompactionState()

This operation lists the statistics collected on a specific コレクション.

```javascript
await milvusClient.getCompactionState(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.getCompactionState({ 
    compactionID: string | number,
    timeout?: number 
})
```

**パラメータ:**

<NextChannel action="exclude">

- **compactionID** (*string | number*) -

    **[必須]**

    The ID of a Compaction job that is returned by a call to [`compact()`](./Management-compact).

- **timeout** (*number*) -

    この操作のタイムアウト時間。 

    これを **None** に設定すると、いずれかのレスポンスが返されるかエラーが発生した時点で、この操作はタイムアウトします。

</NextChannel>

<NextChannel action="include">

- **compactionID** (*string | number*)

    **[必須]**

    The ID of a Compaction job that is returned by a call to [`compact()`](./Management-compact).

- **timeout** (*number*)

    この操作のタイムアウト時間。 

    これを **None** に設定すると、いずれかのレスポンスが返されるかエラーが発生した時点で、この操作はタイムアウトします。

</NextChannel>

**戻り値:**

*Promise&lt;GetCompactionStateResponse&gt;*

このメソッドは、**GetCompactionStateResponse** オブジェクトに解決される promise を返します。

```javascript
{
    state: CompactionState,
    executingPlanNo: string,
    timeoutPlanNo: string,
    completedPlanNo: string,
    failedPlanNo: string,
    status:  ResStatus
}
```

**パラメータ:**

<NextChannel action="exclude">

- **state** (*[CompactionState](./Management-CompactionState)*) -

</NextChannel>

<NextChannel action="include">

- **state** (*[CompactionState](./Management-CompactionState)*)

</NextChannel>

Compaction の集約状態です。指定できる値は **UndefiedState**、**Executing**、**Completed** です。

<NextChannel action="exclude">

- **executingPlanNo** (*string*) -
実行が継続しているプランの数。

- **timeoutPlanNo** (*string*) -
タイムアウトしたプランの数。

- **completedPlanNo** (*string*) -
正常に完了したプランの数。

- **failedPlanNo** (*string*) -
失敗したプランの数。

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

- **executingPlanNo** (*string*)
実行が継続しているプランの数。

- **timeoutPlanNo** (*string*)
タイムアウトしたプランの数。

- **completedPlanNo** (*string*)
正常に完了したプランの数。

- **failedPlanNo** (*string*)
失敗したプランの数。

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

    この操作中にエラーが発生すると、この例外がスローされます。

## Example\{#example}

```javascript
const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});
const resStatus = await milvusClient.getCompactionState({
    compactionID: 'your_compaction_id',
});
```
