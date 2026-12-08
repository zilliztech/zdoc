---
title: "CommitImport() | C++"
slug: /cpp/cpp/DataImport-CommitImport
sidebar_label: "CommitImport()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "提交使用 options.autocommit=false 创建的 2PC 导入任务，使暂存的导入数据可见。 | C++"
type: docx
token: DvRYdqk6qonziIxPQlJcqZN9nBd
sidebar_position: 5
keywords: 
  - RAG
  - NLP
  - Neural Network
  - Deep Learning
  - zilliz
  - zilliz cloud
  - cloud
  - CommitImport()
  - cppv30
displayed_sidebar: cppSidebar

---

# CommitImport()

提交使用 `auto_commit=false` 创建的两阶段提交导入任务。建议在 C++ SDK 3.0.4 或更高版本中使用类型化 request/response 重载。传输行为由 [BulkImportConfig](./DataImport-BulkImportConfig) 控制。旧版 `nlohmann::json` 重载已弃用；请改用类型化 request/response 重载。

```cpp
Status BulkImport::CommitImport(
    const std::string& url,
    const BaseDescribeImportRequest<T>& request,
    BulkImportResponse& response,
    const BulkImportConfig& config = BulkImportConfig{})
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::MilvusDescribeImportRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithDatabaseName("default")
    .WithJobId(job_id);


milvus::BulkImportResponse response;
auto status = milvus::BulkImport::CommitImport(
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

- `WithJobId(const std::string& job_id)`

    设置要描述并随后提交或中止的暂存导入任务。

- `SetJobId(const std::string& job_id)`

    设置要描述并随后提交或中止的暂存导入任务。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示 REST 调用是否成功。REST 信封和载荷由 [BulkImportResponse](./DataImport-BulkImportResponse) 承载。有关其成员，请参见 [BulkImportResponse](./DataImport-BulkImportResponse)。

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
auto request = milvus::MilvusDescribeImportRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithJobId("import-job-id");
milvus::BulkImportResponse response;
status = milvus::BulkImport::CommitImport(
    "YOUR_CLUSTER_ENDPOINT", request, response);
if (status.IsOk() && response.Code() == 0) {
    std::cout << "2PC operation accepted\n";
}
```
