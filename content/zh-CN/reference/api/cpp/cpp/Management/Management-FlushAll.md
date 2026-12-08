---
title: "FlushAll() | C++"
slug: /cpp/cpp/Management-FlushAll
sidebar_label: "FlushAll()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会刷新 Database 中所有 Collection 的插入缓冲区。请在需要持久化写入的备份或验证工作流之前使用。 | C++"
type: docx
token: UbjxdApcFonLD4xmm9fcJI2knKd
sidebar_position: 8
keywords: 
  - Milvus Database
  - Milvus Lite
  - Milvus 基准测试
  - 托管 Milvus
  - Zilliz
  - Zilliz Cloud
  - 云
  - FlushAll()
  - cppv30
displayed_sidebar: cppSidebar

---

# FlushAll()

此操作会刷新 Database 中所有 Collection 的插入缓冲区。请在需要持久化写入的备份或验证工作流之前使用。

```cpp
Status FlushAll(const FlushAllRequest& request, FlushAllResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::FlushAllRequest()
    .WithDatabaseName("default")
    .WithWaitFlushedMs(60000);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置要刷新其 Collection 的 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置要刷新其 Collection 的 Database 名称。

- `WithWaitFlushedMs(int64_t wait_flushed_ms)`

    设置等待所有刷新操作完成的时间。零表示无限期等待。

- `SetWaitFlushedMs(int64_t ms)`

    设置等待全部刷新操作完成的毫秒数。默认值为 0，表示无限期等待。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。flush-all 时间戳包含在响应对象中。

- **response** (*FlushAllResponse*)

    - **FlushAllTs** (*uint64_t*)

        获取 flush-all 时间戳。

**错误处理：**

- **[Status](./Client-Status)**

    失败情况通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::FlushAllRequest()
    .WithDatabaseName("default")
    .WithWaitFlushedMs(60000);
milvus::FlushAllResponse response;
status = client->FlushAll(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
