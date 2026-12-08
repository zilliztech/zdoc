---
title: "DescribeCollection() | C++"
slug: /cpp/cpp/Collections-DescribeCollection
sidebar_label: "DescribeCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作获取 Collection 的描述信息，包括其 Schema 和属性。 | C++"
type: docx
token: LwzwdSZkSoV2Nrxsv49cyb4SnZf
sidebar_position: 18
keywords: 
  - 向量维度
  - ANN 搜索
  - 什么是向量嵌入
  - 向量 Database 教程
  - zilliz
  - zilliz cloud
  - cloud
  - DescribeCollection()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeCollection()

此操作返回 Collection 的描述信息，包括其 Schema 和属性。

```cpp
Status DescribeCollection(const DescribeCollectionRequest& request, DescribeCollectionResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = DescribeCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。若未指定，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。若该名称为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，用于指示操作是否成功。成功时，响应中会包含完整的 Collection 描述信息，包括其 Schema 和属性。

- **response** (*DescribeCollectionResponse*)

    - **Desc** (*const CollectionDesc&*)

        获取 Collection 描述。以下成员属于 `CollectionDesc`。
        请参见 [CollectionDesc](./Collections-CollectionDesc)。

**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。如需了解失败详情，请检查 `status.IsOk()` 和 `status.Message()`。

## 示例\{#example}

在已连接的 MilvusClientV2 上调用 DescribeCollection()，将 Collection 的描述信息（包括其 Schema 和属性）获取到 DescribeCollectionResponse 中。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::DescribeCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
milvus::DescribeCollectionResponse response;
status = client->DescribeCollection(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

const milvus::CollectionDesc& desc = response.Desc();
std::cout << "collection: " << desc.CollectionName() << std::endl;
```
