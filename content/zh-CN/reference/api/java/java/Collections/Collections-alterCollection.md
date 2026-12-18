---
title: "alterCollection() | Java"
slug: /java/java/Collections-alterCollection
sidebar_label: "alterCollection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会修改指定 Collection 的属性。 | Java"
type: origin
token: shared-Collections-alterCollection
displayed_sidebar: javaSidebar

---

# alterCollection()

此操作会修改指定 Collection 的属性。

**已弃用。** 自 SDK v2.5.3 起已由 `alterCollectionProperties()` 替代，以与其他 SDK 保持一致。

```java
public Void alterCollection(AlterCollectionReq request)
```

## 请求语法\{#request-syntax}

```java
alterCollection(AlterCollectionReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .properties(Map<String, String> properties)
    .property(String key, String value)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    包含目标 Collection 的 Database 名称。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `properties(Map<String, String> properties)`

    要修改的属性及其预期值。请注意，属性值应为字符串。可用的 Database 属性如下：

    - **collection.ttl.seconds**

        Collection 的生存时间（TTL），单位为秒。

    - **mmap.enabled**

        是否为 Collection 中所有字段的原始数据和索引启用 mmap。

- `property(String key, String value)`

    向 Collection 添加单个要修改的属性。属性值应为字符串，且属性键与 `properties()` 下列出的相同。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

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
