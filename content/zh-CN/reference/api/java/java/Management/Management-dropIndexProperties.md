---
title: "dropIndexProperties() | Java"
slug: /java/java/Management-dropIndexProperties
sidebar_label: "dropIndexProperties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会将指定索引属性重置为其默认值。 | Java"
type: docx
token: NQSXdTousodlN4xy1WZc7Nc8n2e
sidebar_position: 6
keywords: 
  - RAG 向量 Database
  - 什么是向量 Database
  - 向量 Database 有哪些
  - 向量 Database 对比
  - Zilliz
  - Zilliz Cloud
  - 云
  - dropIndexProperties()
  - javaV230
displayed_sidebar: javaSidebar

---

# dropIndexProperties()

此操作会将指定索引属性重置为其默认值。

```java
public Void dropIndexProperties(DropIndexPropertiesReq request)
```

## 请求语法\{#request-syntax}

```java
dropIndexProperties(DropIndexPropertiesReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .indexName(String indexName)
    .propertyKeys(List<String> propertyKeys)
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

- `propertyKeys(List<String> propertyKeys)`

    要删除的属性。请注意，属性值应为字符串。可用的 Database 属性如下：

    - **mmap.enabled**

        是否为当前索引启用 mmap。

**返回类型：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.index.request.CreateIndexReq;
import java.util.Collections;
import io.milvus.v2.service.index.request.AlterIndexPropertiesReq;
import io.milvus.v2.service.index.request.DropIndexPropertiesReq;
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

// 2. Create a collection and an index for the "vector" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .build());
IndexParam indexParam = IndexParam.builder()
        .metricType(IndexParam.MetricType.COSINE)
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .fieldName("vector")
        .build();
client.createIndex(CreateIndexReq.builder()
        .collectionName("test")
        .indexParams(Collections.singletonList(indexParam))
        .build());


// 3. Set the `mmap.enabled` property first
Map<String, String> props = new HashMap<>();
props.put("mmap.enabled", "true");
client.alterIndexProperties(AlterIndexPropertiesReq.builder()
        .collectionName("test")
        .indexName("vector")
        .properties(props)
        .build());

// 4. Drop the `mmap.enabled` property
List<String> propertyKeys = new ArrayList<>();
propertyKeys.add("mmap.enabled");

DropIndexPropertiesReq dropIndexPropertiesReq = DropIndexPropertiesReq.builder()
        .collectionName("test")
        .indexName("vector")
        .propertyKeys(propertyKeys)
        .build();
client.dropIndexProperties(dropIndexPropertiesReq);
```
