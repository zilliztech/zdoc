---
title: "useDatabase() | Java"
slug: /java/java/Database-useDatabase
sidebar_label: "useDatabase()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会更改正在使用的 Database。 | Java"
type: docx
token: I0cddYcHmorxaYxChficr214nAf
sidebar_position: 7
keywords: 
  - 相似度搜索
  - 多模态 RAG
  - LLM 幻觉
  - 混合搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - useDatabase()
  - javaV230
displayed_sidebar: javaSidebar

---

# useDatabase()

此操作会更改正在使用的 Database。

```java
public void useDatabase(String dbName)
```

## 请求语法\{#request-syntax}

```java
useDatabase(String dbName)
```

**参数：**

- **dbName** （*String*）

    目标 Database 的名称。

**返回类型：**

*void*

**返回：**

此操作不返回任何值。

**异常：**

- **InterruptedException**

    在与 Milvus 断开连接期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.database.request.CreateDatabaseReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a database
client.createDatabase(CreateDatabaseReq.builder().databaseName("my_database").build());

// 3. Switch the client to another database
client.useDatabase("my_database");
```
