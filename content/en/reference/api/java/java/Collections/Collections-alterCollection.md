---
title: "alterCollection() | Java"
slug: /java/java/Collections-alterCollection
sidebar_label: "alterCollection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This operation alters the properties of a specified collection. | Java"
type: origin
token: shared-Collections-alterCollection
displayed_sidebar: javaSidebar

---

# alterCollection()

This operation alters the properties of a specified collection.

**Deprecated.** Replaced by `alterCollectionProperties()` since SDK v2.5.3, to keep consistency with other SDKs.

```java
public Void alterCollection(AlterCollectionReq request)
```

## Request Syntax\{#request-syntax}

```java
alterCollection(AlterCollectionReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .properties(Map<String, String> properties)
    .property(String key, String value)
    .build()
)
```

**BUILDER METHODS:**

- `databaseName(String databaseName)`

    The name of the database that holds the target collection.

- `collectionName(String collectionName)`

    The name of the target collection.

- `properties(Map<String, String> properties)`

    The properties to modify and their expected values. Note that the property values should be strings. Available database properties are as follows:

    - **collection.ttl.seconds**

        The time-to-live (TTL) of a collection in seconds.

    - **mmap.enabled**

        Whether to enable mmap for the raw data and indexes of all fields in the collection.

- `property(String key, String value)`

    Adds a single property to alter on the collection. The property values should be strings, with the same property keys as listed under `properties()`.

**RETURNS:**

*void*

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.collection.request.AlterCollectionReq;
import java.util.HashMap;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Alter collection properties
Map<String, String> properties = new HashMap<>();
properties.put("collection.ttl.seconds", "1000");
client.alterCollection(AlterCollectionReq.builder()
        .collectionName("my_collection")
        .properties(properties)
        .build());
```
