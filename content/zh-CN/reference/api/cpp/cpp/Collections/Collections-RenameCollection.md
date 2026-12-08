---
title: "RenameCollection() | C++"
slug: /cpp/cpp/Collections-RenameCollection
sidebar_label: "RenameCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会重命名 Collection。 | C++"
type: docx
token: WaD1dzpIzohLMKx39p7cGgEEnDh
sidebar_position: 31
keywords: 
  - 开源向量 Database
  - 向量索引
  - 开源向量 Database
  - 开源向量 db
  - zilliz
  - zilliz cloud
  - 云
  - RenameCollection()
  - cppv30
displayed_sidebar: cppSidebar

---

# RenameCollection()

此操作会重命名 Collection。

```cpp
Status RenameCollection(const RenameCollectionRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = RenameCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name1)
    .WithNewCollectionName(collection_name2)
    .WithTargetDatabaseName(db_name2);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 的名称。如果该值为空，则应用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果该值为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `WithNewCollectionName(const std::string& collection_name)`

    设置 Collection 的新名称。

- `SetNewCollectionName(const std::string& collection_name)`

    设置 Collection 的新名称。

- `WithTargetDatabaseName(const std::string& db_name)`

    设置目标 Database 的名称。重命名后的 Collection 将移动到该 Database。如果该值为空，则应用默认 Database。

- `SetTargetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。

**返回类型：**

*[Status](./Client-Status)*

检查 `status.IsOk()` 以确认成功。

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

status = client->RenameCollection(
    milvus::RenameCollectionRequest()
        .WithCollectionName("old_collection")
        .WithNewCollectionName("new_collection"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
