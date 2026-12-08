---
title: "FieldSchema | C++"
slug: /cpp/cpp/Collections-FieldSchema
sidebar_label: "FieldSchema"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "このクラスは、コレクションスキーマ内の 1 つのフィールドを表します。コレクションの構造を定義する際は、`FieldSchema` のインスタンスを `CollectionSchema:AddField()` に渡します。`FieldSchema` は流暢な With&ast; ビルダー API をサポートしているため、定義を 1 行でチェーンできます。 | C++"
type: docx
token: CmVxdb9mxoe1UixZ3nxc2fmCnOg
sidebar_position: 24
keywords: 
  - milvus ベクトル データベース
  - milvus db
  - milvus ベクトル db
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - cloud
  - FieldSchema
  - cppv30
displayed_sidebar: cppSidebar

---

# FieldSchema

このクラスは、コレクションスキーマ内の 1 つのフィールドを表します。コレクションの構造を定義する際は、`FieldSchema` のインスタンスを `CollectionSchema::AddField()` に渡します。`FieldSchema` は流暢な With* ビルダー API をサポートしているため、定義を 1 行でチェーンできます。

```cpp
FieldSchema();
FieldSchema(std::string name, DataType data_type,
            std::string description = "",
            bool is_primary_key = false,
            bool auto_id = false);
```

**パラメータ:**

- **name** (*std::string*)

    フィールド名を設定します。コレクション内で一意である必要があります。

- **data_type** (*DataType*)

    フィールドのデータ型を設定します。サポートされているすべての値については、`DataType` を参照してください。
    詳細については、[DataType](./Collections-DataType) を参照してください。

- **description** (*std::string*)

    任意の人間が読める説明を設定します。デフォルト: `""`。

- **is_primary_key** (*bool*)

    `true` の場合、このフィールドは主キーです。各コレクションには、主キーフィールドが必ず 1 つだけ必要です。主キーの型としてサポートされるのは `INT64` と `VARCHAR` のみです。デフォルト: `false`。

- **auto_id** (*bool*)

    `true` の場合、サーバーは挿入時に主キー値を自動生成します。`is_primary_key` が `true` の場合にのみ有効です。デフォルト: `false`。

**メソッド:**

- `FieldSchema& WithName(std::string name)`

    フィールド名を設定します。

- `void SetName(std::string name)`

    フィールド名を設定します。

- `const std::string& Name() const`

    フィールド名を返します。

- `FieldSchema& WithDataType(DataType data_type)`

    論理フィールド型を設定します。詳細については、[DataType](./Collections-DataType) を参照してください。

- `void SetDataType(DataType dt)`

    論理フィールド型を設定します。詳細については、[DataType](./Collections-DataType) を参照してください。

- `DataType FieldDataType() const`

    論理フィールド型を返します。

- `FieldSchema& WithDescription(std::string description)`

    省略可能なフィールドの説明を設定します。

- `void SetDescription(std::string description)`

    省略可能なフィールドの説明を設定します。

- `const std::string& Description() const`

    フィールドの説明を返します。

- `WithPrimaryKey(bool is_primary_key)`

    このフィールドを主キーとしてマークします。主キーにできるのは `INT64` と `VARCHAR` フィールドのみです。

- `void SetPrimaryKey(bool is_primary_key)`

    このフィールドを主キーとしてマークします。

- `bool IsPrimaryKey() const`

    このフィールドが主キーであるかどうかを返します。

- `WithAutoID(bool auto_id)`

    挿入時にサーバー側で主キー値を自動生成できるようにします。`WithPrimaryKey(true)` も設定されている場合にのみ有効です。

- `void SetAutoID(bool auto_id)`

    挿入時にサーバー側で主キー値を自動生成できるようにします。

- `bool AutoID() const`

    挿入時に主キー値が自動生成されるかどうかを返します。

- `WithDimension(uint32_t dimension)`

    ベクトルの次元を設定します。`FLOAT_VECTOR`、`FLOAT16_VECTOR`、`BFLOAT16_VECTOR`、`INT8_VECTOR` フィールドでは**必須**です。`BINARY_VECTOR` の場合、次元は 8 の倍数である必要があります。

