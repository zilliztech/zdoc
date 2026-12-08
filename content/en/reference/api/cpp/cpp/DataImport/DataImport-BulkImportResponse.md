---
title: "BulkImportResponse | C++"
slug: /cpp/cpp/DataImport-BulkImportResponse
sidebar_label: "BulkImportResponse"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "The envelope returned by the Milvus bulk-import REST endpoints: the server `code`/`message` plus the endpoint-specific `data` payload. `CreateImportJobs()`, `GetImportJobProgress()`, `ListImportJobs()`, `CommitImport()`, and `AbortImport()` all return this same response type through the `response` out-parameter of a Status call. | C++"
type: origin
token: shared-DataImport-BulkImportResponse
displayed_sidebar: cppSidebar

---

# BulkImportResponse

The envelope returned by the Milvus bulk-import REST endpoints: the server `code`/`message` plus the endpoint-specific `data` payload. `CreateImportJobs()`, `GetImportJobProgress()`, `ListImportJobs()`, `CommitImport()`, and `AbortImport()` all return this same response type through the `response` out-parameter of a [Status](./Client-Status) call.

```cpp
class BulkImportResponse
```

**METHODS:**

- `const nlohmann::json& RawJson() const`

    Returns the raw JSON body.

- `int64_t Code() const`

    Returns the REST envelope code.

- `std::string Message() const`

    Returns the REST envelope message.

- `const nlohmann::json& Data() const`

    Returns the REST envelope data object.

- `std::string JobId() const`

    Returns the created job ID when applicable; otherwise returns an empty string.

## Example\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include "milvus/BulkImport.h"
#include <iostream>

auto request = milvus::MilvusImportRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithCollectionName("demo")
    .WithFiles({{"backup/1.parquet", "backup/2.parquet"}});
milvus::BulkImportResponse response;
auto status = milvus::BulkImport::CreateImportJobs(
    "YOUR_CLUSTER_ENDPOINT", request, response);
if (status.IsOk() && response.Code() == 0) {
    std::cout << "job created: " << response.JobId() << std::endl;
}
```
