---
title: "describeDatabase() | Java"
slug: /java/java/Database-describeDatabase
sidebar_label: "describeDatabase()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会检索特定 Database 的详细信息。 | Java"
type: docx
token: VZ64davS5osZHKxxbPac3Ixtnlc
sidebar_position: 3
keywords: 
  - 稀疏向量
  - 向量维度
  - ANN 搜索
  - 什么是向量嵌入
  - Zilliz
  - Zilliz Cloud
  - 云
  - describeDatabase()
  - javaV230
displayed_sidebar: javaSidebar

---

# describeDatabase()

此操作会获取特定 Database 的详细信息。

```java
public DescribeDatabaseResp describeDatabase(DescribeDatabaseReq request)
```

## 请求语法\{#request-syntax}

```java
describeDatabase(DescribeDatabaseReq.builder()
    .databaseName(String databaseName)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    Database 的名称。

**返回类型：**

*DescribeDatabaseResp*

**返回：**

一个包含指定 Database 详细信息的 **DescribeDatabaseResp** 对象。

- `getDatabaseName()`（*String*）

    Database 的名称。

- `getProperties()`（*Map&lt;String, String&gt;*）

    Database 的属性。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将抛出此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.param.Constant;
import io.milvus.v2.service.database.request.CreateDatabaseReq;
import io.milvus.v2.service.database.request.DescribeDatabaseReq;
import io.milvus.v2.service.database.response.DescribeDatabaseResp;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a database
String databaseName = "my_database";
client.createDatabase(CreateDatabaseReq.builder().databaseName(databaseName).build());

// 3. Describe the database
DescribeDatabaseResp descResp = client.describeDatabase(DescribeDatabaseReq.builder()
        .databaseName(databaseName)
        .build());
Map<String,String> propertiesResp = descResp.getProperties();
System.out.println(propertiesResp.get(Constant.DATABASE_REPLICA_NUMBER));
```
