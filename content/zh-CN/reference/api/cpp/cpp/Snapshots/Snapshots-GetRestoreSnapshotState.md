---
title: "GetRestoreSnapshotState() | C++"
slug: /cpp/cpp/Snapshots-GetRestoreSnapshotState
sidebar_label: "GetRestoreSnapshotState()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会获取恢复快照作业的状态。可使用该操作轮询恢复进度和失败原因。 | C++"
type: docx
token: Utu5dQE8Eo1zD0xdoJccCAx0nnf
sidebar_position: 4
keywords: 
  - 视频搜索
  - AI 幻觉
  - AI Agent
  - 语义搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - GetRestoreSnapshotState()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetRestoreSnapshotState()

此操作会获取恢复快照作业的状态。可使用该操作轮询恢复进度和失败原因。

```cpp
Status GetRestoreSnapshotState(const GetRestoreSnapshotStateRequest& request, GetRestoreSnapshotStateResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::GetRestoreSnapshotStateRequest()
    .WithJobID(job_id);
```

**请求方法：**

- `WithJobID(int64_t job_id)`

    设置要轮询的恢复快照作业的 ID。

- `SetJobID(int64_t job_id)`

    设置恢复作业的标识符。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。恢复作业信息包含在响应对象中。

- **response** (*GetRestoreSnapshotStateResponse*)

    - **JobInfo** (*const RestoreSnapshotJobInfo&*)

        获取恢复作业的信息。
        参见 [RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo)。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::GetRestoreSnapshotStateRequest()
    .WithJobID(job_id);
milvus::GetRestoreSnapshotStateResponse response;
status = client->GetRestoreSnapshotState(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
