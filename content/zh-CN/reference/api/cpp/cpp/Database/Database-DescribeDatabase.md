---
title: "DescribeDatabase() | C++"
slug: /cpp/cpp/Database-DescribeDatabase
sidebar_label: "DescribeDatabase()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作返回 Database 的描述信息，包括其属性。 | C++"
type: docx
token: ZNfkd4vqOoG9RexySyicxncBnzf
sidebar_position: 3
keywords: 
  - what is a vector database
  - vectordb
  - multimodal vector database retrieval
  - Retrieval Augmented Generation
  - zilliz
  - zilliz cloud
  - cloud
  - DescribeDatabase()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeDatabase()

此操作返回 Database 的描述信息，包括其属性。

```cpp
Status DescribeDatabase(const DescribeDatabaseRequest& request, DescribeDatabaseResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = DescribeDatabaseRequest()
    .WithDatabaseName(db_name);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。若未指定，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。若为空，则使用默认 Database。

**返回值：**

包含 *DescribeDatabaseResponse* 的 *[Status](./Client-Status)*

检查 `status.IsOk()` 以确认操作是否成功。

### DatabaseDesc\{#databasedesc}

此类表示 Milvus Database 的元数据，通过调用 `DescribeDatabaseResponse` 对象的 `Desc()` 方法返回。

```cpp
const DatabaseDesc& desc = response.Desc();
```

**方法：**

- `const std::string& Name() const`

    Database 名称。

- `int64_t ID() const`

    服务端分配的 Database ID。

- `const std::unordered_map<std::string, std::string>& Properties() const`

    Database 级别的属性，以键值对形式存储。

- `uint64_t CreatedTime() const`

    Database 创建时的 UTC 时间戳（微秒）。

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

milvus::DescribeDatabaseResponse resp_desc_db;
status = client->DescribeDatabase(
    milvus::DescribeDatabaseRequest()
        .WithDatabaseName(my_db_name), 
    resp_desc_db
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "database.replica.number = " << resp_desc_db.Desc().Properties().at("database.replica.number")
          << std::endl;
```
