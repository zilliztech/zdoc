---
title: "MilvusClientV2Session | C++"
slug: /cpp/cpp/Client-MilvusClientV2Session
sidebar_label: "MilvusClientV2Session"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "MilvusClientV2 的集群级视图，仅公开 DQL 接口，并绑定到特定的按需集群。 | C++"
type: origin
token: shared-Client-MilvusClientV2Session
displayed_sidebar: cppSidebar

---

import Admonition from '@theme/Admonition';

# MilvusClientV2Session

MilvusClientV2 的集群级视图，仅公开 DQL 接口，并绑定到特定的按需集群。

<Admonition type="info" icon="📘" title="Notes">

此类型仅适用于 Zilliz Cloud。

</Admonition>

```cpp
using MilvusClientV2SessionPtr = std::shared_ptr<MilvusClientV2Session>;
```

**METHODS:**

- `ClusterID()`

    获取目标集群标识符。

- `Search(const SearchRequest& request, SearchResponse& response)`

    在目标集群上执行向量相似度搜索。

- `SearchIterator(const SearchIteratorRequest& request, SearchIteratorPtr& iterator)`

    创建一个搜索迭代器，用于从目标集群分批获取结果。

- `HybridSearch(const HybridSearchRequest& request, HybridSearchResponse& response)`

    在目标集群上执行混合（多向量、重排序）搜索。

- `Query(const QueryRequest& request, QueryResponse& response)`

    使用表达式过滤条件查询目标集群上的 Entity。

- `Get(const GetRequest& request, GetResponse& response)`

    按主键查询目标集群上的 Entity。

- `QueryIterator(const QueryIteratorRequest& request, QueryIteratorPtr& iterator)`

    创建一个查询迭代器，用于从目标集群分批获取查询结果。

- `Close()`

    关闭此会话视图，但不断开父客户端连接。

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
