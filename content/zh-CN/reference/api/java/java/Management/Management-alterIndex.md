---
title: "alterIndex() | Java"
slug: /java/java/Management-alterIndex
sidebar_label: "alterIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会更改指定索引的属性。 | Java"
type: origin
token: shared-Management-alterIndex
displayed_sidebar: javaSidebar

---

# alterIndex()

此操作会更改指定索引的属性。

**已弃用。** 自 SDK v2.5.3 起，由 `alterIndexProperties()` 替代，以与其他 SDK 保持一致。

```java
public Void alterIndex(AlterIndexReq request)
```

## 请求语法\{#request-syntax}

```java
alterIndex(AlterIndexReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .indexName(String indexName)
    .properties(Map<String, String> properties)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    目标 Collection 所在的 Database 名称。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `indexName(String indexName)`

    目标索引的名称。

- `properties(Map<String, String> properties)`

    要修改的属性及其预期值。请注意，属性值应为字符串。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    在此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.index.request.AlterIndexReq;
import java.util.HashMap;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Alter index properties
Map<String, String> properties = new HashMap<>();
properties.put("mmap.enabled", "true");
client.alterIndex(AlterIndexReq.builder()
        .collectionName("my_collection")
        .indexName("my_index")
        .properties(properties)
        .build());
```
