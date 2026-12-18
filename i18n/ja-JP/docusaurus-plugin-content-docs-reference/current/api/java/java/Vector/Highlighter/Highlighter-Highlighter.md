---
title: "Highlighter | Java"
slug: /java/java/Highlighter-Highlighter
sidebar_label: "Highlighter"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "`Highlighter` インスタンスは、検索結果のテキストフィールドに対する後処理の用語ハイライトを設定します。ハイライターには、Lexical ハイライターとセマンティックハイライターの 2 種類があります。 | Java"
type: docx
token: XzmYdQU59oMUagxiKVicyG8zn6f
sidebar_position: 1
keywords: 
  - レコメンダーシステム
  - 情報検索
  - 次元削減
  - HNSW アルゴリズム
  - zilliz
  - zilliz cloud
  - クラウド
  - Highlighter
  - javaV230
displayed_sidebar: javaSidebar

---

# Highlighter

`Highlighter` インスタンスは、検索結果のテキストフィールドに対する後処理の用語ハイライトを設定します。ハイライターには、Lexical ハイライターとセマンティックハイライターの 2 種類があります。

```java
io.milvus.v2.service.vector.request.highlighter.Highlighter
```

## メソッド\{#methods}

`Highlighter` インターフェースのメソッドは以下の通りです。

- `highlightType()`

    ハイライターの種類を返します。

- `getParams()`

    ハイライターのパラメーターをキーと値のペアとして返します。

## 関連操作\{#related-operations}

- [LexicalHighlighter](./Highlighter-LexicalHighlighter)

- [SemanticHighlighter](./Highlighter-SemanticHighlighter)

## 例\{#example}

```java
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import io.milvus.v2.service.vector.request.highlighter.Highlighter;
import io.milvus.v2.service.vector.request.highlighter.LexicalHighlighter;
import java.util.Arrays;
import java.util.Collections;

Highlighter highlighter = LexicalHighlighter.builder()
        .highlightSearchText(true)
        .preTags(Arrays.asList("{"))
        .postTags(Arrays.asList("}"))
        .build();

SearchReq searchReq = SearchReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(new EmbeddedText("test")))
        .annsField("sparse_vector")
        .topK(10)
        .highlighter(highlighter)
        .build();
```
