---
title: "DropFunctionField() | C++"
slug: /cpp/cpp/Collections-DropFunctionField
sidebar_label: "DropFunctionField()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Drop a function of an existing collection together with its output field and bound index. | C++"
type: docx
token: CC9zdTSe3onmvrxGs5ic0e8inJd
sidebar_position: 37
keywords: 
  - RAG
  - NLP
  - Neural Network
  - Deep Learning
  - zilliz
  - zilliz cloud
  - cloud
  - DropFunctionField()
  - cppv30
displayed_sidebar: cppSidebar

---

# DropFunctionField()

Drop a function of an existing collection together with its output field and bound index.

```cpp
Status DropFunctionField(const DropFunctionFieldRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = DropFunctionFieldRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFunctionName(function_name);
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

- `WithFunctionName(std::string function_name)`

    Set the name of the function to drop.

- `SetFunctionName(std::string function_name)`

    Set the name of the function to drop together with its output fields.

**RETURNS:**

*[Status](./Client-Status)*

Returns a status indicating whether the operation succeeded.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

Demonstrates DropFunctionField() with the C++ SDK.

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::DropFunctionFieldRequest();
util::CheckStatus(client->DropFunctionField(request));
```
