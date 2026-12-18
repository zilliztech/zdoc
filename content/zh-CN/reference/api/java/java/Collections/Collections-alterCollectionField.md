---
title: "alterCollectionField() | Java"
slug: /java/java/Collections-alterCollectionField
sidebar_label: "alterCollectionField()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会修改指定 Collection 字段的属性。 | Java"
type: docx
token: NRGzdPUvRoyltmxsdqKchWFTnTe
sidebar_position: 2
keywords: 
  - 什么是 Milvus
  - Milvus Database
  - Milvus Lite
  - Milvus 基准测试
  - Zilliz
  - Zilliz Cloud
  - 云
  - alterCollectionField()
  - javaV230
displayed_sidebar: javaSidebar

---

# alterCollectionField()

此操作会修改指定 Collection 字段的属性。

```java
public Void alterCollectionField(AlterCollectionFieldReq request)
```

## 请求语法\{#request-syntax}

```java
alterCollectionField(AlterCollectionFieldReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .fieldName(String fieldName)
    .properties(Map<String, String> properties)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    包含目标 Collection 的 Database 名称。

- `collectionName(String collectionName)`

    **[必需]**

    目标 Collection 的名称。

- `fieldName(String fieldName)`

    **[必需]**

    目标字段的名称。

- `properties(Map<String, String> properties)`

    **[必需]**

    要修改的属性及其预期值。请注意，属性值应为字符串。可用的 Database 属性如下：

    - **max_length**

        允许插入的字符串的最大字节长度。请注意，多字节字符（例如 Unicode 字符）每个可能占用多个字节，因此请确保插入字符串的字节长度不超过指定上限。取值范围：[1, 65,535]。

        对于 varchar 字段，此属性为必填项。

    - **max_capacity**

        Array 字段值中的元素数量。

        对于 array 字段，此属性为必填项。

    - **mmap_enabled**

        是否让 Milvus 将字段数据映射到内存中，而不是将其完全加载到内存中。详情请参阅 MMap-enabled Data Storage。

- `property(String key, String value)`

    添加要在字段上修改的单个属性。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.AlterCollectionFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field, a "vector" field, and a "varchar" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("varchar").dataType(DataType.VarChar).maxLength(256).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Alter the `max_length` property of a VarChar field named `varchar`
Map<String, String> properties = new HashMap<>();
properties.put("max_length", "512");

AlterCollectionFieldReq alterCollectionFieldReq = AlterCollectionFieldReq.builder()
        .collectionName("test")
        .fieldName("varchar")
        .properties(properties)
        .build();
client.alterCollectionField(alterCollectionFieldReq);
```
