---
title: "DropCollectionField() | C++"
slug: /cpp/cpp/Collections-DropCollectionField
sidebar_label: "DropCollectionField()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Drop a field from an existing collection. | C++"
type: docx
token: Qgmsdk9v3oAOXlxlx0nc1svZn2b
sidebar_position: 36
keywords: 
  - milvus benchmark
  - managed milvus
  - Serverless vector database
  - milvus open source
  - zilliz
  - zilliz cloud
  - cloud
  - DropCollectionField()
  - cppv30
displayed_sidebar: cppSidebar

---

# DropCollectionField()

Drop a field from an existing collection.

```cpp
Status DropCollectionField(const DropCollectionFieldRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = DropCollectionFieldRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFieldName(field_name);
```

**REQUEST METHODS:**

- `WithDatabaseName(const std::string& db_name)`

    Set target db name, use default database if it is empty.

- `SetDatabaseName(const std::string& db_name)`

    Set target db name, use default database if it is empty.

- `WithCollectionName(const std::string& collection_name)`

    Set name of the collection.

- `SetCollectionName(const std::string& collection_name)`

    Set the collection name.

- `WithFieldName(std::string field_name)`

    Set the name of the field to drop.

- `SetFieldName(std::string field_name)`

    Set the name of the field to drop.

- `WithFieldID(int64_t field_id)`

    Set the ID of the field to drop.

- `SetFieldID(int64_t field_id)`

    Set the ID of the field to drop.

**RETURNS:**

*[Status](./Client-Status)*

Returns a status indicating whether the operation succeeded.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

Demonstrates DropCollectionField() with the C++ SDK.

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::DropCollectionFieldRequest();
util::CheckStatus(client->DropCollectionField(request));
```
