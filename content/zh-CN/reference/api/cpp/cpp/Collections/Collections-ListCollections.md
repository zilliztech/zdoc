---
title: "ListCollections() | C++"
slug: /cpp/cpp/Collections-ListCollections
sidebar_label: "ListCollections()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作返回所有 Collection 的列表，并包含每个 Collection 的简要信息。 | C++"
type: docx
token: A5FAdLCowoBG4sxh5vEcRH0Nnkb
sidebar_position: 29
keywords: 
  - 向量 Database
  - IVF
  - knn
  - 图像搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - ListCollections()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListCollections()

此操作返回所有 Collection 的列表，并包含每个 Collection 的简要信息。

```cpp
Status ListCollections(const ListCollectionsRequest& request, ListCollectionsResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = ListCollectionsRequest()
    .WithDatabaseName(db_name)
    .WithOnlyShowLoaded(only_show_loaded);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果该名称为空，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置 Database 名称。如果 Database 名称为空，则将列出默认 Database 的 Collection。

- `WithOnlyShowLoaded(bool only_show_loaded)`

    设置该标志是仅显示已加载的 Collection，还是显示所有 Collection。默认值：`false`。

- `SetOnlyShowLoaded(bool only_show_loaded)`

    设置该标志是仅显示已加载的 Collection，还是显示所有 Collection。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，用于指示操作是否成功。Collection 列表及其简要信息包含在 response 对象中。

- **response** (*ListCollectionsResponse*)

    - **CollectionInfos** (*const std::vector&lt;CollectionInfo&gt;&*)

        获取 Collection 的简要信息。请参见下方的 `### CollectionInfo` 部分。

    - **CollectionNames** (*const std::vector&lt;std::string&gt;&*)

        获取 Collection 名称。

### CollectionInfo\{#collectioninfo}

此类用于保存列表结果中单个 Collection 的摘要信息。`ListCollectionsResponse::CollectionInfos()` 返回一个 `CollectionsInfo` 值，该值是 `std::vector<CollectionInfo>` 的类型别名。

```cpp
CollectionInfo();
CollectionInfo(std::string collection_name, int64_t collection_id, uint64_t create_time);

using CollectionsInfo = std::vector<CollectionInfo>;
```

**方法：**

- `const std::string& Name() const`

    Collection 的名称。

- `int64_t ID() const`

    由服务器分配的 Collection 内部 ID。

- `uint64_t CreatedTime() const`

    Collection 创建时的 UTC 时间戳（微秒）。

- `uint64_t MemoryPercentage() const`

    已弃用。始终返回 `0`。请改用 `GetLoadState()` 查看加载进度。

**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以了解失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::ListCollectionsResponse resp_list_coll;
status = client->ListCollections(
    milvus::ListCollectionsRequest()
        .WithDatabaseName(db_name), 
    resp_list_coll
);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "\nCollections:" << std::endl;
for (auto& name : resp_list_coll.CollectionNames()) {
    std::cout << "\t" << name << std::endl;
}
```
