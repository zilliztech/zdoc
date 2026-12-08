---
title: "Disconnect() | C++"
slug: /cpp/cpp/Client-Disconnect
sidebar_label: "Disconnect()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会关闭客户端与服务器之间的连接。 | C++"
type: docx
token: Wom0dLES1ojjtKxa8OdckAK3n1C
sidebar_position: 6
keywords: 
  - Zilliz
  - Milvus 向量 Database
  - Milvus 数据库
  - Milvus 向量数据库
  - zilliz
  - Zilliz Cloud
  - 云
  - Disconnect()
  - cppv30
displayed_sidebar: cppSidebar

---

# Disconnect()

此操作会关闭客户端与服务器之间的连接。

```cpp
Status Disconnect()
```

## 请求语法\{#request-syntax}

```cpp
auto status = client->Disconnect();
```

**请求方法：**

不适用；此操作没有请求对象。

**返回值：**

*[Status](./Client-Status)*

请检查 `status.IsOk()` 以确认操作成功。

**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参阅 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

client->Disconnect();
```
