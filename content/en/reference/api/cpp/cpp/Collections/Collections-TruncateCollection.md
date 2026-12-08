---
title: "TruncateCollection() | C++"
slug: /cpp/cpp/Collections-TruncateCollection
sidebar_label: "TruncateCollection()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "Truncate a collection, removing all data while keeping the collection structure. | C++"
type: docx
token: GCNTd5HUkogWVDxUcuLcEusZnlh
sidebar_position: 33
keywords: 
  - Recommender systems
  - information retrieval
  - dimension reduction
  - hnsw algorithm
  - zilliz
  - zilliz cloud
  - cloud
  - TruncateCollection()
  - cppv30
displayed_sidebar: cppSidebar

---

# TruncateCollection()

Truncate a collection, removing all data while keeping the collection structure.

```cpp
Status TruncateCollection(const TruncateCollectionRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = TruncateCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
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

**RETURNS:**

*[Status](./Client-Status)*

Returns a status indicating whether the operation succeeded.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

Demonstrates TruncateCollection() with the C++ SDK.

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::TruncateCollectionRequest();
util::CheckStatus(client->TruncateCollection(request));
```
