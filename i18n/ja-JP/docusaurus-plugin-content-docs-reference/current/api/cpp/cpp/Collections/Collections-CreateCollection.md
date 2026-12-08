---
title: "CreateCollection() | C++"
slug: /cpp/cpp/Collections-CreateCollection
sidebar_label: "CreateCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定されたスキーマとオプションを使用してコレクションを作成します。 | C++"
type: docx
token: IQZ6dYY6hoNwfxxOJIjcVRqEn97
sidebar_position: 14
keywords: 
  - RAG
  - NLP
  - Neural Network
  - Deep Learning
  - zilliz
  - zilliz cloud
  - cloud
  - CreateCollection()
  - cppv30
displayed_sidebar: cppSidebar

---

# CreateCollection()

この操作は、指定されたスキーマとオプションを使用してコレクションを作成します。

インデックスをアトミックに作成するには、[IndexParam](./Management-IndexParam) を使用してください。

```cpp
Status CreateCollection(const CreateCollectionRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = CreateCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithDescription(description)
    .WithCollectionSchema(schema)
    .WithNumPartitions(num_partitions)
    .WithNumShards(num_shards)
    .WithConsistencyLevel(level)
    .WithProperties(properties)
    .AddProperty(key, property)
    .WithIndexParams(index_params)
    .AddIndexParam(index_param);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    コレクションを作成するデータベースの名前を設定します。

- `SetDatabaseName(const std::string& db_name)`

    コレクションを作成するデータベースの名前を設定します。

- `WithCollectionName(const std::string& collection_name)`

    作成するコレクションの名前を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクションの名前を設定します。注記：過去の経緯により、[CollectionSchema](./Collections-CollectionSchema) にもコレクション名が含まれています。SetCollectionName() は [CollectionSchema](./Collections-CollectionSchema) のコレクション名を上書きします。

- `WithDescription(const std::string& description)`

    コレクションの説明を設定します。

- `SetDescription(const std::string& description)`

    コレクションの説明を設定します。

- `WithCollectionSchema(const CollectionSchemaPtr& schema)`

    コレクションのフィールドを定義するコレクションスキーマを設定します。スキーマへの共有ポインター（const CollectionSchemaPtr&）を受け取ります。

- `SetCollectionSchema(const CollectionSchemaPtr& schema)`

    コレクションスキーマを設定します。

- `WithNumPartitions(int64_t num_partitions)`

    コレクションがパーティションキーフィールドを使用する場合に作成されるパーティション数を設定します。

- `SetNumPartitions(int64_t num_partitions)`

    パーティションキーがある場合のパーティション数を設定します。

- `WithNumShards(int64_t num_shards)`

    コレクションのシャード数を設定します。

- `SetNumShards(int64_t num_shards)`

    コレクションのシャード数を設定します。注記：過去の経緯により、[CollectionSchema](./Collections-CollectionSchema) にもシャード数が含まれています。SetNumShards() は [CollectionSchema](./Collections-CollectionSchema) の shards_num を上書きします。

- `WithConsistencyLevel(ConsistencyLevel level)`

    コレクションのデフォルトの整合性レベルを設定します。

- `SetConsistencyLevel(ConsistencyLevel level)`

    このコレクションのデフォルトの整合性レベルを設定します。

- `WithProperties(std::unordered_map<std::string, std::string>&& properties)`

    TTL 保持期間を定義する「コレクション.ttl.seconds」などのコレクションレベルのプロパティを設定します。マップは右辺値参照で渡されるため、std::move を使用して渡します。

- `SetProperties(std::unordered_map<std::string, std::string>&& properties)`

    このコレクションのプロパティを設定します。たとえば、「コレクション.ttl.seconds」はコレクションレベルの TTL 保持期間を設定します。

- `AddProperty(const std::string& key, const std::string& property)`

    コレクションレベルの単一のプロパティをキーと値のペアとして追加します。

- `WithIndexParams(std::vector<IndexParam>&& index_params)`

    コレクションとともに作成するインデックスを設定します。作成時には、この入力を使用することを推奨します。

- `SetIndexParams(std::vector<IndexParam>&& index_params)`

    コレクションとともに作成するインデックスを設定します。作成時には、この入力を使用することを推奨します。

- `AddIndexParam(IndexParam&& index_param)`

    コレクションとともに作成するインデックスを1つ追加します。作成時には、この入力を使用することを推奨します。

- `WithIndexes(std::vector<IndexDesc>&& indexes)`

    **非推奨です。** レガシーのインデックス記述子を設定します。代わりに `WithIndexParams()` を使用してください。

- `SetIndexes(std::vector<IndexDesc>&& indexes)`

    **非推奨です。** レガシーのインデックス記述子を設定します。代わりに `SetIndexParams()` を使用してください。

- `AddIndex(IndexDesc&& index)`

    **非推奨です。** レガシーのインデックス記述子を追加します。代わりに `AddIndexParam()` を使用してください。

**戻り値：**

*[Status](./Client-Status)*

コレクションが正常に作成されたかどうかを示す [Status](./Client-Status) を返します。

**エラー処理：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

接続済みの MilvusClientV2 で CreateCollection() を呼び出し、スキーマと整合性レベルを持つコレクションを作成します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

const std::string db_name = "default";
const std::string collection_name = "book";
const std::string description = "a collection for books";

milvus::CollectionSchema schema(collection_name);
schema.AddField(milvus::FieldSchema("id", milvus::DataType::INT64, "", true, false));
schema.AddField(milvus::FieldSchema("vector", milvus::DataType::FLOAT_VECTOR, "").WithDimension(8));

auto request = milvus::CreateCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithDescription(description)
    .WithCollectionSchema(std::make_shared<milvus::CollectionSchema>(schema))
    .WithConsistencyLevel(milvus::ConsistencyLevel::BOUNDED);
status = client->CreateCollection(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
