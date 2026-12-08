---
title: "ListImportJobs() | C++"
slug: /cpp/cpp/DataImport-ListImportJobs
sidebar_label: "ListImportJobs()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation retrieves a list of all bulk import jobs associated with a specific collection. It is useful for auditing past and in-progress import operations. | C++"
type: docx
token: Ls7kdwtuJoZfVUx1N3vc5tkznuh
sidebar_position: 3
keywords: 
  - open source vector database
  - Vector index
  - vector database open source
  - open source vector db
  - zilliz
  - zilliz cloud
  - cloud
  - ListImportJobs()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListImportJobs()

Lists bulk import jobs for a collection. The typed request/response overload is recommended in C++ SDK 3.0.4 or later. Transport behavior is controlled by [BulkImportConfig](./DataImport-BulkImportConfig). The legacy `nlohmann::json` overload is deprecated; use the typed request/response overload instead.

```cpp
Status BulkImport::ListImportJobs(
    const std::string& url,
    const BaseListImportJobsRequest<T>& request,
    BulkImportResponse& response,
    const BulkImportConfig& config = BulkImportConfig{})
```

## Request Syntax\{#request-syntax}

```cpp
auto request = milvus::MilvusListImportJobsRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithDatabaseName("default")
    .WithCollectionName("demo");

milvus::BulkImportResponse response;
auto status = milvus::BulkImport::ListImportJobs(
    "YOUR_CLUSTER_ENDPOINT", request, response);
```

**REQUEST METHODS:**

- `WithApiKey(const std::string& api_key)`

    Sets the REST API key. For Milvus, use `username:password`.

- `SetApiKey(const std::string& api_key)`

    Sets the REST API key. For Milvus, use `username:password`.

- `WithDatabaseName(const std::string& db_name)`

    Sets the target database. Empty selects the default database.

- `SetDatabaseName(const std::string& db_name)`

    Sets the target database. Empty selects the default database.

- `WithCollectionName(const std::string& collection_name)`

    Sets the collection whose import jobs are listed.

- `SetCollectionName(const std::string& collection_name)`

    Sets the collection whose import jobs are listed.

**RETURNS:**

*[Status](./Client-Status)*

Returns a [Status](./Client-Status) indicating whether the REST call succeeded. The REST envelope and payload are carried in a [BulkImportResponse](./DataImport-BulkImportResponse). See [BulkImportResponse](./DataImport-BulkImportResponse) for its members.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). HTTP transport failures and REST errors produce a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()`, `response.Code()`, and `response.Message()`. See [Status](./Client-Status).

## Example\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include "milvus/BulkImport.h"
#include <iostream>

auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
auto request = milvus::MilvusListImportJobsRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithCollectionName("demo");
milvus::BulkImportResponse response;
status = milvus::BulkImport::ListImportJobs(
    "YOUR_CLUSTER_ENDPOINT", request, response);
if (status.IsOk() && response.Code() == 0) {
    std::cout << response.Data().dump() << '\n';
}
```
