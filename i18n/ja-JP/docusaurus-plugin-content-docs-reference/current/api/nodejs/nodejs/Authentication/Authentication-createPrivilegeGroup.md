---
title: "createPrivilegeGroup() | Node.js"
slug: /node/node/Authentication-createPrivilegeGroup
sidebar_label: "createPrivilegeGroup()"
beta: FALSE
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、新しい特権グループを作成します。 | Node.js"
type: origin
token: shared-Authentication-createPrivilegeGroup
keywords: 
  - 特権グループの作成
  - 特権グループ
  - RBAC
  - zilliz
  - zilliz cloud
  - クラウド
  - createPrivilegeGroup()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# createPrivilegeGroup()

この操作では、新しい特権グループを作成します。

```javascript
await milvusClient.createPrivilegeGroup(data)
```

## リクエスト構文\{#request-syntax}

```javascript
await milvusClient.createPrivilegeGroup({
    group_name: string,
    timeout?: number
})
```

**パラメーター：**

<NextChannel action="exclude">

- **group_name** (*string*) -

    **[必須]**

    作成する特権グループの名前です。

- **timeout** (*number*) -

    この操作のタイムアウト期間です。

    **None** に設定すると、応答の受信時またはエラー発生時にこの操作がタイムアウトすることを示します。

</NextChannel>

<NextChannel action="include">

- **group_name** (*string*)

    **[必須]**

    作成する特権グループの名前です。

- **timeout** (*number*)

    この操作のタイムアウト期間です。

    **None** に設定すると、応答の受信時またはエラー発生時にこの操作がタイムアウトすることを示します。

</NextChannel>

**戻り値：**

*Promise&lt;ResStatus&gt;*

このメソッドは、**ResStatus** オブジェクトに解決される Promise を返します。

```javascript
{
    code: number,
    error_code: string | number,
    reason: string
}
```

**パラメーター：**

<NextChannel action="exclude">

- **code** (*number*) -

    操作結果を示すコードです。この操作が成功した場合は、**0** のままです。

- **error_code** (*string* | *number*) -

    発生したエラーを示すエラーコードです。この操作が成功した場合は、**Success** のままです。

- **reason** (*string*) -

    報告されたエラーの理由を示します。この操作が成功した場合は、空の文字列のままです。

</NextChannel>

<NextChannel action="include">

- **code** (*number*)

    操作結果を示すコードです。この操作が成功した場合は、**0** のままです。

- **error_code** (*string* | *number*)

    発生したエラーを示すエラーコードです。この操作が成功した場合は、**Success** のままです。

- **reason** (*string*)

    報告されたエラーの理由を示します。この操作が成功した場合は、空の文字列のままです。

</NextChannel>

**例外：**

- **Error**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```javascript
await milvusClient.createPrivilegeGroup({
  group_name: 'exampleGroup',
});
```
