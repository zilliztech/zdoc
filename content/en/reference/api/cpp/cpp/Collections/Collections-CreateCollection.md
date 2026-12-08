---
title: "CreateCollection() | C++"
slug: /cpp/cpp/Collections-CreateCollection
sidebar_label: "CreateCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation creates a collection with the given schema and options. | C++"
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

This operation creates a collection with the given schema and options.

To create indexes atomically, use [IndexParam](./Management-IndexParam).

```cpp
Status CreateCollection(const CreateCollectionRequest& request)
```

## Request Syntax\{#request-syntax}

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

**REQUEST METHODS:**

- `WithDatabaseName(const std::string& db_name)`

    Sets the name of the database in which the collection is created.

- `SetDatabaseName(const std::string& db_name)`

    Set database name in which the collection is created.

- `WithCollectionName(const std::string& collection_name)`

    Sets the name of the collection to create.

- `SetCollectionName(const std::string& collection_name)`

    Set name of the collection. Note: due to history reason, the [CollectionSchema](./Collections-CollectionSchema) also contains a collection name. SetCollectionName() will override the collection name of [CollectionSchema](./Collections-CollectionSchema).

- `WithDescription(const std::string& description)`

    Sets the description of the collection.

- `SetDescription(const std::string& description)`

    Set the description of the collection.

- `WithCollectionSchema(const CollectionSchemaPtr& schema)`

    Sets the collection schema that defines the fields of the collection. Takes a shared pointer to the schema (const CollectionSchemaPtr&).

- `SetCollectionSchema(const CollectionSchemaPtr& schema)`

    Set collection schema.

- `WithNumPartitions(int64_t num_partitions)`

    Sets the number of partitions created when the collection uses a partition key field.

- `SetNumPartitions(int64_t num_partitions)`

    Set number of partitions when there is a partition key.

- `WithNumShards(int64_t num_shards)`

    Sets the number of shards of the collection.

- `SetNumShards(int64_t num_shards)`

    Set number of shards of the collection. Note: due to history reason, the [CollectionSchema](./Collections-CollectionSchema) also contains a shards number. SetNumShards() will override the shards_num of [CollectionSchema](./Collections-CollectionSchema).

- `WithConsistencyLevel(ConsistencyLevel level)`

    Sets the default consistency level of the collection.

- `SetConsistencyLevel(ConsistencyLevel level)`

    Set default consistency level of this collection.

- `WithProperties(std::unordered_map<std::string, std::string>&& properties)`

    Sets collection-level properties, such as "collection.ttl.seconds" to define a TTL retention window. The map is passed by rvalue reference, so pass it with std::move.

- `SetProperties(std::unordered_map<std::string, std::string>&& properties)`

    Set properties of this collection. For example, "collection.ttl.seconds" sets a collection-level TTL retention window.

- `AddProperty(const std::string& key, const std::string& property)`

    Adds a single collection-level property as a key-value pair.

- `WithIndexParams(std::vector<IndexParam>&& index_params)`

    Sets indexes to create along with the collection. This is the preferred creation input.

- `SetIndexParams(std::vector<IndexParam>&& index_params)`

    Sets indexes to create along with the collection. This is the preferred creation input.

- `AddIndexParam(IndexParam&& index_param)`

    Adds one index to create along with the collection. This is the preferred creation input.

- `WithIndexes(std::vector<IndexDesc>&& indexes)`

    **Deprecated.** Sets legacy index descriptors. Use `WithIndexParams()` instead.

- `SetIndexes(std::vector<IndexDesc>&& indexes)`

    **Deprecated.** Sets legacy index descriptors. Use `SetIndexParams()` instead.

- `AddIndex(IndexDesc&& index)`

    **Deprecated.** Adds a legacy index descriptor. Use `AddIndexParam()` instead.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the collection was created successfully.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

Call CreateCollection() on a connected MilvusClientV2 to create a collection with a schema and a consistency level.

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
