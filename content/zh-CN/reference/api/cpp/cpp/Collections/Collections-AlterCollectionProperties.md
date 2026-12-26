---
title: "AlterCollectionProperties() | C++"
slug: /cpp/cpp/Collections-AlterCollectionProperties
sidebar_label: "AlterCollectionProperties()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会更改现有 Collection 的属性。 | C++"
type: docx
token: P8QFdIyQiojuy1xDQwecMgwRnHg
sidebar_position: 7
keywords: 
  - 音频相似性搜索
  - 弹性向量 Database
  - Pinecone 与 Milvus
  - Chroma 与 Milvus
  - Zilliz
  - Zilliz Cloud
  - 云
  - AlterCollectionProperties()
  - C++ v3.0
displayed_sidebar: cppSidebar

---

# AlterCollectionProperties()

此操作会更改现有 Collection 的属性。

```cpp
Status AlterCollectionProperties(const AlterCollectionPropertiesRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = AlterCollectionPropertiesRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithProperties(properties)
    .AddProperty(key, property);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 的名称。如果留空，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；如果为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置要更改的 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithProperties(std::unordered_map<std::string, std::string>&& properties)`

    以 key/value 对形式设置要应用于 Collection 的属性。该请求通过右值引用取得此映射的所有权，因此请使用 std::move 传递它。

- `SetProperties(std::unordered_map<std::string, std::string>&& properties)`

    设置此 Collection 要更改的属性。

- `AddProperty(const std::string& key, const std::string& property)`

    向要应用于 Collection 的属性添加单个 key/value 对。

**返回类型：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示 Collection 属性是否已成功更改。

**异常：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

在已连接的 MilvusClientV2 上调用 AlterCollectionProperties()，以更改 Collection 的属性。

<NextChannel action="exclude">

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::AlterCollectionPropertiesRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .AddProperty("mmap.enabled", "true");
status = client->AlterCollectionProperties(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</NextChannel>

<NextChannel action="include">

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::AlterCollectionPropertiesRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .AddProperty("mmap.enabled", "true");
status = client->AlterCollectionProperties(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

// Scale a loaded collection to two replicas across rg1 and rg2
// without releasing and reloading it. The keys are also available
// as the constants milvus::COLLECTION_REPLICA_NUMBER and
// milvus::COLLECTION_RESOURCE_GROUPS.
auto scale_request = milvus::AlterCollectionPropertiesRequest()
    .WithCollectionName(collection_name)
    .AddProperty("collection.replica.number", "2")
    .AddProperty("collection.resource_groups", "rg1,rg2");
status = client->AlterCollectionProperties(scale_request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</NextChannel>
