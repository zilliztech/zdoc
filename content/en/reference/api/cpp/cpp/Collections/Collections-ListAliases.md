---
title: "ListAliases() | C++"
slug: /cpp/cpp/Collections-ListAliases
sidebar_label: "ListAliases()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation returns a list of all aliases associated with a collection. | C++"
type: docx
token: YE0GdEE34oJXt3xyGLZc8H5Inkc
sidebar_position: 28
keywords: 
  - Vector search
  - knn algorithm
  - HNSW
  - What is unstructured data
  - zilliz
  - zilliz cloud
  - cloud
  - ListAliases()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListAliases()

This operation returns a list of all aliases associated with a collection.

```cpp
Status ListAliases(const ListAliasesRequest& request, ListAliasesResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = ListAliasesRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
```

**REQUEST METHODS:**

- `WithDatabaseName(const std::string& db_name)`

    Sets the target database name. The default database applies if it is empty.

- `SetDatabaseName(const std::string& db_name)`

    Set database name in which the collection is created.

- `WithCollectionName(const std::string& collection_name)`

    Sets the name of the collection.

- `SetCollectionName(const std::string& collection_name)`

    Set name of the collection.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The aliases of the collection are carried in the response object.

- **response** (*ListAliasesResponse*)

    - **Aliases** (*const std::vector&lt;std::string&gt;&*)

        Get aliases.

    - **CollectionName** (*const std::string&*)

        Get the collection name with which the aliases are associated.

    - **DatabaseName** (*const std::string&*)

        Get the database name where the aliases exist.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details. See [Status](./Client-Status).

## Example\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::ListAliasesResponse response;
status = client->ListAliases(
    milvus::ListAliasesRequest()
        .WithCollectionName("my_collection"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
for (const auto& alias : response.Aliases()) {
    std::cout << "Alias: " << alias << std::endl;
}
```
