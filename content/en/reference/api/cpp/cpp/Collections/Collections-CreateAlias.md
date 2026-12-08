---
title: "CreateAlias() | C++"
slug: /cpp/cpp/Collections-CreateAlias
sidebar_label: "CreateAlias()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation creates an alias for a collection so that search and query calls can address the collection by the alias in place of its name. | C++"
type: docx
token: Pz42dXmiqoCNScx0MPzcjmXLnib
sidebar_position: 13
keywords: 
  - openai vector db
  - natural language processing database
  - cheap vector database
  - Managed vector database
  - zilliz
  - zilliz cloud
  - cloud
  - CreateAlias()
  - cppv30
displayed_sidebar: cppSidebar

---

# CreateAlias()

This operation creates an alias for a collection so that search and query calls can address the collection by the alias in place of its name.

```cpp
Status CreateAlias(const CreateAliasRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = CreateAliasRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithAlias(alias);
```

**REQUEST METHODS:**

- `WithDatabaseName(const std::string& db_name)`

    Sets the name of the target database; the default database is used if this is left empty.

- `SetDatabaseName(const std::string& db_name)`

    Set target db name, use default database if it is empty.

- `WithCollectionName(const std::string& collection_name)`

    Sets the name of the collection to alias.

- `SetCollectionName(const std::string& collection_name)`

    Set the collection name.

- `WithAlias(const std::string& alias)`

    Sets the name of the alias to create.

- `SetAlias(const std::string& alias)`

    Set name of the alias.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the alias was created successfully.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

Call CreateAlias() on a connected MilvusClientV2 to create an alias that references an existing collection.

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::CreateAliasRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithAlias(alias);
status = client->CreateAlias(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
