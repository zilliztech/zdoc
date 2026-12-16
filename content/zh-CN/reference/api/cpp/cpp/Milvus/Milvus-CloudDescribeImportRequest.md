---
title: "CloudDescribeImportRequest | C++"
slug: /cpp/cpp/Milvus-CloudDescribeImportRequest
sidebar_label: "CloudDescribeImportRequest"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`CloudDescribeImportRequest` 是仅适用于 Zilliz Cloud 的请求对象，用于描述、提交或中止导入作业。它包含用于标识该操作的集群、项目、区域和作业标识符。 | C++"
type: origin
token: shared-Milvus-CloudDescribeImportRequest
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: cppSidebar

---

# CloudDescribeImportRequest

`CloudDescribeImportRequest` 是仅适用于 Zilliz Cloud 的请求对象，用于描述、提交或中止导入作业。它包含用于标识该操作的集群、项目、区域和作业标识符。

## 构造函数\{#constructor}

### `CloudDescribeImportRequest()`\{#clouddescribeimportrequest}

创建一个空请求。在序列化该请求之前，请使用 `Set*` 或 `With*` 方法设置标识符。

## 方法\{#methods}

| 方法 | 返回值 | 说明 |
| --- | --- | --- |
| `const std::string& ClusterId() const` | `const std::string&` | 返回集群 ID。 |
| `void SetClusterId(const std::string& cluster_id)` | `void` | 设置集群 ID。 |
| `CloudDescribeImportRequest& WithClusterId(const std::string& cluster_id)` | `CloudDescribeImportRequest&` | 设置集群 ID，并返回该请求以便链式调用。 |
| `const std::string& ProjectId() const` | `const std::string&` | 返回用于项目 Database 部署的项目 ID。 |
| `void SetProjectId(const std::string& project_id)` | `void` | 设置用于项目 Database 部署的项目 ID。 |
| `CloudDescribeImportRequest& WithProjectId(const std::string& project_id)` | `CloudDescribeImportRequest&` | 设置用于项目 Database 部署的项目 ID，并返回该请求以便链式调用。 |
| `const std::string& RegionId() const` | `const std::string&` | 返回用于项目 Database 部署的区域 ID。 |
| `void SetRegionId(const std::string& region_id)` | `void` | 设置用于项目 Database 部署的区域 ID。 |
| `CloudDescribeImportRequest& WithRegionId(const std::string& region_id)` | `CloudDescribeImportRequest&` | 设置用于项目 Database 部署的区域 ID，并返回该请求以便链式调用。 |
| `const std::string& JobId() const` | `const std::string&` | 返回导入作业 ID。 |
| `void SetJobId(const std::string& job_id)` | `void` | 设置导入作业 ID。 |
| `CloudDescribeImportRequest& WithJobId(const std::string& job_id)` | `CloudDescribeImportRequest&` | 设置导入作业 ID，并返回该请求以便链式调用。 |
| `nlohmann::json ToJson() const override` | `nlohmann::json` | 将该请求序列化为 REST 导入作业载荷。 |

## 示例\{#example}

```cpp
milvus::CloudDescribeImportRequest request;
request.WithClusterId("YOUR_CLUSTER_ID")
       .WithProjectId("YOUR_PROJECT_ID")
       .WithRegionId("YOUR_REGION_ID")
       .WithJobId("YOUR_IMPORT_JOB_ID");

auto payload = request.ToJson();
```

## 另请参见\{#see-also}

- [CreateImportJobs](./DataImport-CreateImportJobs)
- [CommitImport](./DataImport-CommitImport)
- [AbortImport](./DataImport-AbortImport)
- [ListImportJobs](./DataImport-ListImportJobs)
- [GetImportJobProgress](./DataImport-GetImportJobProgress)
