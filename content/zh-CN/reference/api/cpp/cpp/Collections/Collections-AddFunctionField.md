---
title: "AddFunctionField() | C++"
slug: /cpp/cpp/Collections-AddFunctionField
sidebar_label: "AddFunctionField()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "向现有 Collection 添加由函数支持的 BM25 稀疏向量或 MinHash 二进制向量字段。 | C++"
type: docx
token: TcF2doHmuoNHsKxRRJbcsYevnph
sidebar_position: 35
keywords: 
  - Video search
  - AI Hallucination
  - AI Agent
  - semantic search
  - zilliz
  - zilliz cloud
  - cloud
  - AddFunctionField()
  - cppv30
displayed_sidebar: cppSidebar

---

# AddFunctionField()

向现有 Collection 添加函数生成的输出字段。

```cpp
Status AddFunctionField(const AddFunctionFieldRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = AddFunctionFieldRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithField(field_schema)
    .WithFunction(function)
    .WithIndex(index_desc);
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

- `WithField(FieldSchema&& field_schema)`

    设置字段 Schema。

- `SetField(FieldSchema&& field_schema)`

    设置函数输出字段的 Schema。BM25 需要 SPARSE_FLOAT_VECTOR，MinHash 需要 BINARY_VECTOR。

- `WithFunction(const FunctionPtr& function)`

    设置要添加的函数。

- `SetFunction(const FunctionPtr& function)`

    设置要添加的函数。AddFunctionField 当前支持 BM25 和 MinHash 函数。

- `WithIndex(IndexDesc&& index)`

    设置绑定到函数输出字段的索引。该索引为必选项，且必须指定显式索引类型，不支持 AUTOINDEX。

- `SetIndex(IndexDesc&& index)`

    设置绑定到函数输出字段的索引。该绑定索引为必填项，且必须使用显式索引类型。

**返回值：**

*[Status](./Client-Status)*

返回表示操作是否成功的状态。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

演示如何使用 C++ SDK 调用 AddFunctionField()。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::AddFunctionFieldRequest();
util::CheckStatus(client->AddFunctionField(request));
```
