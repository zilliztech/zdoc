---
title: "ListDatabases() | C++"
slug: /cpp/cpp/Database-ListDatabases
sidebar_label: "ListDatabases()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作可列出所有 Database。 | C++"
type: docx
token: Tjohd3KEjoTXkuxX2Kqcs13wnEh
sidebar_position: 6
keywords: 
  - HNSW
  - 什么是非结构化数据
  - 向量 Embedding
  - 向量存储
  - zilliz
  - zilliz cloud
  - cloud
  - ListDatabases()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListDatabases()

此操作可列出所有 Database。

```cpp
Status ListDatabases(const ListDatabasesRequest& request, ListDatabasesResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = ListDatabasesRequest();
```

**请求方法：**

此请求没有构建器方法。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，用于指示操作是否成功。Database 名称列表包含在 response 对象中。

- **response** (*ListDatabasesResponse*)

    - **DatabaseNames** (*const std::vector&lt;std::string&gt;&*)

        获取 Database 名称。

**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参阅 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::ListDatabasesResponse resp_list_dbs;
status = client->ListDatabases(milvus::ListDatabasesRequest(), resp_list_dbs);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

const std::string my_db_name = "my_temp_db_for_cpp_test";
std::cout << "Databases: ";
for (const auto& name : resp_list_dbs.DatabaseNames()) {
    std::cout << name << ",";
}
std::cout << std::endl;
```
