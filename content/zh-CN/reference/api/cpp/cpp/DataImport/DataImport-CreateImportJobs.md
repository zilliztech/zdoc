---
title: "CreateImportJobs() | C++"
slug: /cpp/cpp/DataImport-CreateImportJobs
sidebar_label: "CreateImportJobs()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会创建一个批量导入作业，用于将存储在对象存储中的文件内的数据加载到 Milvus Collection 中。此操作通过 RESTful 导入 API 直接与 Milvus 服务器通信，并返回一个包含所分配作业 ID 的 JSON 对象。请使用 `GetImportJobProgress()` 监控进度。 | C++"
type: docx
token: FdxMdw01eoWnXKx4Q4rcUh0unFf
sidebar_position: 1
keywords: 
  - 混合向量搜索
  - 视频去重
  - 视频相似性搜索
  - 向量检索
  - zilliz
  - zilliz cloud
  - cloud
  - CreateImportJobs()
  - cppv30
displayed_sidebar: cppSidebar

---

# CreateImportJobs()

从源文件创建批量导入作业。在 C++ SDK 3.0.4 或更高版本中，建议使用类型化的 request/response 重载。传输行为由 [BulkImportConfig](./DataImport-BulkImportConfig) 控制。旧版 `nlohmann::json` 重载已弃用；请改用类型化的 request/response 重载。

```cpp
Status BulkImport::CreateImportJobs(
    const std::string& url,
    const BaseImportRequest<T>& request,
    BulkImportResponse& response,
    const BulkImportConfig& config = BulkImportConfig{})
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::MilvusImportRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithDatabaseName("default")
    .WithCollectionName("demo")
    .WithOptions(nlohmann::json{{"timeout", 300}})
    .WithFiles({{"backup/1.parquet", "backup/2.parquet"}});

milvus::BulkImportResponse response;
auto status = milvus::BulkImport::CreateImportJobs(
    "YOUR_CLUSTER_ENDPOINT", request, response);
```

**请求方法：**

- `WithApiKey(const std::string& api_key)`

    设置 REST API key。对于 Milvus，请使用 `username:password`。

- `SetApiKey(const std::string& api_key)`

    设置 REST API key。对于 Milvus，请使用 `username:password`。

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database。留空会选择默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database。留空会选择默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置目标 Collection。

- `SetCollectionName(const std::string& collection_name)`

    设置目标 Collection。

- `WithPartitionName(const std::string& partition_name)`

    设置导入到非 Partition 键 Collection 的目标 Partition。

- `SetPartitionName(const std::string& partition_name)`

    设置导入到非 Partition 键 Collection 的目标 Partition。

- `WithOptions(nlohmann::json&& options)`

    设置导入选项，例如超时行为。

- `SetOptions(nlohmann::json&& options)`

    设置导入选项，例如超时行为。

- `WithRLSPrincipal(const std::string& principal)`

    设置应用级行级安全主体。

- `SetRLSPrincipal(const std::string& principal)`

    设置应用级行级安全主体。

- `WithSkipRLS(bool skip_rls)`

    设置是否绕过行级安全的强制执行。

- `SetSkipRLS(bool skip_rls)`

    设置是否绕过行级安全的强制执行。

- `WithFiles(std::vector<std::vector<std::string>>&& files)`

    设置 Milvus 导入文件。每个内层向量表示一批源路径。

- `SetFiles(std::vector<std::vector<std::string>>&& files)`

    设置 Milvus 导入文件。每个内层向量表示一批源路径。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示 REST 调用是否成功。REST 封装和载荷由 [BulkImportResponse](./DataImport-BulkImportResponse) 承载。有关其成员，请参见 [BulkImportResponse](./DataImport-BulkImportResponse)。

**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。HTTP 传输失败和 REST 错误会产生非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()`、`response.Code()` 和 `response.Message()`。请参见 [Status](./Client-Status)。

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
auto request = milvus::MilvusImportRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithCollectionName("demo")
    .WithFiles({{"backup/1.parquet", "backup/2.parquet"}});
milvus::BulkImportResponse response;
status = milvus::BulkImport::CreateImportJobs(
    "YOUR_CLUSTER_ENDPOINT", request, response);
if (!status.IsOk() || response.Code() != 0) {
    std::cout << response.Message() << '\n';
} else {
    std::cout << response.JobId() << '\n';
}
```
