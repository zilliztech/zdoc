---
title: "HasCollection() | C++"
slug: /cpp/cpp/Collections-HasCollection
sidebar_label: "HasCollection()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作用于检查指定的 Collection 是否存在。 | C++"
type: docx
token: ZLfgdRLpXolwPYx2ZOrcDmxGnnw
sidebar_position: 27
keywords: 
  - LLMs
  - Machine Learning
  - RAG
  - NLP
  - zilliz
  - zilliz cloud
  - cloud
  - HasCollection()
  - cppv30
displayed_sidebar: cppSidebar

---

# HasCollection()

此操作用于检查指定的 Collection 是否存在。

```cpp
Status HasCollection(const HasCollectionRequest& request, HasCollectionResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = HasCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 的名称。若未指定，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 的名称。如果该名称为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置目标 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，用于指示操作是否成功。Collection 是否存在的信息包含在响应对象中。

- **response** (*HasCollectionResponse*)

    - **Has** (*bool*)

        获取 Collection 是否存在。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::HasCollectionResponse response;
status = client->HasCollection(
    milvus::HasCollectionRequest()
        .WithCollectionName("my_collection"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "Collection exists: " << response.Has() << std::endl;
```
