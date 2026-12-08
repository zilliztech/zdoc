---
title: "ListAliases() | C++"
slug: /cpp/cpp/Collections-ListAliases
sidebar_label: "ListAliases()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作返回与指定 Collection 关联的所有别名列表。 | C++"
type: docx
token: YE0GdEE34oJXt3xyGLZc8H5Inkc
sidebar_position: 28
keywords: 
  - 向量搜索
  - knn 算法
  - HNSW
  - 什么是非结构化数据
  - zilliz
  - zilliz cloud
  - cloud
  - ListAliases()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListAliases()

此操作返回与指定 Collection 关联的所有别名列表。

```cpp
Status ListAliases(const ListAliasesRequest& request, ListAliasesResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = ListAliasesRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。若未指定，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置 Collection 创建所在的 Database 名称。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。Collection 的别名包含在响应对象中。

- **response** (*ListAliasesResponse*)

    - **Aliases** (*const std::vector&lt;std::string&gt;&*)

        获取别名。

    - **CollectionName** (*const std::string&*)

        获取与别名关联的 Collection 名称。

    - **DatabaseName** (*const std::string&*)

        获取别名所在的 Database 名称。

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

milvus::ListAliasesResponse response;
status = client->ListAliases(
    milvus::ListAliasesRequest()
        .WithCollectionName("my_collection"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
for (const auto& alias : response.Aliases()) {
    std::cout << "Alias: " << alias << std::endl;
}
```
