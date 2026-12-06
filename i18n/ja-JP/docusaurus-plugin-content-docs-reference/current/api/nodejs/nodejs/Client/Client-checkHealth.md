---
title: "checkHealth() | Node.js"
slug: /node/node/Client-checkHealth
sidebar_label: "checkHealth()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は Milvus サーバーのヘルスステータスを確認します。 | Node.js"
type: docx
token: DDvudeY20o6tV5xwwo4cKovjnHf
sidebar_position: 2
keywords: 
  - Serverless ベクトル データベース
  - milvus オープンソース
  - milvus はどのように動作するか
  - Zilliz ベクトル データベース
  - zilliz
  - zilliz cloud
  - cloud
  - checkHealth()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# checkHealth()

この操作は Milvus サーバーのヘルスステータスを確認します。

```javascript
await milvusClient.checkHealth()
```

## リクエスト構文\{#request-syntax}

```javascript
milvusClient.checkHealth()
```

**戻り値:**

*Promise&lt;CheckHealthResponse&gt;*

このメソッドは、**CheckHealthResponse** オブジェクトに解決される promise を返します。

```javascript
{
    isHealthy: boolean,
    reasons: string[]
}
```

**PARAMETERS:**

<NextChannel action="exclude">

- **isHealthy** (*boolean*) -

    Milvus デプロイメントのすべての重要なコンポーネントが正常であるかどうかを示す boolean 値です。

- **reasons** (*string[]*) -

    **isHealthy** が **false** の場合、どのコンポーネントが正常でないかを説明する、人が読める理由のリストです。**isHealthy** が **true** の場合、リストは空です。

</NextChannel>

<NextChannel action="include">

- **isHealthy** (*boolean*)

    Milvus デプロイメントのすべての重要なコンポーネントが正常であるかどうかを示す boolean 値です。

- **reasons** (*string[]*)

    **isHealthy** が **false** の場合、どのコンポーネントが正常でないかを説明する、人が読める理由のリストです。**isHealthy** が **true** の場合、リストは空です。

</NextChannel>

**例外:**

- **Error**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

```javascript
milvusClient.checkHealth()
```
