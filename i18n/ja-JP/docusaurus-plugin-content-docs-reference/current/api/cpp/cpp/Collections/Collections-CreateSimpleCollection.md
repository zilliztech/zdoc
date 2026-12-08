---
title: "CreateSimpleCollection() | C++"
slug: /cpp/cpp/Collections-CreateSimpleCollection
sidebar_label: "CreateSimpleCollection()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作では、プライマリフィールドとベクトルフィールドを持つシンプルなコレクションを作成します。 | C++"
type: docx
token: HWQYdK1lIoLiQGxaqMkc2ZeOnge
sidebar_position: 15
keywords: 
  - ナレッジベース
  - 自然言語処理
  - AIチャットボット
  - コサイン距離
  - zilliz
  - zilliz cloud
  - cloud
  - CreateSimpleCollection()
  - cppv30
displayed_sidebar: cppSidebar

---

# CreateSimpleCollection()

プライマリフィールドとベクトルフィールドを持つシンプルなコレクションを作成します。

```cpp
Status CreateSimpleCollection(const CreateSimpleCollectionRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = CreateSimpleCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPrimaryFieldName(primary_field_name)
    .WithPrimaryFieldType(primary_field_type)
    .WithVectorFieldName(vector_field_name)
    .WithDimension(dimension)
    .WithConsistencyLevel(level)
    .WithMetricType(metric_type)
    .WithAutoID(auto_id)
    .WithEnableDynamicField(enable_dynamic_field)
    .WithMaxLength(max_length);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが使用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが使用されます。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithPrimaryFieldName(const std::string& primary_field_name)`

    プライマリフィールド名を設定します。デフォルト値は "id" です。

- `SetPrimaryFieldName(const std::string& primary_field_name)`

    プライマリフィールド名を設定します。デフォルト値は "id" です。

- `WithPrimaryFieldType(DataType primary_field_type)`

    プライマリフィールドのデータ型を設定します。デフォルト値は INT64 です。

- `SetPrimaryFieldType(DataType primary_field_type)`

    プライマリフィールドのデータ型を設定します。デフォルト値は INT64 です。

- `WithVectorFieldName(const std::string& vector_field_name)`

    ベクトルフィールドの名前を設定します。デフォルト値は「ベクトル」です。

- `SetVectorFieldName(const std::string& vector_field_name)`

    ベクトルフィールドの名前を設定します。デフォルト値は「ベクトル」です。

- `WithDimension(int64_t dimension)`

    ベクトルフィールドの次元数を設定します。デフォルト値は 0 です。次元数には 0 以外の値を指定する必要があります。

- `SetDimension(int64_t dimension)`

    ベクトルフィールドの次元数を設定します。デフォルト値は 0 です。次元数には 0 以外の値を指定する必要があります。

- `WithConsistencyLevel(milvus::ConsistencyLevel level)`

    コレクションの整合性レベルを設定します。デフォルト値は BOUNDED です。[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `SetConsistencyLevel(milvus::ConsistencyLevel level)`

    コレクションの整合性レベルを設定します。デフォルト値は BOUNDED です。

- `WithMetricType(milvus::MetricType metric_type)`

    コレクションのメトリックタイプを設定します。デフォルト値は COSINE です。[MetricType](./Management-MetricType) を参照してください。

- `SetMetricType(milvus::MetricType metric_type)`

    コレクションのメトリックタイプを設定します。デフォルト値は COSINE です。

- `WithAutoID(bool auto_id)`

    自動 ID 生成フラグを設定します。デフォルト値は false です。

- `SetAutoID(bool auto_id)`

    自動 ID 生成フラグを設定します。デフォルト値は false です。

- `WithEnableDynamicField(bool enable_dynamic_field)`

    動的フィールドの有効化フラグを設定します。デフォルト値は true です。

- `SetEnableDynamicField(bool enable_dynamic_field)`

    動的フィールドの有効化フラグを設定します。デフォルト値は true です。

- `WithMaxLength(int64_t max_length)`

    プライマリフィールドが VARCHAR の場合、その最大長を設定します。デフォルト値は 65535 です。

- `SetMaxLength(int64_t max_length)`

    プライマリフィールドが VARCHAR の場合、その最大長を設定します。デフォルト値は 65535 です。

**戻り値:**

*[Status](./Client-Status)*

`status.IsOk()` を確認して成功を判定します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。詳細は、[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->CreateCollection(milvus::CreateSimpleCollectionRequest()
                                      .WithCollectionName(collection_name)
                                      .WithPrimaryFieldName(field_id)
                                      .WithVectorFieldName(field_vector)
                                      .WithDimension(dimension));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
