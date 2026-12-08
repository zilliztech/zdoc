---
title: "SetRpcDeadlineMs() | C++"
slug: /cpp/cpp/Client-SetRpcDeadlineMs
sidebar_label: "SetRpcDeadlineMs()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会修改每次 RPC 调用的超时时间（毫秒）。 | C++"
type: docx
token: Ff8gdJFLKoKfACxQXBxcK6mmnNf
sidebar_position: 12
keywords: 
  - AI 智能体
  - 语义搜索
  - 异常检测
  - 句子转换器
  - zilliz
  - zilliz cloud
  - cloud
  - SetRpcDeadlineMs()
  - cppv30
displayed_sidebar: cppSidebar

---

# SetRpcDeadlineMs()

此操作用于修改每次 RPC 调用的超时时间（毫秒）。

```cpp
Status SetRpcDeadlineMs(uint64_t timeout_ms)
```

**参数：**

- **timeout_ms** (*uint64_t*)

    设置超时时长（毫秒）。

## 请求语法\{#request-syntax}

```cpp
auto status = client->SetRpcDeadlineMs(timeout_ms);
```

**请求方法：**

不适用；此操作直接接受 `timeout_ms`，没有请求构建器方法。

**返回值：**

*[Status](./Client-Status)*

检查 `status.IsOk()` 以确认操作成功。

**错误处理：**

- **[Status](./Client-Status)**

    失败情况通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

// set timeout value for each rpc call
client->SetRpcDeadlineMs(1000);
```