- `bool SetDimension(uint32_t dimension)`

    ベクトルの次元を設定します。次元が適用されたかどうかを返します。

- `uint32_t Dimension() const`

    ベクトルの次元を返します。

- `WithMaxLength(uint32_t length)`

    `VARCHAR` フィールドの最大バイト長を設定します。`VARCHAR` フィールドでは**必須**です。最大値: 65535。

- `void SetMaxLength(uint32_t length)`

    `VARCHAR` フィールドの最大バイト長を設定します。

- `uint32_t MaxLength() const`

    `VARCHAR` フィールドの最大バイト長を返します。

- `WithElementType(DataType dt)`

    `ARRAY` フィールドの要素型を設定します。`ARRAY` フィールドでは**必須**です。サポートされる要素型は、`JSON` を除くすべてのスカラー型です。

- `void SetElementType(DataType dt)`

    `ARRAY` フィールドの要素型を設定します。

- `DataType ElementType() const`

    `ARRAY` フィールドの要素型を返します。

- `WithMaxCapacity(uint32_t capacity)`

    `ARRAY` フィールド内の要素の最大数を設定します。`ARRAY` フィールドでは**必須**です。

- `void SetMaxCapacity(uint32_t capacity)`

    `ARRAY` フィールド内の要素の最大数を設定します。

- `uint32_t MaxCapacity() const`

    `ARRAY` フィールド内の要素の最大数を返します。

- `WithPartitionKey(bool partition_key)`

    このフィールドをパーティションキーとして指定します。コレクションごとに、パーティションキーにできるフィールドは最大 1 つです。

- `void SetPartitionKey(bool partition_key)`

    このフィールドをパーティションキーとして指定します。

- `bool IsPartitionKey() const`

    このフィールドがパーティションキーであるかどうかを返します。

- `WithClusteringKey(bool clustering_key)`

    データクラスタリング用のクラスタリングキーとして、このフィールドを指定します。コレクションごとに指定できるフィールドは最大 1 つです。

- `void SetClusteringKey(bool clustering_key)`

    データクラスタリング用のクラスタリングキーとして、このフィールドを指定します。

- `bool IsClusteringKey() const`

    このフィールドがクラスタリングキーであるかどうかを返します。

- `WithNullable(bool nullable)`

    このフィールドに `null` 値を許可します。主キーを除くすべてのスカラーフィールドでサポートされます。デフォルト: `false`。

- `void SetNullable(bool nullable)`

    このフィールドに `null` 値を許可します。

- `bool IsNullable() const`

    このフィールドで `null` 値が許可されるかどうかを返します。

- `WithElementNullable(bool element_nullable)`

    ネストされた Array サブフィールドの内部値（リーフ）を null にできるかどうかを設定します。構造体サブフィールドとして使用されるネストされた Array サブフィールドにのみ適用されます。`true` の場合、内部 Array 内で null 値を使用できます。一方、内部 Array 自体を null にできるかどうかは、サブフィールドの nullable フラグによって制御されます。通常のスカラー/ベクトルサブフィールド（scalar/vector）では、`WithNullable` を使用して要素レベルの null を表現します。Array 以外のサブフィールドでこのフラグを設定すると、作成時または追加時（create/add.）に拒否されます。デフォルト: `false`。

- `void SetElementNullable(bool element_nullable)`

    ネストされた Array サブフィールドの内部値（リーフ）を null にできるかどうかを設定します。

- `bool IsElementNullable() const`

    内部 Array のリーフを null にできるかどうかを返します。構造体サブフィールドとして使用されるネストされた Array サブフィールドにのみ適用されます。

- `WithDefaultValue(const nlohmann::json& val)`

    エンティティがこのフィールドの値を指定しない場合に使用されるデフォルト値を設定します。`JSON` または `ARRAY` フィールドではサポートされません。

- `void SetDefaultValue(const nlohmann::json& val)`

    エンティティがこのフィールドの値を指定しない場合に使用されるデフォルト値を設定します。

