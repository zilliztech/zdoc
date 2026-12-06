---
title: "connect() | Node.js"
slug: /node/node/Client-connect
sidebar_label: "connect()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "このメソッドは、必要に応じて指定された SDK バージョンを使用して Zilliz Cloud クラスターに接続します。 | Node.js"
type: docx
token: SkLsdMpB7oiZLMx8T04cCd9Knqf
sidebar_position: 4
keywords: 
  - 質問応答システム
  - llm-as-a-judge
  - ハイブリッドベクトル検索
  - 動画重複排除
  - zilliz
  - zilliz cloud
  - cloud
  - connect()
  - nodejs30
displayed_sidebar: nodeSidebar

---

# connect()

このメソッドは、必要に応じて指定された SDK バージョンを使用して Milvus インスタンスに接続します。

```javascript
connect(sdkVersion): void
```

## リクエスト構文\{#request-syntax}

```javascript
connect(sdkVersion: string)
```

**パラメーター:**

<NextChannel action="exclude">

- **sdkVersion** (*string*) -

    **[必須]**

    Node.js SDK のバージョン。

</NextChannel>

<NextChannel action="include">

- **sdkVersion** (*string*)

    **[必須]**

    Node.js SDK のバージョン。

</NextChannel>

**戻り値:**

*void*

このメソッドは何も返しません。

**例外:**

- **エラー**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```javascript
connect('2.3.5')
```
