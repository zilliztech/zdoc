---
title: "UseDatabase() | C++"
slug: /cpp/cpp/Client-UseDatabase
sidebar_label: "UseDatabase()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会将客户端的连接切换到同一 Milvus 服务器上的另一个 Database。 | C++"
type: docx
token: G70Odip3yoLDIwxaUGEc2e2Snoh
sidebar_position: 13
keywords: 
  - 神经网络
  - 深度学习
  - 知识库
  - 自然语言处理
  - Zilliz
  - Zilliz Cloud
  - 云
  - UseDatabase()
  - cppv30
displayed_sidebar: cppSidebar

---

# UseDatabase()

此操作会将客户端的连接切换到同一 Milvus 服务器上的另一个 Database。

```cpp
Status UseDatabase(const std::string& db_name)
```

## 请求语法\{#request-syntax}

```cpp
auto status = client->UseDatabase(db_name);
```

**请求方法：**

不适用；此操作直接接受 `db_name`，没有请求构建器方法。

**返回值：**

*[Status](./Client-Status)*

返回一个 Status，指示操作是否成功。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

在已连接的 MilvusClientV2 上调用 UseDatabase()，将连接切换到另一个 Database。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->UseDatabase("my_database");
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
