---
title: "ListDatabases() | C++"
slug: /cpp/cpp/Database-ListDatabases
sidebar_label: "ListDatabases()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation lists all databases. | C++"
type: docx
token: Tjohd3KEjoTXkuxX2Kqcs13wnEh
sidebar_position: 6
keywords: 
  - HNSW
  - What is unstructured data
  - Vector embeddings
  - Vector store
  - zilliz
  - zilliz cloud
  - cloud
  - ListDatabases()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListDatabases()

This operation lists all databases.

```cpp
Status ListDatabases(const ListDatabasesRequest& request, ListDatabasesResponse& response)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = ListDatabasesRequest();
```

**REQUEST METHODS:**

This request has no builder methods.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the operation succeeded. The list of database names is carried in the response object.

- **response** (*ListDatabasesResponse*)

    - **DatabaseNames** (*const std::vector&lt;std::string&gt;&*)

        Get database names.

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

milvus::ListDatabasesResponse resp_list_dbs;
status = client->ListDatabases(milvus::ListDatabasesRequest(), resp_list_dbs);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

const std::string my_db_name = "my_temp_db_for_cpp_test";
std::cout << "Databases: ";
for (const auto& name : resp_list_dbs.DatabaseNames()) {
    std::cout << name << ",";
}
std::cout << std::endl;
```
