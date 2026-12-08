---
title: "DropCollectionFieldProperties() | C++"
slug: /cpp/cpp/Collections-DropCollectionFieldProperties
sidebar_label: "DropCollectionFieldProperties()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation removes the specified properties from a field of an existing collection. | C++"
type: docx
token: FCj5dkwVqo6Mlsxi6w9c3c9xnZb
sidebar_position: 21
keywords: 
  - Zilliz database
  - Unstructured Data
  - vector database
  - IVF
  - zilliz
  - zilliz cloud
  - cloud
  - DropCollectionFieldProperties()
  - cppv30
displayed_sidebar: cppSidebar

---

# DropCollectionFieldProperties()

This operation removes the specified properties from a field of an existing collection.

```cpp
Status DropCollectionFieldProperties(const DropCollectionFieldPropertiesRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = DropCollectionFieldPropertiesRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFieldName(field_name)
    .WithPropertyKeys(keys)
    .AddPropertyKey(key);
```

**REQUEST METHODS:**

- `WithDatabaseName(const std::string& db_name)`

    Sets the target database name; the default database is used if it is empty.

- `SetDatabaseName(const std::string& db_name)`

    Set target db name, use default database if it is empty.

- `WithCollectionName(const std::string& collection_name)`

    Sets the name of the collection that contains the target field.

- `SetCollectionName(const std::string& collection_name)`

    Set the collection name.

- `WithFieldName(const std::string& field_name)`

    Sets the name of the field whose properties will be dropped.

- `SetFieldName(const std::string& field_name)`

    Set name of the field.

- `WithPropertyKeys(std::set<std::string>&& keys)`

    Sets the property keys to drop from the field. The request takes ownership of the set via an rvalue reference, so pass it with std::move.

- `SetPropertyKeys(std::set<std::string>&& keys)`

    Set the property keys to drop from the field. The request takes ownership of the set via an rvalue reference, so pass it with std::move.

- `AddPropertyKey(const std::string& key)`

    Adds a single property key to drop from the field.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the field properties were dropped successfully.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

Call DropCollectionFieldProperties() on a connected MilvusClientV2 to drop the properties of a field.

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::DropCollectionFieldPropertiesRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFieldName(field_name)
    .AddPropertyKey("mmap.enabled");
status = client->DropCollectionFieldProperties(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
