---
title: "RefreshExternalCollection() | C++"
slug: /cpp/cpp/Collections-RefreshExternalCollection
sidebar_label: "RefreshExternalCollection()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会为外部 Collection 启动刷新作业。请在外部数据发生变化且 Collection 元数据需要刷新后使用此操作。 | C++"
type: docx
token: BRFNded7LoGTfJxgz9kcq20Vnmg
sidebar_position: 41
keywords: 
  - 向量搜索
  - kNN 算法
  - HNSW
  - 什么是非结构化数据
  - Zilliz
  - Zilliz Cloud
  - 云
  - RefreshExternalCollection()
  - cppv30
displayed_sidebar: cppSidebar

---

# RefreshExternalCollection()

此操作会为外部 Collection 启动刷新作业。请在外部数据发生变化且 Collection 元数据需要刷新后使用此操作。

```cpp
Status RefreshExternalCollection(const RefreshExternalCollectionRequest& request, RefreshExternalCollectionResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::RefreshExternalCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithExternalSource("s3")
    .WithExternalSpec({{"bucket", "milvus-data"}, {"path", "collections/book"}});
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果为空，则应用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；如果为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置要刷新的外部 Collection 名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithExternalSource(const std::string& external_source)`

    设置外部源 URI。

    请同时提供 `external_source` 和 `external_spec`，或同时省略两者；如果两者都省略，刷新操作将复用已持久化的源和规范。

- `SetExternalSource(const std::string& external_source)`

    设置外部数据源，例如 S3 路径。

- `WithExternalSpec(const nlohmann::json& external_spec)`

    以 JSON 设置外部源规范，例如 `format`。可能的 `format` 值包括 `parquet`、`vortex`、`lance-table`、`iceberg-table` 和 `milvus-table`。对于 `milvus-table`，请将 `external_source` 设置为 Milvus 快照元数据 JSON 路径，例如 `s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`。

- `SetExternalSpec(const nlohmann::json& external_spec)`

    设置外部文件规范。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。响应对象中包含刷新作业 ID。

- **response** (*RefreshExternalCollectionResponse*)

    - **JobID** (*int64_t*)

        获取刷新作业标识符。

**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::RefreshExternalCollectionRequest()
    .WithExternalSource("s3")
    .WithExternalSpec({{"bucket", "milvus-data"}, {"path", "collections/book"}});
milvus::RefreshExternalCollectionResponse response;
status = client->RefreshExternalCollection(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
