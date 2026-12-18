---
title: "createDatabase() | Java"
slug: /java/java/Database-createDatabase
sidebar_label: "createDatabase()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会创建一个具有指定名称的 Database。 | Java"
type: docx
token: LirKdHD5lomrfSxXrZzcOAWpnMf
sidebar_position: 2
keywords: 
  - 信息检索
  - 降维
  - hnsw 算法
  - 向量相似性搜索
  - zilliz
  - zilliz cloud
  - 云
  - createDatabase()
  - javaV230
displayed_sidebar: javaSidebar

---

# createDatabase()

此操作会创建一个具有名称的 Database。

```java
public void createDatabase(CreateDatabaseReq request)
```

## 请求语法\{#request-syntax}

```java
createDatabase(CreateDatabaseReq.builder()
    .databaseName(String databaseName)
    .properties(Map<String, String> properties)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    要创建的 Database 的名称。

- `properties(Map<String, String> properties)`

Database 的属性，例如副本数、资源组。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.param.Constant;
import io.milvus.v2.service.database.request.CreateDatabaseReq;
import java.util.HashMap;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a database
String databaseName = "my_database";
Map<String, String> properties = new HashMap<>();
properties.put(Constant.DATABASE_REPLICA_NUMBER, "2");
CreateDatabaseReq createDatabaseReq = CreateDatabaseReq.builder()
        .databaseName(databaseName)
        .properties(properties)
        .build();
client.createDatabase(createDatabaseReq);
```
