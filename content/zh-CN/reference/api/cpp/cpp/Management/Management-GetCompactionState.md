---
title: "GetCompactionState() | C++"
slug: /cpp/cpp/Management-GetCompactionState
sidebar_label: "GetCompactionState()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作获取 Compaction 任务的状态。 | C++"
type: docx
token: G7OGdOxABoDWKMxUZDncelbanEd
sidebar_position: 10
keywords: 
  - 视频相似度搜索
  - 向量检索
  - 音频相似度搜索
  - 弹性向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - GetCompactionState()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetCompactionState()

此操作获取 Compaction 任务的状态。

```cpp
Status GetCompactionState(const GetCompactionStateRequest& request, GetCompactionStateResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = GetCompactionStateRequest()
    .WithCompactionID(id);
```

**请求方法：**

- `WithCompactionID(int64_t id)`

    设置由 `Compact()` 返回的 Compaction 任务 ID。

- `SetCompactionID(int64_t id)`

    设置由 `Compact()` 返回的 Compaction 任务 ID。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。响应对象中会携带 Compaction 状态。

- **response** (*GetCompactionStateResponse*)

    - **State** (*const CompactionState&*)

        获取 Compaction 的状态。以下成员属于 `CompactionState`。

        - **CompletedPlan** (*int64_t*)

            已完成计划的数量。

        - **ExecutingPlan** (*int64_t*)

            正在执行计划的 ID。

        - **FailedPlan** (*int64_t*)

            失败计划的数量。

        - **State** (*CompactionStateCode*)

            Compaction 状态码。
            请参见 [CompactionStateCode](./Management-CompactionStateCode)。

        - **TimeoutPlan** (*int64_t*)

            超时计划的数量。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

int64_t compaction_id = 12345;  // obtained from Compact()

milvus::GetCompactionStateResponse response;
status = client->GetCompactionState(
    milvus::GetCompactionStateRequest()
        .WithCompactionID(compaction_id),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "State: " << static_cast<int>(response.State().State()) << std::endl;
```
