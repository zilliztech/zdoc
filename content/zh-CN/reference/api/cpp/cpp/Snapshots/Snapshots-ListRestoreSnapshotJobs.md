---
title: "ListRestoreSnapshotJobs() | C++"
slug: /cpp/cpp/Snapshots-ListRestoreSnapshotJobs
sidebar_label: "ListRestoreSnapshotJobs()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会列出恢复快照作业。您可以使用它查看恢复历史记录和正在进行的恢复操作。 | C++"
type: docx
token: ObE8dlNmooAuRQxQnyEci9RInxH
sidebar_position: 5
keywords: 
  - Zilliz Cloud
  - 什么是 Milvus
  - Milvus Database
  - Milvus Lite
  - Zilliz
  - Zilliz Cloud
  - 云
  - ListRestoreSnapshotJobs()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListRestoreSnapshotJobs()

此操作会列出恢复快照作业。您可以使用它查看恢复历史记录和正在进行的恢复操作。

```cpp
Status ListRestoreSnapshotJobs(const ListRestoreSnapshotJobsRequest& request, ListRestoreSnapshotJobsResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::ListRestoreSnapshotJobsRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book_restored");
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置 Database 名称。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `SetCollectionName(const std::string& collection_name)`

    设置目标 Collection 名称。

**返回类型：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，用于指示操作是否成功。恢复作业列表包含在响应对象中。

- **response** (*ListRestoreSnapshotJobsResponse*)

    - **Jobs** (*const std::vector&lt;RestoreSnapshotJobInfo&gt;&*)

        获取恢复作业。
        请参见 [RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo)。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::ListRestoreSnapshotJobsRequest()
    .WithDatabaseName("default")
    .WithCollectionName("book_restored");
milvus::ListRestoreSnapshotJobsResponse response;
status = client->ListRestoreSnapshotJobs(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
