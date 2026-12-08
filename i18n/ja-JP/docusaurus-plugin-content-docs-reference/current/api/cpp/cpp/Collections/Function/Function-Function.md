---
title: "Function | C++"
slug: /cpp/cpp/Function-Function
sidebar_label: "Function"
beta: false
added_since: v2.6.1
last_modified: FALSE
deprecate_since: false
notebook: false
description: "このクラスは、検索リランキングおよび全文検索で使用されるすべての組み込み関数オブジェクトの基底クラスです。スキーマレベルの関数（BM25 トークナイザーなど）の基底としても使用されます。`FunctionPtr`（`std:sharedptr`）を `CollectionSchema::AddFunction()` または `FunctionScore::AddFunction()` に渡します。 | C++"
type: docx
token: MvE4d5F6vovZTUxxLtqcwedbndf
sidebar_position: 25
keywords: 
  - ベクトルインデックス
  - オープンソースのベクトルデータベース
  - オープンソースのベクトルデータベース
  - ベクトルデータベースの例
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - Function
  - cppv30
displayed_sidebar: cppSidebar

---

# Function

このクラスは、検索リランキングおよび全文検索で使用されるすべての組み込み関数オブジェクトの基底クラスです。スキーマレベルの関数（BM25 トークナイザーなど）の基底としても使用されます。`FunctionPtr`（`std::shared_ptr<Function>`）を `CollectionSchema::AddFunction()` または [FunctionScore](./Vector-FunctionScore)`::AddFunction()` に渡します。

```cpp
Function();
Function(std::string name, FunctionType function_type, std::string description = "");

using FunctionPtr = std::shared_ptr<Function>;
```

**パラメーター:**

- **name** (*std::string*)

    この関数インスタンスの一意の名前です。

- **function_type** (*FunctionType*)

    関数の型です。値: `UNKNOWN=0`、`BM25=1`、`TEXTEMBEDDING=2`、`RERANK=3`、`MINHASH=4`、`MOLFINGERPRINT=5`。
    詳細は、[FunctionType](./Collections-FunctionType) を参照してください。

- **description** (*std::string*)

    省略可能な説明です。デフォルト: `""`。

**メソッド:**

- `const std::string& Name() const` / `Status SetName(std::string name)`

    関数名を取得または設定します。

- `const std::string& Description() const` / `Status SetDescription(std::string description)`

    省略可能な関数の説明を取得または設定します。

- `FunctionType GetFunctionType() const` / `virtual Status SetFunctionType(FunctionType ft)`

    関数型を取得または設定します。詳細は、[FunctionType](./Collections-FunctionType) を参照してください。

- `const std::vector<std::string>& InputFieldNames() const` / `Status AddInputFieldName(std::string name)`

    入力フィールド名（この関数が読み取るフィールド）を取得または追加します。

- `const std::vector<std::string>& OutputFieldNames() const` / `Status AddOutputFieldName(std::string name)`

    出力フィールド名（この関数が書き込むフィールド）を取得または追加します。

- `virtual Status AddParam(const std::string& key, const std::string& value)`

    関数型に固有の追加のキーと値のパラメーターを追加します。

- `virtual const std::unordered_map<std::string, std::string>& Params() const`

    すべての追加パラメーターを返します。

## 関連する型\{#related-types}

- [RRFRerank](./Function-RRFRerank)

- [WeightedRerank](./Function-WeightedRerank)

- [BoostRerank](./Function-BoostRerank)

- [DecayRerank](./Function-DecayRerank)

- [ModelRerank](./Function-ModelRerank)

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
