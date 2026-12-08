---
title: "GetFlushAllState() | C++"
slug: /cpp/cpp/Management-GetFlushAllState
sidebar_label: "GetFlushAllState()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作检查 flush-all 操作是否已完成。如果您需要在发起初始 flush 请求后单独轮询其完成状态，请使用此操作。 | C++"
type: docx
token: TBtpd6bsLoelhbx2iXDccaVDnqe
sidebar_position: 11
keywords: 
  - 音频相似性搜索
  - Elastic 向量 Database
  - Pinecone 对比 Milvus
  - Chroma 对比 Milvus
  - zilliz
  - zilliz cloud
  - cloud
  - GetFlushAllState()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetFlushAllState()

此操作用于检查 flush-all 操作是否已完成。如果您需要在发起初始 flush 请求后单独轮询其完成状态，请使用此操作。

```cpp
Status GetFlushAllState(const GetFlushAllStateRequest& request, GetFlushAllStateResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::GetFlushAllStateRequest()
    .WithDatabaseName("default")
    .WithFlushAllTs(flush_all_ts);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置原始 flush-all 操作所使用的 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置对 Collection 执行 flush 的 Database 名称。

- `WithFlushAllTs(uint64_t flush_all_ts)`

    设置由 `FlushAll()` 返回的时间戳。

- `SetFlushAllTs(uint64_t flush_all_ts)`

    设置 FlushAll() 返回的 flush-all 时间戳。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，以指示操作是否成功。flush-all 操作是否已完成的信息包含在响应对象中。

- **response** (*GetFlushAllStateResponse*)

    - **Flushed** (*bool*)

        flush-all 操作是否已完成。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::GetFlushAllStateRequest()
    .WithDatabaseName("default")
    .WithFlushAllTs(flush_all_ts);
milvus::GetFlushAllStateResponse response;
status = client->GetFlushAllState(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
