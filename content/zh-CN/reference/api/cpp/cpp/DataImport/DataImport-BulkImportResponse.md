---
title: "BulkImportResponse | C++"
slug: /cpp/cpp/DataImport-BulkImportResponse
sidebar_label: "BulkImportResponse"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "由 Milvus 批量导入 REST Endpoint 返回的信封：包含服务器的 `code`/`message`，以及 Endpoint 特定的 `data` 载荷。`CreateImportJobs()`、`GetImportJobProgress()`、`ListImportJobs()`、`CommitImport()` 和 `AbortImport()` 均通过 Status 调用的 `response` 输出参数返回此相同的响应类型。 | C++"
type: origin
token: shared-DataImport-BulkImportResponse
displayed_sidebar: cppSidebar

---

# BulkImportResponse

由 Milvus 批量导入 REST Endpoint 返回的信封：包含服务器的 `code`/`message`，以及 Endpoint 特定的 `data` 载荷。`CreateImportJobs()`、`GetImportJobProgress()`、`ListImportJobs()`、`CommitImport()` 和 `AbortImport()` 均通过 [Status](./Client-Status) 调用的 `response` 输出参数返回此相同的响应类型。

```cpp
class BulkImportResponse
```

**方法：**

- `const nlohmann::json& RawJson() const`

    返回原始 JSON 正文。

- `int64_t Code() const`

    返回 REST 信封中的代码。

- `std::string Message() const`

    返回 REST 信封中的消息。

- `const nlohmann::json& Data() const`

    返回 REST 信封中的数据对象。

- `std::string JobId() const`

    适用时返回已创建的作业 ID；否则返回空字符串。

## 示例\{#example}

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
