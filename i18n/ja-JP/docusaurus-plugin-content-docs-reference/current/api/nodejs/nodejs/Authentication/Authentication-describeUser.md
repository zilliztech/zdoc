---
title: "describeUser() | Node.js"
slug: /node/node/Authentication-describeUser
sidebar_label: "describeUser()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "これはメソッドテンプレートです。 | Node.js"
type: docx
token: Da9KdvvWroKX9cxOwsmcLRBxnVb
sidebar_position: 10
keywords: 
  - Elastic ベクトル データベース
  - Pinecone vs Milvus
  - Chroma vs Milvus
  - Annoy ベクトル search
  - zilliz
  - zilliz cloud
  - cloud
  - describeUser()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# describeUser()

この操作は、ユーザーとそのユーザーに割り当てられているロールを記述します。

```javascript
await milvusClient.describeUser(data)
```

## Request Syntax\{#request-syntax}

```javascript
await milvusClient.describeUser({
    includeRoleInfo?: boolean,
    timeout?: number,
    username: string
})
```

**PARAMETERS:**

<NextChannel action="exclude">

- **username** (*string*) -

    **[REQUIRED]**

    説明対象のユーザー名です。

- **includeRoleInfo** (*boolean*) -

    ロール情報を含めるかどうかを示すブール値です。

- **timeout** (*number*)  

    この操作のタイムアウト時間です。 

    これを **None** に設定すると、応答が到着した時点、またはエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

<NextChannel action="include">

- **username** (*string*)

    **[REQUIRED]**

    説明対象のユーザー名です。

- **includeRoleInfo** (*boolean*)

    ロール情報を含めるかどうかを示すブール値です。

- **timeout** (*number*)  

    この操作のタイムアウト時間です。 

    これを **None** に設定すると、応答が到着した時点、またはエラーが発生した時点でこの操作はタイムアウトします。

</NextChannel>

**戻り値：**

*Promise&lt;SelectUserResponse&gt;*

このメソッドは、**SelectUserResponse** オブジェクトに解決される promise を返します。

```javascript
{
    results: UserResult[],
    status:  ResStatus
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **results** (*UserResult[]*) -
**UserResult** オブジェクトのリストです。`describeUser()` の場合、このリストには要求されたユーザーを説明する単一のエントリが含まれます。

    - **user** (*[User](./Authentication-User)*) -

        ユーザーを識別する **[User](./Authentication-User)** オブジェクトです。

    - **roles** (*[RoleEntity](./Authentication-RoleEntity)[]*) -

        このユーザーに割り当てられているロールのリストです。

    - **description** (*string*) -

        ユーザーの説明です。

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

- **results** (*UserResult[]*)
**UserResult** オブジェクトのリストです。`describeUser()` の場合、このリストには要求されたユーザーを説明する単一のエントリが含まれます。

    - **user** (*[User](./Authentication-User)*)

        ユーザーを識別する **[User](./Authentication-User)** オブジェクトです。

    - **roles** (*[RoleEntity](./Authentication-RoleEntity)[]*)

        このユーザーに割り当てられているロールのリストです。

    - **description** (*string*)

        ユーザーの説明です。

- **ResStatus**
**ResStatus** オブジェクトです。

    - **code** (*number*)

        操作結果を示すコードです。この操作が成功した場合は **0** のままです。

    - **error_code** (*string* | *number*)

        発生したエラーを示すエラーコードです。この操作が成功した場合は **Success** のままです。

    - **reason** (*string*)

        報告されたエラーの理由を示す理由です。この操作が成功した場合は空文字列のままです。

</NextChannel>

**例外：**

- **Error**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## Example\{#example}

```javascript
milvusClient.describeUser({username: 'name'})
```
