---
title: "dropDatabaseProperties() | Java"
slug: /java/java/Database-dropDatabaseProperties
sidebar_label: "dropDatabaseProperties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会将 Database 属性重置为其默认值。 | Java"
type: docx
token: IeNKdLhpKovMZ4x6sYtc6ZEsnqg
sidebar_position: 5
keywords: 
  - LLM 评估
  - 稀疏 vs 稠密
  - 稠密向量
  - 分层可导航小世界
  - zilliz
  - zilliz cloud
  - 云
  - dropDatabaseProperties()
  - javaV230
displayed_sidebar: javaSidebar

---

# dropDatabaseProperties()

此操作会将 Database 属性重置为其默认值。

```java
public void dropDatabaseProperties(DropDatabasePropertiesReq request)
```

## 请求语法\{#request-syntax}

```java
dropDatabaseProperties(DropDatabasePropertiesReq.builder()
    .databaseName(String databaseName)
    .propertyKeys(List<String> propertyKeys)
    .build()
);
```

**构建器方法：**

- `databaseName(String databaseName)`

    Database 的名称。如果未指定，则默认为当前 Database。

- `propertyKeys(List<String> propertyKeys)`

    要删除的属性键名称列表。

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
import io.milvus.v2.service.database.request.DropDatabasePropertiesReq;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a database and set a property
String databaseName = "my_database";
client.createDatabase(CreateDatabaseReq.builder().databaseName(databaseName).build());
Map<String, String> props = new HashMap<>();
props.put("database.replica.number", "1");
client.alterDatabaseProperties(AlterDatabasePropertiesReq.builder()
        .databaseName(databaseName)
        .properties(props)
        .build());

// 3. Drop database properties
List<String> propertyKeys = new ArrayList<>();
propertyKeys.add("database.replica.number");

DropDatabasePropertiesReq dropDatabasePropertiesReq = DropDatabasePropertiesReq.builder()
        .databaseName(databaseName)
        .propertyKeys(propertyKeys)
        .build();
client.dropDatabaseProperties(dropDatabasePropertiesReq);
```
