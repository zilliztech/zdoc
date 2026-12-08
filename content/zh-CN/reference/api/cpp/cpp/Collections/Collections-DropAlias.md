---
title: "DropAlias() | C++"
slug: /cpp/cpp/Collections-DropAlias
sidebar_label: "DropAlias()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会删除别名，使该名称不再解析到对应的 Collection，而底层 Collection 不受影响。 | C++"
type: docx
token: JUcUd5B8QoDmc5xEx0LcmVZHnyN
sidebar_position: 19
keywords: 
  - Pinecone 与 Milvus
  - Chroma 与 Milvus
  - Annoy 向量搜索
  - Milvus
  - Zilliz
  - Zilliz Cloud
  - 云
  - DropAlias()
  - cppv30
displayed_sidebar: cppSidebar

---

# DropAlias()

此操作会删除别名，使该名称不再解析到对应的 Collection，而底层 Collection 不受影响。

```cpp
Status DropAlias(const DropAliasRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = DropAliasRequest()
    .WithDatabaseName(db_name)
    .WithAlias(alias);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 的名称；如果为空，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置创建 Collection 所在的 Database 名称。

- `WithAlias(const std::string& alias)`

    设置要删除的别名的名称。

- `SetAlias(const std::string& alias)`

    设置别名的名称。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示别名是否已成功删除。

**错误处理：**

- **[Status](./Client-Status)**

    失败情况通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以了解失败详情。

## 示例\{#example}

在已连接的 MilvusClientV2 上调用 DropAlias()，从 Collection 中删除别名。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::DropAliasRequest()
    .WithDatabaseName(db_name)
    .WithAlias(alias);
status = client->DropAlias(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
