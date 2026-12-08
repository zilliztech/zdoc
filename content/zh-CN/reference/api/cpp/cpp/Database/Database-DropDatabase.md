---
title: "DropDatabase() | C++"
slug: /cpp/cpp/Database-DropDatabase
sidebar_label: "DropDatabase()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作删除所连接 Milvus 服务器上的 Database。 | C++"
type: docx
token: GkzpdbQMGovXFIx0n8pc6aDinfc
sidebar_position: 4
keywords: 
  - multimodal RAG
  - llm hallucinations
  - hybrid search
  - lexical search
  - zilliz
  - zilliz cloud
  - cloud
  - DropDatabase()
  - cppv30
displayed_sidebar: cppSidebar

---

# DropDatabase()

此操作删除所连接 Milvus 服务器上的 Database。

```cpp
Status DropDatabase(const DropDatabaseRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = DropDatabaseRequest()
    .WithDatabaseName(db_name);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置要删除的 Database 的名称。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；如果为空，则使用默认 Database。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，用于指示 Database 是否删除成功。

**异常处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详细信息。

## 示例\{#example}

在已连接的 MilvusClientV2 上调用 DropDatabase()，按名称删除 Database。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::DropDatabaseRequest()
    .WithDatabaseName(db_name);
status = client->DropDatabase(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
