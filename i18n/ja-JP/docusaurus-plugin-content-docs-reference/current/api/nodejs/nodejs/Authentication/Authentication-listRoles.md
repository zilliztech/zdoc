---
title: "listRoles() | Node.js"
slug: /node/node/Authentication-listRoles
sidebar_label: "listRoles()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作はすべてのカスタムロールを一覧表示します。 | Node.js"
type: docx
token: GIeMdvjlMoLwGrxUOu3cFw7bnWc
sidebar_position: 20
keywords: 
  - IVF
  - knn
  - Image Search
  - LLMs
  - zilliz
  - zilliz cloud
  - cloud
  - listRoles()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# listRoles()

この操作はすべてのカスタムロールを一覧表示します。

```javascript
await milvusClient.listRoles(data)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.listRoles(
    includeUserInfo?: boolean,
    timeout?: number
)
```

**パラメータ:**

<NextChannel action="exclude">

- **includeUserInfo** (*boolean*) -

    ユーザー情報を含めるかどうかを示すブール値です。

- **timeout** (*number*)  

    この操作のタイムアウト時間です。 

    これを **None** に設定すると、何らかのレスポンスが到着した時点、または何らかのエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

<NextChannel action="include">

- **includeUserInfo** (*boolean*)

    ユーザー情報を含めるかどうかを示すブール値です。

- **timeout** (*number*)  

    この操作のタイムアウト時間です。 

    これを **None** に設定すると、何らかのレスポンスが到着した時点、または何らかのエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

**戻り値:**

*Promise&lt;SelectRoleResponse&gt;*

このメソッドは、**SelectRoleResponse** オブジェクトに解決される promise を返します。

```javascript
{
    results: RoleResult[],
    status:  ResStatus
}
```

**パラメータ:**

<NextChannel action="exclude">

- **results** (*RoleResult[]*) -
現在の Milvus インスタンスで定義されているロールごとに 1 つずつ含まれる、**RoleResult** オブジェクトのリストです。**RoleResult** の完全なフィールドリファレンスについては、`describeRole()` のドキュメントを参照してください。

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*) -

        操作結果を示すコードです。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*) -

        発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*) -

        報告されたエラーの理由を示す理由です。この操作が成功した場合は空文字列のままです。

</NextChannel>

<NextChannel action="include">

- **results** (*RoleResult[]*)
現在の Milvus インスタンスで定義されているロールごとに 1 つずつ含まれる、**RoleResult** オブジェクトのリストです。**RoleResult** の完全なフィールドリファレンスについては、`describeRole()` のドキュメントを参照してください。

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコードです。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*)

        報告されたエラーの理由を示す理由です。この操作が成功した場合は空文字列のままです。

</NextChannel>

**例外:**

- **Error**

    この操作中に何らかのエラーが発生すると、この例外が発生します。

## 例\{#example}

```javascript
import { MilvusClient } from '@zilliz/milvus2-sdk-node';

const milvusClient = new MilvusClient({
    address: 'YOUR_CLUSTER_ENDPOINT',
    token: 'YOUR_CLUSTER_TOKEN',
});

const res = await milvusClient.listRoles({ includeUserInfo: true });
```
