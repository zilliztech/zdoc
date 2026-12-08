---
title: "StructFieldSchema | C++"
slug: /cpp/cpp/Collections-StructFieldSchema
sidebar_label: "StructFieldSchema"
beta: false
added_since: v2.6.1
last_modified: FALSE
deprecate_since: false
notebook: false
description: "このクラスは、コレクションスキーマにおける構造体型フィールド（マルチベクトル型）を定義します。マルチベクトルスキーマの構築時に、`StructFieldSchema` インスタンスを `CollectionSchema:AddStructField()` に渡してください。`StructFieldSchema` は、メソッドチェーンに対応した With/Add ビルダー API を提供します。 | C++"
type: docx
token: E8V0dJNffoNiQHxsYyGcmQbennc
sidebar_position: 32
keywords: 
  - Similarity Search
  - multimodal RAG
  - llm hallucinations
  - hybrid search
  - zilliz
  - zilliz cloud
  - cloud
  - StructFieldSchema
  - cppv30
displayed_sidebar: cppSidebar

---

# StructFieldSchema

このクラスは、コレクションスキーマにおける構造体型フィールド（マルチベクトル型）を定義します。マルチベクトルスキーマの構築時に、`StructFieldSchema` インスタンスを `CollectionSchema::AddStructField()` に渡してください。`StructFieldSchema` は、メソッドチェーンに対応した With*/Add* ビルダー API を提供します。

```cpp
StructFieldSchema();
explicit StructFieldSchema(std::string name, std::string description = "");
```

**パラメータ:**

- **name** (*std::string*)

    構造体フィールドの名前です。コレクション内で一意である必要があります。

- **description** (*std::string*)

    任意の可読な説明です。デフォルト: `""`。

**メソッド:**

- `StructFieldSchema& WithName(std::string name)`

    フィールド名を設定し、メソッドチェーン用にスキーマを返します。

- `void SetName(std::string name)`

    フィールド名を設定します。

- `const std::string& Name() const`

    フィールド名を返します。

- `StructFieldSchema& WithDescription(std::string description)`

    説明を設定し、メソッドチェーン用にスキーマを返します。

- `void SetDescription(std::string description)`

    フィールドの説明を設定します。

- `const std::string& Description() const`

    フィールドの説明を返します。

- `StructFieldSchema& WithMaxCapacity(int64_t capacity)`

    構造体フィールドに格納できる要素の最大数を設定します。メソッドチェーン用にスキーマを返します。

- `void SetMaxCapacity(int64_t capacity)`

    構造体フィールドの最大容量を設定します。

- `int64_t MaxCapacity() const`

    構造体フィールドの最大容量を返します。

- `StructFieldSchema& WithNullable(bool nullable)`

    構造体フィールドが空の要素リストを格納できるかどうかを設定します。メソッドチェーン用にスキーマを返します。

- `void SetNullable(bool nullable)`

    構造体フィールドを null 許容にするかどうかを設定します。

- `bool IsNullable() const`

    構造体フィールドを null 許容にするかどうかを返します。

- `void SetTypeParams(const std::map<std::string, std::string>& params)`

    既存のキーを上書きせずに、追加のキーと値の設定を構造体フィールドにマージします。

- `void SetTypeParams(std::map<std::string, std::string>&& params)`

    既存のキーを上書きせずに、追加のキーと値の設定を構造体フィールドにマージします。マップは右辺値参照として渡されます。

- `const std::map<std::string, std::string>& TypeParams() const`

    構造体フィールドの追加のキーと値の設定を返します。

- `StructFieldSchema& AddTypeParam(const std::string& key, const std::string& val)`

    追加のキーと値の設定を 1 つ追加します。キーがすでに存在する場合、新しい値は無視されます。

- `StructFieldSchema& AddField(const FieldSchema& field_schema)`

    サブフィールド（構造体内のベクトルフィールド）を追加し、メソッドチェーン用にスキーマを返します。[FieldSchema](./Collections-FieldSchema) の詳細については、[FieldSchema](./Collections-FieldSchema) を参照してください。

- `const std::vector<FieldSchema>& Fields() const`

    これまでに追加されたサブフィールドのリストを返します。

- `const std::string& ExternalField() const`

    外部フィールドのマッピング名を返します。

- `void SetExternalField(std::string external_field)`

    外部フィールドのマッピング名を設定します。

- `StructFieldSchema& WithExternalField(std::string external_field)`

    外部フィールドのマッピング名を設定し、メソッドチェーン用にスキーマを返します。

## 例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

// Build a schema with a STRUCT field containing two vector sub-fields
CollectionSchemaPtr schema = std::make_shared<CollectionSchema>();
schema->AddField(FieldSchema("id", DataType::INT64).WithPrimaryKey(true).WithAutoID(true));

StructFieldSchema struct_field("embeddings", "multi-vector struct field");
struct_field
    .WithMaxCapacity(2)
    .AddField(FieldSchema("dense", DataType::FLOAT_VECTOR).WithDimension(128))
    .AddField(FieldSchema("sparse", DataType::SPARSE_FLOAT_VECTOR));

schema->AddStructField(struct_field);

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
auto status = client->CreateCollection(
    CreateCollectionRequest()
        .WithCollectionName("multi_vec_collection")
        .WithCollectionSchema(schema));
```
