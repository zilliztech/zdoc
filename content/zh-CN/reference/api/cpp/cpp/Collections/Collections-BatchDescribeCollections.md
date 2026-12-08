---
title: "BatchDescribeCollections() | C++"
slug: /cpp/cpp/Collections-BatchDescribeCollections
sidebar_label: "BatchDescribeCollections()"
beta: false
added_since: v2.6.3
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作可在一次调用中获取多个 Collection 的完整描述。 | C++"
type: docx
token: IpztddRkJo1o6JxKNWHcPjO8n8f
sidebar_position: 8
keywords: 
  - 向量嵌入
  - 向量存储
  - 开源向量 Database
  - 向量索引
  - zilliz
  - zilliz cloud
  - cloud
  - BatchDescribeCollections()
  - cppv30
displayed_sidebar: cppSidebar

---

# BatchDescribeCollections()

此操作可在一次调用中获取多个 Collection 的完整描述。

```cpp
Status BatchDescribeCollections(const BatchDescribeCollectionsRequest& request, BatchDescribeCollectionsResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = BatchDescribeCollectionsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionNames(collection_names)
    .AddCollectionName(collection_name)
    .WithCollectionIDs(collection_ids)
    .AddCollectionID(collection_id);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置包含要描述的 Collection 的 Database 名称。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。

- `WithCollectionNames(std::vector<std::string>&& collection_names)`

    设置要描述的 Collection 名称。

- `SetCollectionNames(std::vector<std::string>&& collection_names)`

    设置 Collection 名称。

- `AddCollectionName(const std::string& collection_name)`

    添加要描述的一个 Collection 名称。

- `WithCollectionIDs(std::vector<int64_t>&& collection_ids)`

    设置要描述的 Collection ID。

- `SetCollectionIDs(std::vector<int64_t>&& collection_ids)`

    设置 Collection ID。

- `AddCollectionID(int64_t collection_id)`

    添加要描述的一个 Collection ID。

**返回：**

*[Status](./Client-Status)*

返回指示操作是否成功的状态。响应包含所请求 Collection 的完整描述。

- **response** (*BatchDescribeCollectionsResponse*)

    - **Descs** (*const std::vector&lt;CollectionDesc&gt;&*)

        获取 Collection 描述。每个条目都是一个 `CollectionDesc`，其成员记录在各自页面上。
        请参见 [CollectionDesc](./Collections-CollectionDesc)。

**异常处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

在已连接的 MilvusClientV2 上调用 BatchDescribeCollections()，以在单个请求中按名称获取多个 Collection 的完整描述。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::BatchDescribeCollectionsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionNames(std::move(collection_names))
    .AddCollectionName(collection_name);
milvus::BatchDescribeCollectionsResponse response;
status = client->BatchDescribeCollections(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto descs = response.Descs();
std::cout << "Described " << descs.size() << " collections" << std::endl;
```
