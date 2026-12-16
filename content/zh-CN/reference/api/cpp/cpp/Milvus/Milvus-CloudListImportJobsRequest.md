---
title: "CloudListImportJobsRequest | C++"
slug: /cpp/cpp/Milvus-CloudListImportJobsRequest
sidebar_label: "CloudListImportJobsRequest"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "仅适用于 Zilliz Cloud。`CloudListImportJobsRequest` 是用于在 Zilliz Cloud 实例上列出导入任务的请求对象。它继承自 `BaseListImportJobsRequest<CloudListImportJobsRequest>`，并包含构建请求所需的集群、项目、区域和分页设置。 | C++"
type: origin
token: shared-Milvus-CloudListImportJobsRequest
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: cppSidebar

---

# CloudListImportJobsRequest

仅适用于 Zilliz Cloud。`CloudListImportJobsRequest` 是用于在 Zilliz Cloud 实例上列出导入任务的请求对象。它继承自 `BaseListImportJobsRequest<CloudListImportJobsRequest>`，并包含构建请求所需的集群、项目、区域和分页设置。

## 构造函数\{#constructor}

```cpp
CloudListImportJobsRequest() = default;
```

创建一个请求，其中集群、项目和区域标识符为空，分页设置均为零值。

## 方法\{#methods}

| 方法 | 返回类型 | 说明 |
|---|---|---|
| `ClusterId()` | `const std::string&` | 返回集群 ID。 |
| `SetClusterId(const std::string& cluster_id)` | `void` | 设置集群 ID。 |
| `WithClusterId(const std::string& cluster_id)` | `CloudListImportJobsRequest&` | 设置集群 ID，并返回该请求以支持方法链式调用。 |
| `ProjectId()` | `const std::string&` | 返回用于项目 Database 部署的项目 ID。 |
| `SetProjectId(const std::string& project_id)` | `void` | 设置用于项目 Database 部署的项目 ID。 |
| `WithProjectId(const std::string& project_id)` | `CloudListImportJobsRequest&` | 设置用于项目 Database 部署的项目 ID，并返回该请求以支持方法链式调用。 |
| `RegionId()` | `const std::string&` | 返回用于项目 Database 部署的区域 ID。 |
| `SetRegionId(const std::string& region_id)` | `void` | 设置用于项目 Database 部署的区域 ID。 |
| `WithRegionId(const std::string& region_id)` | `CloudListImportJobsRequest&` | 设置用于项目 Database 部署的区域 ID，并返回该请求以支持方法链式调用。 |
| `PageSize()` | `int64_t` | 返回分页大小。 |
| `SetPageSize(int64_t page_size)` | `void` | 设置分页大小。 |
| `WithPageSize(int64_t page_size)` | `CloudListImportJobsRequest&` | 设置分页大小，并返回该请求以支持方法链式调用。 |
| `CurrentPage()` | `int64_t` | 返回当前页码。 |
| `SetCurrentPage(int64_t current_page)` | `void` | 设置当前页码。 |
| `WithCurrentPage(int64_t current_page)` | `CloudListImportJobsRequest&` | 设置当前页码，并返回该请求以支持方法链式调用。 |
| `ToJson()` | `nlohmann::json` | 将请求序列化为 REST 导入任务载荷。 |

## 示例\{#example}

```cpp
#include "milvus/request/import/CloudListImportJobsRequest.h"

milvus::CloudListImportJobsRequest request;
request.WithClusterId("YOUR_CLUSTER_ID")
       .WithProjectId("YOUR_PROJECT_ID")
       .WithRegionId("YOUR_REGION_ID")
       .WithPageSize(20)
       .WithCurrentPage(1);

nlohmann::json payload = request.ToJson();
```
