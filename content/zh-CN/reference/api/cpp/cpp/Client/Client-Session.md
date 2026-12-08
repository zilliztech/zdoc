---
title: "Session() | C++"
slug: /cpp/cpp/Client-Session
sidebar_label: "Session()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "创建一个仅公开 DQL 接口的集群级会话。 | C++"
type: docx
token: VTkhdUYKvoYBPRx7EDiczhJhnhe
sidebar_position: 15
keywords: 
  - RAG LLM 架构
  - 私有 LLM
  - 最近邻搜索
  - LLM 评估
  - Zilliz
  - Zilliz Cloud
  - 云
  - Session()
  - cppv30
displayed_sidebar: cppSidebar

---

import Admonition from '@theme/Admonition';

# Session()

此操作会创建一个仅公开 DQL 接口的集群级会话，该会话绑定到特定的按需集群。

<Admonition type="info" icon="📘" title="Notes">

此操作仅适用于 Zilliz Cloud。

</Admonition>

```cpp
Status Session(const std::string& cluster_id, MilvusClientV2SessionPtr& session)
```

**参数：**

- **cluster_id**（*const std::string&*）

    **[必需]**

    目标集群的标识符。

- **session**（*MilvusClientV2SessionPtr&*）

    设置一个用于保存所返回的集群级客户端视图的变量。请参见 [MilvusClientV2Session](./Client-MilvusClientV2Session)。

## 请求语法\{#request-syntax}

```cpp
milvus::MilvusClientV2SessionPtr session;
auto status = client->Session("cluster-a", session);
```

**返回：**

*[Status](./Client-Status)*

检查 `status.IsOk()` 以确认成功。成功时，`session` 输出参数会保存一个客户端的集群级视图，该视图仅公开 DQL 接口，并且通过该视图执行的所有操作都会自动路由到目标集群。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    return;
}

milvus::MilvusClientV2SessionPtr session;
status = client->Session("cluster-a", session);
if (!status.IsOk()) {
    return;
}

milvus::SearchRequest request;
request.WithCollectionName("demo").WithLimit(3);
request.AddFloatVector(std::vector<float>{0.1f, 0.2f, 0.3f, 0.4f});
milvus::SearchResponse response;
session->Search(request, response);
```
