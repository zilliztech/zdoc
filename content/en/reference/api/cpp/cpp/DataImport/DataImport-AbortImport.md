---
title: "AbortImport() | C++"
slug: /cpp/cpp/DataImport-AbortImport
sidebar_label: "AbortImport()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "Abort a 2PC import job created with options.autocommit=false, discarding its staged imported data. | C++"
type: docx
token: GUnjd6RiHooH3CxHbjOc81vInBf
sidebar_position: 4
keywords: 
  - knn
  - Image Search
  - LLMs
  - Machine Learning
  - zilliz
  - zilliz cloud
  - cloud
  - AbortImport()
  - cppv30
displayed_sidebar: cppSidebar

---

# AbortImport()

Discards a two-phase-commit import job created with `auto_commit=false`. The typed request/response overload is recommended in C++ SDK 3.0.4 or later. Transport behavior is controlled by [BulkImportConfig](./DataImport-BulkImportConfig). The legacy `nlohmann::json` overload is deprecated; use the typed request/response overload instead.

```cpp
Status BulkImport::AbortImport(
    const std::string& url,
    const BaseDescribeImportRequest<T>& request,
    BulkImportResponse& response,
    const BulkImportConfig& config = BulkImportConfig{})
```

## Request Syntax\{#request-syntax}

```cpp
auto request = milvus::MilvusDescribeImportRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithDatabaseName("default")
    .WithJobId(job_id);


milvus::BulkImportResponse response;
auto status = milvus::BulkImport::AbortImport(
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

- `WithJobId(const std::string& job_id)`

    Sets the staged import job to describe and then commit or abort.

- `SetJobId(const std::string& job_id)`

    Sets the staged import job to describe and then commit or abort.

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
auto request = milvus::MilvusDescribeImportRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithJobId("import-job-id");
milvus::BulkImportResponse response;
status = milvus::BulkImport::AbortImport(
    "YOUR_CLUSTER_ENDPOINT", request, response);
if (status.IsOk() && response.Code() == 0) {
    std::cout << "2PC operation accepted\n";
}
```
