---
title: "AddCollectionStructField() | C++"
slug: /cpp/cpp/Collections-AddCollectionStructField
sidebar_label: "AddCollectionStructField()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "向现有 Collection 添加结构体字段。 | C++"
type: docx
token: GWPxd80BYoQleSxNCPNcFvWsnzb
sidebar_position: 34
keywords: 
  - 自然语言搜索
  - 相似性搜索
  - 多模态 RAG
  - LLM 幻觉
  - zilliz
  - zilliz cloud
  - cloud
  - AddCollectionStructField()
  - cppv30
displayed_sidebar: cppSidebar

---

# AddCollectionStructField()

向现有 Collection 添加结构体字段。

```cpp
Status AddCollectionStructField(const AddCollectionStructFieldRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = AddCollectionStructFieldRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithStructField(struct_field_schema);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称，若为空则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称，若为空则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithStructField(StructFieldSchema&& field_schema)`

    设置结构体字段的 Schema。

- `SetStructField(StructFieldSchema&& field_schema)`

    设置结构体字段的 Schema。

**返回值：**

*[Status](./Client-Status)*

返回一个状态，用于指示操作是否成功。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

演示如何使用 C++ SDK 调用 AddCollectionStructField()。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::AddCollectionStructFieldRequest();
util::CheckStatus(client->AddCollectionStructField(request));
```
