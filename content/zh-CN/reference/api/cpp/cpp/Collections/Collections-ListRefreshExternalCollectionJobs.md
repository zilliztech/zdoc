---
title: "ListRefreshExternalCollectionJobs() | C++"
slug: /cpp/cpp/Collections-ListRefreshExternalCollectionJobs
sidebar_label: "ListRefreshExternalCollectionJobs()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出外部 Collection 的刷新作业。您可以使用此操作检查历史或正在进行的外部 Collection 刷新活动。 | C++"
type: docx
token: M9b1dFp2ioszBwxqFKUcs6gYn2e
sidebar_position: 40
keywords: 
  - Milvus Database
  - Milvus 向量 Database
  - Zilliz Cloud
  - 什么是 Milvus
  - Zilliz
  - Zilliz Cloud
  - 云
  - ListRefreshExternalCollectionJobs()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListRefreshExternalCollectionJobs()

此操作会列出外部 Collection 的刷新作业。您可以使用此操作检查历史或正在进行的外部 Collection 刷新活动。

```cpp
Status ListRefreshExternalCollectionJobs(const ListRefreshExternalCollectionJobsRequest& request, ListRefreshExternalCollectionJobsResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::ListRefreshExternalCollectionJobsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果为空，则应用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；如果为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置要列出其刷新作业的 Collection 名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。刷新作业列表包含在响应对象中。

- **response** (*ListRefreshExternalCollectionJobsResponse*)

    - **Jobs** (*const std::vector&lt;RefreshExternalCollectionJobInfo&gt;&*)

        获取刷新作业。每个条目都是一个 `RefreshExternalCollectionJobInfo`，其成员记录在该条目自己的页面上。
        请参见 [RefreshExternalCollectionJobInfo](./Collections-RefreshExternalCollectionJobInfo)。
**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::ListRefreshExternalCollectionJobsRequest();
milvus::ListRefreshExternalCollectionJobsResponse response;
status = client->ListRefreshExternalCollectionJobs(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
