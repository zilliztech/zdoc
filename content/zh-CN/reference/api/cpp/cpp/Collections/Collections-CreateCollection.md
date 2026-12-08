---
title: "CreateCollection() | C++"
slug: /cpp/cpp/Collections-CreateCollection
sidebar_label: "CreateCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作使用给定的 Schema 和选项创建 Collection。 | C++"
type: docx
token: IQZ6dYY6hoNwfxxOJIjcVRqEn97
sidebar_position: 14
keywords: 
  - RAG
  - NLP
  - 神经网络
  - 深度学习
  - zilliz
  - zilliz cloud
  - cloud
  - CreateCollection()
  - cppv30
displayed_sidebar: cppSidebar

---

# CreateCollection()

此操作使用给定的 Schema 和选项创建 Collection。

要以原子方式创建索引，请使用 [IndexParam](./Management-IndexParam)。

```cpp
Status CreateCollection(const CreateCollectionRequest& request)
```

## 请求语法\{#request-syntax}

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

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置在其中创建 Collection 的 Database 名称。

- `SetDatabaseName(const std::string& db_name)`

    设置在其中创建 Collection 的 Database 名称。

- `WithCollectionName(const std::string& collection_name)`

    设置要创建的 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。注意：由于历史原因，[CollectionSchema](./Collections-CollectionSchema) 也包含一个 Collection 名称。SetCollectionName() 将覆盖 [CollectionSchema](./Collections-CollectionSchema) 的 Collection 名称。

- `WithDescription(const std::string& description)`

    设置 Collection 的描述。

- `SetDescription(const std::string& description)`

    设置 Collection 的描述。

- `WithCollectionSchema(const CollectionSchemaPtr& schema)`

    设置用于定义 Collection 字段的 Collection Schema。接收指向该 Schema 的共享指针（const CollectionSchemaPtr&）。

- `SetCollectionSchema(const CollectionSchemaPtr& schema)`

    设置 Collection Schema。

- `WithNumPartitions(int64_t num_partitions)`

    设置当 Collection 使用 Partition Key 字段时创建的 Partition 数量。

- `SetNumPartitions(int64_t num_partitions)`

    设置存在 Partition Key 时的 Partition 数量。

- `WithNumShards(int64_t num_shards)`

    设置 Collection 的分片数。

- `SetNumShards(int64_t num_shards)`

    设置 Collection 的分片数。注意：由于历史原因，[CollectionSchema](./Collections-CollectionSchema) 也包含分片数。SetNumShards() 将覆盖 [CollectionSchema](./Collections-CollectionSchema) 的 shards_num。

- `WithConsistencyLevel(ConsistencyLevel level)`

    设置 Collection 的默认一致性级别。

- `SetConsistencyLevel(ConsistencyLevel level)`

    设置此 Collection 的默认一致性级别。

- `WithProperties(std::unordered_map<std::string, std::string>&& properties)`

    设置 Collection 级属性，例如“collection.ttl.seconds”，用于定义 TTL 保留窗口。该映射以右值引用传递，因此请使用 std::move 传递。

- `SetProperties(std::unordered_map<std::string, std::string>&& properties)`

    设置此 Collection 的属性。例如，“collection.ttl.seconds”设置 Collection 级 TTL 保留窗口。

- `AddProperty(const std::string& key, const std::string& property)`

    以键值对形式添加单个 Collection 级属性。

- `WithIndexParams(std::vector<IndexParam>&& index_params)`

    设置随 Collection 一起创建的索引。这是首选的创建输入。

- `SetIndexParams(std::vector<IndexParam>&& index_params)`

    设置随 Collection 一起创建的索引。这是首选的创建输入。

- `AddIndexParam(IndexParam&& index_param)`

    添加一个随 Collection 一起创建的索引。这是首选的创建输入。

- `WithIndexes(std::vector<IndexDesc>&& indexes)`

    **已弃用。** 设置旧版索引描述符。请改用 `WithIndexParams()`。

- `SetIndexes(std::vector<IndexDesc>&& indexes)`

    **已弃用。** 设置旧版索引描述符。请改用 `SetIndexParams()`。

- `AddIndex(IndexDesc&& index)`

    **已弃用。** 添加旧版索引描述符。请改用 `AddIndexParam()`。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示 Collection 是否已成功创建。

**异常：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

在已连接的 MilvusClientV2 上调用 CreateCollection()，以使用 Schema 和一致性级别创建 Collection。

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
