---
title: "ListPersistentSegments() | C++"
slug: /cpp/cpp/Management-ListPersistentSegments
sidebar_label: "ListPersistentSegments()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作用于从数据节点获取已持久化 Segment 的信息。 | C++"
type: docx
token: XhwtdeOEmoyc9YxuVpqck1ejnNe
sidebar_position: 16
keywords: 
  - 多模态 RAG
  - LLM 幻觉
  - 混合搜索
  - 词法搜索
  - zilliz
  - Zilliz Cloud
  - 云端
  - ListPersistentSegments()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListPersistentSegments()

此操作用于从数据节点获取已持久化 Segment 的信息。

```cpp
Status ListPersistentSegments(const ListPersistentSegmentsRequest& request, ListPersistentSegmentsResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = ListPersistentSegmentsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(name);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果为空，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置在其中创建 Collection 的 Database 名称。

- `WithCollectionName(const std::string& name)`

    设置 Collection 的名称。

- `SetCollectionNames(const std::string& name)`

    设置 Collection 名称。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。已持久化的 Segment 信息包含在响应对象中。

- **response** (*ListPersistentSegmentsResponse*)

    - **Result** (*const std::vector&lt;SegmentInfo&gt;&*)

        获取 Segment 的信息。每个条目都是一个 `SegmentInfo`，包含以下成员。

        - **CollectionID** (*int64_t*)

            Segment 所属的 Collection ID。

        - **CollectionName** (*const std::string&*)

            Segment 所属的 Collection 名称。

        - **IsSorted** (*bool*)

            Segment 是否已排序。

        - **Level** (*SegmentLevel*)

            Segment 的级别。
            参见 SegmentLevel。

        - **PartitionID** (*int64_t*)

            Segment 所属的 Partition ID。

        - **RowCount** (*int64_t*)

            Segment 的行数。

        - **SegmentID** (*int64_t*)

            Segment 的 ID。

        - **State** (*SegmentState*)

            Segment 的当前状态。
            参见 SegmentState。

        - **StorageVersion** (*int64_t*)

            Segment 的存储版本。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详细信息。请参阅 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::ListPersistentSegmentsResponse response;
status = client->ListPersistentSegments(
    milvus::ListPersistentSegmentsRequest()
        .WithCollectionName("my_collection"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "Segment count: " << response.Result().size() << std::endl;
```
