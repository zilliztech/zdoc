---
title: "GetServerVersion() | C++"
slug: /cpp/cpp/Client-GetServerVersion
sidebar_label: "GetServerVersion()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作返回 Zilliz Cloud 服务器版本。 | C++"
type: docx
token: VgZtdAUzyoJplBxYfdMc1OGonng
sidebar_position: 8
keywords: 
  - 视频搜索
  - AI 幻觉
  - AI Agent
  - 语义搜索
  - zilliz
  - zilliz cloud
  - cloud
  - GetServerVersion()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetServerVersion()

此操作返回 Milvus 服务器版本。

```cpp
Status GetServerVersion(std::string& version)
```

**参数：**

- **version** (*std::string&*)

    用于存储返回的服务器版本号的变量。

## 请求语法\{#request-syntax}

```cpp
auto status = client->GetServerVersion(version);
```

**请求方法：**

不适用；此操作会将版本写入 `std::string` 输出参数，并且没有请求对象。

**返回值：**

*[Status](./Client-Status)*

请检查 `status.IsOk()` 以确认操作是否成功。

**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

std::string version;
status = client->GetServerVersion(version);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "The milvus server version is: " << version << std::endl;
```
