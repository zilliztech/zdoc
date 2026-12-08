---
title: "CreateIndex() | C++"
slug: /cpp/cpp/Management-CreateIndex
sidebar_label: "CreateIndex()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会在 Collection 的向量字段或标量字段上创建一个或多个索引。您可以在一次调用中指定多个索引，在同步模式下，调用会等待索引完全构建完成。 | C++"
type: docx
token: F2mid3PxKova16x44f8cyyIFnoe
sidebar_position: 3
keywords: 
  - nn 搜索
  - LLM 评估
  - 稀疏与稠密
  - 稠密向量
  - Zilliz
  - Zilliz Cloud
  - 云
  - CreateIndex()
  - cppv30
displayed_sidebar: cppSidebar

---

# CreateIndex()

此操作会在 Collection 的向量字段或标量字段上创建一个或多个索引。您可以在一次调用中指定多个索引，在同步模式下，调用会等待索引完全构建完成。

首选的索引输入为 [IndexParam](./Management-IndexParam)。

```cpp
Status CreateIndex(const CreateIndexRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = CreateIndexRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithIndexParams(index_params)
    .AddIndexParam(index_param)
    .WithSync(sync)
    .WithTimeoutMs(timeout_ms);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 的名称。如果名称为空，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果名称为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置要为其字段建立索引的 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithIndexParams(std::vector<IndexParam>&& index_params)`

    设置要创建的索引。这是首选的创建输入。

- `SetIndexParams(std::vector<IndexParam>&& index_params)`

    设置要创建的索引。这是首选的创建输入。

- `AddIndexParam(IndexParam&& index_param)`

    添加一个要创建的索引。这是首选的创建输入。

- `WithIndexes(std::vector<IndexDesc>&& indexes)`

    **已弃用。** 设置旧版索引描述符。请改用 `WithIndexParams()`。

- `SetIndexes(std::vector<IndexDesc>&& indexes)`

    **已弃用。** 设置旧版索引描述符。请改用 `SetIndexParams()`。

- `AddIndex(IndexDesc&& index)`

    **已弃用。** 添加一个旧版索引描述符。请改用 `AddIndexParam()`。

- `WithSync(bool sync)`

    设置客户端是否等待索引完全构建完成。默认为 true；如果为 false，则无论索引构建进度如何，调用都会立即返回。

- `SetSync(bool sync)`

    设置同步模式。默认值为 true。true：等待索引准备就绪。false：无论索引是否准备就绪，都会立即返回。

- `WithTimeoutMs(int64_t timeout_ms)`

    设置等待索引构建的超时时间（以毫秒为单位）。默认为 60000 ms，仅在同步模式下生效。值为零时，会轮询 DescribeIndex()，直到索引完全构建完成；值为正数时，一旦经过该时间段，CreateIndex() 会返回超时状态。

- `SetTimeoutMs(int64_t timeout_ms)`

    设置超时时间（以毫秒为单位）。该值默认为 60000 ms。仅在 Sync() 为 true 时生效。如果 TimeoutMs 为零，则 CreateIndex() 会调用 DescribeIndex() 进入 loading 状态，直到索引完全构建完成。如果 TimeoutMs 大于零，则 CreateIndex() 会在经过一定时间段后跳出循环，并返回表示进程超时的状态。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示索引是否创建成功。

**错误处理：**

- **[Status](./Client-Status)**

    失败情况通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

在已连接的 MilvusClientV2 上调用 CreateIndex()，为向量字段构建 HNSW 索引，并等待其准备就绪。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::IndexParam index("vector", "vector_idx", milvus::IndexType::HNSW, milvus::MetricType::L2);
index.AddExtraParam("M", "16");

status = client->CreateIndex(milvus::CreateIndexRequest()
                                 .WithCollectionName(collection_name)
                                 .WithSync(true)
                                 .AddIndexParam(std::move(index)));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
