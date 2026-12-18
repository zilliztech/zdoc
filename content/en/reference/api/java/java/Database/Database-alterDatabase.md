---
title: "alterDatabase() | Java"
slug: /java/java/Database-alterDatabase
sidebar_label: "alterDatabase()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This operation alters the properties of a specified database. | Java"
type: origin
token: shared-Database-alterDatabase
displayed_sidebar: javaSidebar

---

# alterDatabase()

This operation alters the properties of a specified database.

**Deprecated.** Replaced by `alterDatabaseProperties()` since SDK v2.5.3, to keep consistency with other SDKs.

```java
public Void alterDatabase(AlterDatabaseReq request)
```

## Request Syntax\{#request-syntax}

```java
alterDatabase(AlterDatabaseReq.builder()
    .databaseName(String databaseName)
    .properties(Map<String, String> properties)
    .build()
)
```

**BUILDER METHODS:**

- `databaseName(String databaseName)`

    The name of the target database.

- `properties(Map<String, String> properties)`

    The properties to modify and their expected values. Note that the property values should be strings. Available database properties are as follows:

    - **database.max.replica.num**

        The maximum number of replicas allowed for collections in this database.

    - **database.resource_groups**

        The resource groups that the database can use.

    - **database.disk_quota**

        The maximum disk space that the database can use.

    - **database.force_deny_reading**

        Whether to deny read operations on this database.

    - **database.force_deny_writing**

        Whether to deny write operations on this database.

**RETURNS:**

*void*

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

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
