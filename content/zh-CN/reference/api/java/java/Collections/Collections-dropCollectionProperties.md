---
title: "dropCollectionProperties() | Java"
slug: /java/java/Collections-dropCollectionProperties
sidebar_label: "dropCollectionProperties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会将指定 Collection 的属性重置为默认值。 | Java"
type: docx
token: EM0nd4Q6toGP0zx0I40cX4OmnHh
sidebar_position: 14
keywords: 
  - 深度学习
  - 知识库
  - 自然语言处理
  - AI 聊天机器人
  - zilliz
  - zilliz cloud
  - 云
  - dropCollectionProperties()
  - javaV230
displayed_sidebar: javaSidebar

---

# dropCollectionProperties()

此操作会将指定 Collection 的属性重置为默认值。

```java
public Void dropCollectionProperties(DropCollectionPropertiesReq request)
```

## 请求语法\{#request-syntax}

```java
dropCollectionProperties(DropCollectionPropertiesReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .propertyKeys(List<String> propertyKeys)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    目标 Collection 所在 Database 的名称。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `propertyKeys(List<String> propertyKeys)`

    要重置为默认值的属性。可选属性如下：

    - **collection.ttl.seconds**

        Collection 的生存时间（TTL），单位为秒。

    - **mmap.enabled**

        是否为 Collection 中所有字段的原始数据和索引启用 mmap。

**返回：**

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
import io.milvus.v2.service.collection.request.AlterCollectionPropertiesReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.DropCollectionPropertiesReq;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field and a "vector" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Set the `collection.ttl.seconds` property first
Map<String, String> props = new HashMap<>();
props.put("collection.ttl.seconds", "86400");
client.alterCollectionProperties(AlterCollectionPropertiesReq.builder()
        .collectionName("test")
        .properties(props)
        .build());

// 4. Drop the `collection.ttl.seconds` property
List<String> propertyKeys = new ArrayList<>();
propertyKeys.add("collection.ttl.seconds");

DropCollectionPropertiesReq dropCollectionPropertiesReq = DropCollectionPropertiesReq.builder()
        .collectionName("test")
        .propertyKeys(propertyKeys)
        .build();

client.dropCollectionProperties(dropCollectionPropertiesReq);
```
