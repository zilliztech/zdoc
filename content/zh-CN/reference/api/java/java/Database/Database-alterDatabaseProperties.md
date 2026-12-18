---
title: "alterDatabaseProperties() | Java"
slug: /java/java/Database-alterDatabaseProperties
sidebar_label: "alterDatabaseProperties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会更改 Database 的属性。 | Java"
type: docx
token: HQXgddhkMoC3onxxjFjc46W3nNf
sidebar_position: 1
keywords: 
  - 机器学习
  - RAG
  - NLP
  - 神经网络
  - zilliz
  - zilliz cloud
  - 云
  - alterDatabaseProperties()
  - javaV230
displayed_sidebar: javaSidebar

---

# alterDatabaseProperties()

此操作会更改 Database 的属性。

```java
public Void alterDatabaseProperties(AlterDatabasePropertiesReq request)
```

## 请求语法\{#request-syntax}

```java
alterDatabaseProperties(AlterDatabasePropertiesReq.builder()
    .databaseName(String databaseName)
    .properties(Map<String, String> properties)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    Database 的名称。

- `properties(Map<String, String> properties)`

    Database 的属性，例如副本数和资源组。可用的 Database 属性如下：

    - **database.replica.number**

        Database 的副本数，由 Database 属性指定。

    - **database.resource_groups**

        专用于该 Database 的资源组，由 Database 属性指定。

    - **database.diskQuota.mb**

        分配给 Database 的磁盘配额，以兆字节（**MB**）为单位。

    - **database.max.collections**

        Database 中允许的 Collection 最大数量。

    - **database.force.deny.writing**

        是否拒绝 Database 中的所有写操作。

    - **database.force.deny.reading**

        是否拒绝 Database 中的所有读操作。

- `property(String key, String value)`

    向 Database 添加单个属性。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.database.request.AlterDatabasePropertiesReq;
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
client.createDatabase(CreateDatabaseReq.builder().databaseName(databaseName).build());

// 3. Alter database properties
Map<String, String> properties = new HashMap<>();
properties.put("database.replica.number", "1");
AlterDatabasePropertiesReq alterDatabasePropertiesReq = AlterDatabasePropertiesReq.builder()
        .databaseName(databaseName)
        .properties(properties)
        .build();
client.alterDatabaseProperties(alterDatabasePropertiesReq);
```
