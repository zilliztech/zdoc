---
title: "DropCollectionField() | C++"
slug: /cpp/cpp/Collections-DropCollectionField
sidebar_label: "DropCollectionField()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "从现有 Collection 中删除字段。 | C++"
type: docx
token: Qgmsdk9v3oAOXlxlx0nc1svZn2b
sidebar_position: 36
keywords: 
  - Milvus 基准测试
  - 托管 Milvus
  - Serverless 向量 Database
  - Milvus 开源
  - Zilliz
  - Zilliz Cloud
  - 云
  - DropCollectionField()
  - cppv30
displayed_sidebar: cppSidebar

---

# DropCollectionField()

从现有 Collection 中删除字段。

```cpp
Status DropCollectionField(const DropCollectionFieldRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = DropCollectionFieldRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFieldName(field_name);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；如果为空，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；如果为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithFieldName(std::string field_name)`

    设置要删除的字段名称。

- `SetFieldName(std::string field_name)`

    设置要删除的字段名称。

- `WithFieldID(int64_t field_id)`

    设置要删除的字段 ID。

- `SetFieldID(int64_t field_id)`

    设置要删除的字段 ID。

**返回值：**

*[Status](./Client-Status)*

返回一个状态，用于指示操作是否成功。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

演示如何使用 C++ SDK 调用 DropCollectionField()。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::DropCollectionFieldRequest();
util::CheckStatus(client->DropCollectionField(request));
```
