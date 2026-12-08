---
title: "CreateAlias() | C++"
slug: /cpp/cpp/Collections-CreateAlias
sidebar_label: "CreateAlias()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作为 Collection 创建别名，以便搜索和查询调用可以使用该别名而非 Collection 名称来访问该 Collection。 | C++"
type: docx
token: Pz42dXmiqoCNScx0MPzcjmXLnib
sidebar_position: 13
keywords: 
  - OpenAI 向量 Database
  - 自然语言处理 Database
  - 低成本向量 Database
  - 托管向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - CreateAlias()
  - cppv30
displayed_sidebar: cppSidebar

---

# CreateAlias()

此操作为 Collection 创建别名，以便搜索和查询调用可以使用该别名而非 Collection 名称来访问该 Collection。

```cpp
Status CreateAlias(const CreateAliasRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = CreateAliasRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithAlias(alias);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 的名称；如果该值为空，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称；如果该值为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置要为其创建别名的 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithAlias(const std::string& alias)`

    设置要创建的别名的名称。

- `SetAlias(const std::string& alias)`

    设置别名的名称。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示别名是否已成功创建。

**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

在已连接的 MilvusClientV2 上调用 CreateAlias()，创建一个引用现有 Collection 的别名。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::CreateAliasRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithAlias(alias);
status = client->CreateAlias(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