- `nlohmann::json DefaultValue() const`

    フィールドのデフォルト値を返します。

- `EnableAnalyzer(bool enable)`

    `VARCHAR` フィールドのトークン化/text 分析を有効にします。テキスト一致および全文検索機能に必要です。

- `bool IsEnableAnalyzer() const`

    このフィールドでテキスト分析が有効かどうかを返します。

- `EnableMatch(bool enable)`

    `VARCHAR` フィールドで `TEXT_MATCH` フィルタリングを有効にします。`EnableAnalyzer(true)` が必要です。

- `bool IsEnableMatch() const`

    このフィールドで `TEXT_MATCH` フィルタリングが有効かどうかを返します。

- `WithAnalyzerParams(const nlohmann::json& params)`

    `VARCHAR` フィールドのテキストアナライザー設定（トークナイザー、フィルターなど）を設定します。`WithMultiAnalyzerParams()` と併用できません。

- `void SetAnalyzerParams(const nlohmann::json& params)`

    `VARCHAR` フィールドのテキストアナライザー設定を設定します。

- `nlohmann::json AnalyzerParams() const`

    フィールドのテキストアナライザー設定を返します。

- `WithMultiAnalyzerParams(const nlohmann::json& params)`

    多言語テキストフィールド向けに、言語別のアナライザー構成を指定します。`WithAnalyzerParams()` と併用できません。

- `void SetMultiAnalyzerParams(const nlohmann::json& params)`

    多言語テキストフィールドの言語別アナライザー構成を設定します。

- `nlohmann::json MultiAnalyzerParams() const`

    フィールドの言語別アナライザー構成を返します。

- `void SetTypeParams(const std::map<std::string, std::string>& params)`

    フィールドに追加のキーと値の設定をマージします。`SetDimension`、`SetMaxLength`、`SetMaxCapacity` を介して設定された値は、型パラメーターにマップとして格納されます。

- `void SetTypeParams(std::map<std::string, std::string>&& params)`

    フィールドに追加のキーと値の設定をマージします。マップは右辺値参照として渡されます。

- `const std::map<std::string, std::string>& TypeParams() const`

    フィールドの追加のキーと値の設定を返します。

- `FieldSchema& AddTypeParam(const std::string& key, const std::string& val)`

    フィールドに 1 つの追加のキーと値の設定を追加します。

- `FieldSchema& WithExternalField(std::string field_name)`

    このスキーマフィールドを外部ソース内の対応するフィールドにマップします。外部コレクションで使用します。

- `void SetExternalField(std::string external_field)`

    このスキーマフィールドを外部ソース内の対応するフィールドにマップします。

- `const std::string& ExternalField() const`

    マップされた外部ソースフィールド名を返します。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include <milvus/MilvusClientV2.h>
using namespace milvus;

CollectionSchemaPtr schema = std::make_shared<CollectionSchema>();

// INT64 primary key with auto-generated IDs
schema->AddField(FieldSchema("id", DataType::INT64, "primary key")
                     .WithPrimaryKey(true).WithAutoID(true));

// VARCHAR field with text search enabled
schema->AddField(FieldSchema("title", DataType::VARCHAR, "article title")
                     .WithMaxLength(512)
                     .EnableAnalyzer(true)
                     .EnableMatch(true));

// Nullable INT32 field with a default value
schema->AddField(FieldSchema("views", DataType::INT32, "view count")
                     .WithNullable(true)
                     .WithDefaultValue(0));

// ARRAY of up to 5 VARCHAR tags
schema->AddField(FieldSchema("tags", DataType::ARRAY, "tag list")
                     .WithElementType(DataType::VARCHAR)
                     .WithMaxCapacity(5));

// 128-dim float vector
schema->AddField(FieldSchema("vec", DataType::FLOAT_VECTOR, "embedding")
                     .WithDimension(128));

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));
client->CreateCollection(
    CreateCollectionRequest()
        .WithCollectionName("my_collection")
        .WithCollectionSchema(schema)
        .AddIndex(IndexDesc("vec", "", IndexType::HNSW, MetricType::COSINE)));
```
