---
title: "alterIndexProperties() | Java"
slug: /java/java/Management-alterIndexProperties
sidebar_label: "alterIndexProperties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作用于修改指定索引的属性。 | Java"
type: docx
token: NNiQd9MxVocy3ux400jcUabhnsh
sidebar_position: 1
keywords: 
  - Zilliz 向量 Database
  - Zilliz Database
  - 非结构化数据
  - 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - alterIndexProperties()
  - javaV230
displayed_sidebar: javaSidebar

---

# alterIndexProperties()

此操作用于修改指定索引的属性。

```java
public Void alterIndexProperties(AlterIndexPropertiesReq request)
```

## 请求语法\{#request-syntax}

```java
alterIndexProperties(AlterIndexPropertiesReq.builder()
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

    要修改的属性及其预期值。请注意，属性值应为字符串。可用的 Database 属性如下：

    - **mmap.enabled**

        是否为当前索引启用 mmap。

- `property(String key, String value)`

    向索引添加单个属性。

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
import java.util.HashMap;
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


// 3. Alter the `mmap.enabled` property
Map<String, String> properties = new HashMap<>();
properties.put("mmap.enabled", "true");

AlterIndexPropertiesReq alterIndexPropertiesReq = AlterIndexPropertiesReq.builder()
        .collectionName("test")
        .indexName("vector")
        .properties(properties)
        .build();
client.alterIndexProperties(alterIndexPropertiesReq);
```
