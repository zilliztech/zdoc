---
title: "GetImportJobProgress() | C++"
slug: /cpp/cpp/DataImport-GetImportJobProgress
sidebar_label: "GetImportJobProgress()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation retrieves the current progress and status of a bulk import job by its job ID. Poll this method after calling `CreateImportJobs()` to determine when the import is complete. | C++"
type: docx
token: NmxkduivloqgeXxVxOpcHydEnne
sidebar_position: 2
keywords: 
  - what is vector db
  - what are vector databases
  - vector databases comparison
  - Faiss
  - zilliz
  - zilliz cloud
  - cloud
  - GetImportJobProgress()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetImportJobProgress()

Gets the progress and state of a bulk import job. The typed request/response overload is recommended in C++ SDK 3.0.4 or later. Transport behavior is controlled by [BulkImportConfig](./DataImport-BulkImportConfig). The legacy `nlohmann::json` overload is deprecated; use the typed request/response overload instead.

```cpp
Status BulkImport::GetImportJobProgress(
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
auto status = milvus::BulkImport::GetImportJobProgress(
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

    Sets the import job to describe.

- `SetJobId(const std::string& job_id)`

    Sets the import job to describe.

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
status = milvus::BulkImport::GetImportJobProgress(
    "YOUR_CLUSTER_ENDPOINT", request, response);
if (status.IsOk() && response.Code() == 0) {
    std::cout << response.Data().dump() << '\n';
}
```
