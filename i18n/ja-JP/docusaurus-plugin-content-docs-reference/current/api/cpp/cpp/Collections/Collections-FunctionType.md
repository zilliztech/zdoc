---
title: "FunctionType | C++"
slug: /cpp/cpp/Collections-FunctionType
sidebar_label: "FunctionType"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "コレクションスキーマの関数でサポートされる関数型を列挙します。 | C++"
type: docx
token: InoydNBt1osec5xj0C6cPCsRnTd
sidebar_position: 38
keywords: 
  - llm eval
  - Sparse vs Dense
  - Dense ベクトル
  - Hierarchical Navigable Small Worlds
  - zilliz
  - zilliz cloud
  - cloud
  - FunctionType
  - cppv30
displayed_sidebar: cppSidebar

---

# FunctionType

Milvus コレクションのスキーマで使用できる関数型を定義します。

```cpp
enum class FunctionType {
    UNKNOWN = 0,
    BM25 = 1,
    TEXTEMBEDDING = 2,
    RERANK = 3,
    MINHASH = 4,
    MOLFINGERPRINT = 5,
};
```

**定数:**

- **UNKNOWN** (0)

    関数型が設定されていません。

- **BM25** (1)

    テキストから全文検索用のスパースベクトルを生成します。

- **TEXTEMBEDDING** (2)

    密なテキスト埋め込みを生成します。

- **RERANK** (3)

    複数のベクトルフィールドの結果を再ランク付けまたは結合します。

- **MINHASH** (4)

    集合の類似度を近似するための MinHash シグネチャを生成します。

- **MOLFINGERPRINT** (5)

    化学ワークロード向けの分子フィンガープリントを生成します。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include <milvus/types/Function.h>
using namespace milvus;

// Add a BM25 full-text-search function to the collection schema
Function bm25("text_bm25", FunctionType::BM25, "Full-text search over the title field");
bm25.AddInputFieldName("title");
bm25.AddOutputFieldName("title_bm25");

CollectionSchema schema("my_collection");
schema.AddFunction(std::make_shared<Function>(bm25));
```
