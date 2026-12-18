---
title: "alterDatabase() | Java"
slug: /java/java/Database-alterDatabase
sidebar_label: "alterDatabase()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会修改指定 Database 的属性。 | Java"
type: origin
token: shared-Database-alterDatabase
displayed_sidebar: javaSidebar

---

# alterDatabase()

此操作会修改指定 Database 的属性。

**已弃用。** 自 SDK v2.5.3 起，已由 `alterDatabaseProperties()` 替代，以与其他 SDK 保持一致。

```java
public Void alterDatabase(AlterDatabaseReq request)
```

## 请求语法\{#request-syntax}

```java
alterDatabase(AlterDatabaseReq.builder()
    .databaseName(String databaseName)
    .properties(Map<String, String> properties)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    目标 Database 的名称。

- `properties(Map<String, String> properties)`

    要修改的属性及其预期值。请注意，属性值应为字符串。可用的 Database 属性如下：

    - **database.max.replica.num**

        此 Database 属性指定此 Database 中 Collection 允许的最大副本数。

    - **database.resource_groups**

        此 Database 属性指定此 Database 可以使用的资源组。

    - **database.disk_quota**

        此 Database 可以使用的最大磁盘空间。

    - **database.force_deny_reading**

        是否拒绝对此 Database 的读取操作。

    - **database.force_deny_writing**

        是否拒绝对此 Database 的写入操作。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.database.request.AlterDatabaseReq;
import java.util.HashMap;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Alter database properties
Map<String, String> properties = new HashMap<>();
properties.put("database.max.replica.num", "3");
client.alterDatabase(AlterDatabaseReq.builder()
        .databaseName("my_database")
        .properties(properties)
        .build());
```
