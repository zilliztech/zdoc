---
title: "EmbeddedText | Java"
slug: /java/java/BaseVector-EmbeddedText
sidebar_label: "EmbeddedText"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションの構造体フィールドに格納されたテキストを検索するために使用される埋め込みテキストです。このテキストは検索時にサーバー側で埋め込まれます。BaseVector を実装します。 | Java"
type: origin
token: shared-BaseVector-EmbeddedText
displayed_sidebar: javaSidebar

---

# EmbeddedText

コレクションの構造体フィールドに格納されたテキストを検索するために使用される埋め込みテキストです。このテキストは検索時にサーバー側で埋め込まれます。[BaseVector](./BaseVector-BaseVector) を実装します。

```java
io.milvus.v2.service.vector.request.data.EmbeddedText
```

## コンストラクター\{#constructor}

文字列から埋め込みテキストを構築します。

```java
EmbeddedText(String data)
```

**戻り値:**

**EmbeddedText** のインスタンスです。

**メソッド:**

- `getPlaceholderType()`（*PlaceholderType*）

    埋め込みテキストのプレースホルダータイプである `PlaceholderType.VarChar` を返します。

- `getData()`（*Object*）

    テキストデータを文字列として返します。

## 例\{#example}

```java
import io.milvus.v2.service.vector.request.data.EmbeddedText;

EmbeddedText text = new EmbeddedText("some text to search");
```
