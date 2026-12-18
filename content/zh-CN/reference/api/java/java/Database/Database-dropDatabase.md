---
title: "dropDatabase() | Java"
slug: /java/java/Database-dropDatabase
sidebar_label: "dropDatabase()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会删除具有指定名称的 Database。 | Java"
type: docx
token: N4TUdZOmso4MVfxTYFbcVQ3Kn1c
sidebar_position: 4
keywords: 
  - 上下文窗口
  - 自然语言搜索
  - 相似度搜索
  - 多模态 RAG
  - Zilliz
  - Zilliz Cloud
  - 云
  - dropDatabase()
  - javaV230
displayed_sidebar: javaSidebar

---

# dropDatabase()

此操作会删除一个具有名称的 Database。

```java
public void dropDatabase(DropDatabaseReq request)
```

## 请求语法\{#request-syntax}

```java
dropDatabase(DropDatabaseReq.builder()
    .databaseName(String databaseName)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    要删除的 Database 的名称。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.database.request.CreateDatabaseReq;
import io.milvus.v2.service.database.request.DropDatabaseReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a database
String databaseName = "my_database";
client.createDatabase(CreateDatabaseReq.builder().databaseName(databaseName).build());

// 3. Drop the database
DropDatabaseReq dropDatabaseReq = DropDatabaseReq.builder()
        .databaseName(databaseName)
        .build();
client.dropDatabase(dropDatabaseReq);
```
