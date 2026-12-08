---
title: "GetRefreshExternalCollectionProgress() | C++"
slug: /cpp/cpp/Management-GetRefreshExternalCollectionProgress
sidebar_label: "GetRefreshExternalCollectionProgress()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作用于获取刷新外部 Collection 任务的进度。可使用此操作轮询任务完成情况，并检查失败原因。 | C++"
type: docx
token: X9AodAxugobD0Yxt7S9c27z9nNg
sidebar_position: 23
keywords: 
  - Zilliz Cloud
  - 什么是 Milvus
  - Milvus Database
  - Milvus Lite
  - Zilliz
  - Zilliz Cloud
  - 云
  - GetRefreshExternalCollectionProgress()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetRefreshExternalCollectionProgress()

此操作用于获取刷新外部 Collection 任务的进度。可使用此操作轮询任务完成情况，并检查失败原因。

```cpp
Status GetRefreshExternalCollectionProgress(const GetRefreshExternalCollectionProgressRequest& request, GetRefreshExternalCollectionProgressResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::GetRefreshExternalCollectionProgressRequest()
    .WithJobID(job_id);
```

**请求方法：**

- `WithJobID(int64_t job_id)`

    设置由 `RefreshExternalCollection()` 返回的刷新任务 ID。

- `SetJobID(int64_t job_id)`

    设置刷新任务标识符。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，用于指示操作是否成功。刷新任务信息包含在响应对象中。

- **response** (*GetRefreshExternalCollectionProgressResponse*)

    - **JobInfo** (*const RefreshExternalCollectionJobInfo&*)

        获取刷新任务信息。以下成员属于 `RefreshExternalCollectionJobInfo`。
        请参见 [RefreshExternalCollectionJobInfo](./Management-RefreshExternalCollectionJobInfo)。
**ERROR HANDLING:**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以了解失败详情。

## 示例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::GetRefreshExternalCollectionProgressRequest()
    .WithJobID(job_id);
milvus::GetRefreshExternalCollectionProgressResponse response;
status = client->GetRefreshExternalCollectionProgress(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
