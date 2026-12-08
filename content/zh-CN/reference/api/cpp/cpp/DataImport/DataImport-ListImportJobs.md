---
title: "ListImportJobs() | C++"
slug: /cpp/cpp/DataImport-ListImportJobs
sidebar_label: "ListImportJobs()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会检索与特定 Collection 关联的所有批量导入任务的列表。它适用于审计过去和进行中的导入操作。 | C++"
type: docx
token: Ls7kdwtuJoZfVUx1N3vc5tkznuh
sidebar_position: 3
keywords: 
  - 开源向量 Database
  - 向量索引
  - 开源向量 Database
  - 开源向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - ListImportJobs()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListImportJobs()

列出某个 Collection 的批量导入任务。建议在 C++ SDK 3.0.4 或更高版本中使用类型化的 request/response 重载。传输行为由 [BulkImportConfig](./DataImport-BulkImportConfig) 控制。旧版 `nlohmann::json` 重载已弃用；请改用类型化的 request/response 重载。

```cpp
Status BulkImport::ListImportJobs(
    const std::string& url,
    const BaseListImportJobsRequest<T>& request,
    BulkImportResponse& response,
    const BulkImportConfig& config = BulkImportConfig{})
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::MilvusListImportJobsRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithDatabaseName("default")
    .WithCollectionName("demo");

milvus::BulkImportResponse response;
auto status = milvus::BulkImport::ListImportJobs(
    "YOUR_CLUSTER_ENDPOINT", request, response);
```

**请求方法：**

- `WithApiKey(const std::string& api_key)`

    设置 REST API key。对于 Milvus，请使用 `username:password`。

- `SetApiKey(const std::string& api_key)`

    设置 REST API key。对于 Milvus，请使用 `username:password`。

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database。留空则选择默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database。留空则选择默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置要列出其导入任务的 Collection。

- `SetCollectionName(const std::string& collection_name)`

    设置要列出其导入任务的 Collection。

**返回值：**

*[Status](./Client-Status)*

返回 [Status](./Client-Status)，用于指示 REST 调用是否成功。REST 信封和载荷承载于 [BulkImportResponse](./DataImport-BulkImportResponse) 中。有关其成员，请参见 [BulkImportResponse](./DataImport-BulkImportResponse)。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。HTTP 传输失败和 REST 错误会产生非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()`、`response.Code()` 和 `response.Message()`。请参见 [Status](./Client-Status)。

## 示例\{#example}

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
