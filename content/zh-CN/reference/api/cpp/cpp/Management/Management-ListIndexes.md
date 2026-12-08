---
title: "ListIndexes() | C++"
slug: /cpp/cpp/Management-ListIndexes
sidebar_label: "ListIndexes()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会获取 Collection 的索引名称。 | C++"
type: docx
token: QO98dfF7qoLAWYxwsy2cfalvntc
sidebar_position: 15
keywords: 
  - Faiss 向量 Database
  - Chroma 向量 Database
  - NLP 搜索
  - LLM 幻觉
  - zilliz
  - zilliz cloud
  - 云
  - ListIndexes()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListIndexes()

此操作会获取 Collection 的索引名称。

```cpp
Status ListIndexes(const ListIndexesRequest& request, ListIndexesResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = ListIndexesRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFieldName(field_name);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果该值为空，则应用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果此值为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `WithFieldName(const std::string& field_name)`

    设置字段名称。如果该值为空，则返回所有字段的索引。

- `SetFieldName(const std::string& field_name)`

    设置字段名称。如果该值为空，则返回所有字段的索引。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。索引名称包含在 response 对象中。

- **response** (*ListIndexesResponse*)

    - **IndexNames** (*const std::vector&lt;std::string&gt;&*)

        获取索引名称。

    - **Descs** (*const std::vector&lt;IndexDesc&gt;&*)

        获取索引说明。
        请参见 [IndexDesc](./Management-IndexDesc)。

**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::ListIndexesResponse response;
status = client->ListIndexes(
    milvus::ListIndexesRequest()
        .WithCollectionName("my_collection"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
for (const auto& index_name : response.IndexNames()) {
    std::cout << "Index: " << index_name << std::endl;
}
```
