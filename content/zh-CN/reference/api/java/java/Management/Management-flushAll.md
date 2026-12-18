---
title: "flushAll() | Java"
slug: /java/java/Management-flushAll
sidebar_label: "flushAll()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会刷新 Database 中所有 Collection 的插入缓冲区。请在备份、验证或要求持久化所有近期写入的工作流之前使用此操作。 | Java"
type: docx
token: KQqgduahOo13yOxiRMgcfXQxnxd
sidebar_position: 22
keywords: 
  - 近似最近邻搜索
  - DiskANN
  - 稀疏向量
  - 向量维度
  - Zilliz
  - Zilliz Cloud
  - 云
  - flushAll()
  - javaV230
displayed_sidebar: javaSidebar

---

# flushAll()

此操作会刷新 Database 中所有 Collection 的插入缓冲区。请在备份、验证或要求持久化所有近期写入的工作流之前使用此操作。

```java
public FlushAllResp flushAll(FlushAllReq request)
```

## 请求语法\{#request-syntax}

```java
flushAll(FlushAllReq.builder()
    .databaseName(String databaseName)
    .waitFlushedTimeoutMs(Long waitFlushedTimeoutMs)
    .build());
```

**构建器方法：**

- `databaseName(String databaseName)`

    其 Collection 需要刷新的 Database。省略此参数将使用当前 Database 上下文。

- `waitFlushedTimeoutMs(Long waitFlushedTimeoutMs)`

    等待 flush-all 操作完成的时长。大于 0 的值会启用同步等待。

**返回类型：**

*FlushAllResp*

**返回：**

一个包含 flush-all 时间戳的 **FlushAllResp** 对象。

- `getFlushAllTs()` （*Long*）

    flush-all 操作的时间戳。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当验证失败或服务器针对此操作返回错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.request.FlushAllReq;
import io.milvus.v2.service.utility.response.FlushAllResp;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

FlushAllResp resp = client.flushAll(FlushAllReq.builder()
        .databaseName("default")
        .waitFlushedTimeoutMs(60000L)
        .build());
System.out.println(resp.getFlushAllTs());
```

## 相关操作\{#related-operations}

- [getFlushAllState()](./Management-getFlushAllState)

- [flush()](./Management-flush)
