---
title: "getFlushAllState() | Java"
slug: /java/java/Management-getFlushAllState
sidebar_label: "getFlushAllState()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会检查之前的 flush-all 操作是否已完成。当您异步调用 `flushAll` 并需要轮询完成状态时，请使用此操作。 | Java"
type: docx
token: U55Vd0IR9oz8m9xS76scr4KDnNh
sidebar_position: 24
keywords: 
  - knn 算法
  - HNSW
  - 什么是非结构化数据
  - 向量嵌入
  - zilliz
  - zilliz cloud
  - 云
  - getFlushAllState()
  - javaV230
displayed_sidebar: javaSidebar

---

# getFlushAllState()

此操作会检查之前的 flush-all 操作是否已完成。当您异步调用 `flushAll` 并需要轮询完成状态时，请使用此操作。

```java
public GetFlushAllStateResp getFlushAllState(GetFlushAllStateReq request)
```

## 请求语法\{#request-syntax}

```java
getFlushAllState(GetFlushAllStateReq.builder()
    .databaseName(String databaseName)
    .flushAllTs(Long flushAllTs)
    .build());
```

**构建器方法：**

- `databaseName(String databaseName)`

    调用 `flushAll` 时使用的 Database。

- `flushAllTs(Long flushAllTs)`

    由 `flushAll` 返回的 flush-all 时间戳。

**返回类型：**

*GetFlushAllStateResp*

**返回：**

一个 **GetFlushAllStateResp** 对象，用于指示 flush-all 操作是否已完成。

- `getFlushed()` （*Boolean*）

    flush-all 操作是否已完成。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当验证失败或服务器针对此操作返回错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.request.FlushAllReq;
import io.milvus.v2.service.utility.request.GetFlushAllStateReq;
import io.milvus.v2.service.utility.response.FlushAllResp;
import io.milvus.v2.service.utility.response.GetFlushAllStateResp;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

FlushAllResp flush = client.flushAll(FlushAllReq.builder()
        .databaseName("default")
        .build());
GetFlushAllStateResp state = client.getFlushAllState(GetFlushAllStateReq.builder()
        .databaseName("default")
        .flushAllTs(flush.getFlushAllTs())
        .build());
System.out.println(state.getFlushed());
```

## 相关操作\{#related-operations}

- [flushAll()](./Management-flushAll)

- [flush()](./Management-flush)
