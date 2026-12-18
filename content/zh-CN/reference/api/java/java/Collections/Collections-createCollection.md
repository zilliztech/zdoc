---
title: "createCollection() | Java"
slug: /java/java/Collections-createCollection
sidebar_label: "createCollection()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作使用默认设置或自定义设置创建 Collection。 | Java"
type: docx
token: LhrNdndqnoYPaZxCAMscINykno8
sidebar_position: 7
keywords: 
  - Milvus 开源
  - Milvus 如何工作
  - Zilliz 向量 Database
  - Zilliz Database
  - zilliz
  - Zilliz Cloud
  - 云
  - createCollection()
  - javaV230
displayed_sidebar: javaSidebar

---

# createCollection()

此操作使用默认设置或自定义设置创建 Collection。

```java
public void createCollection(CreateCollectionReq request)
```

## 请求语法\{#request-syntax}

```java
createCollection(CreateCollectionReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .description(String description)
    .dimension(Integer dimension)
    .primaryFieldName(String primaryFieldName)
    .idType(DataType idType)
    .maxLength(Integer maxLength)
    .vectorFieldName(String vectorFieldName)
    .metricType(String metricType)
    .autoID(Boolean autoID)
    .enableDynamicField(Boolean enableDynamicField)
    .numShards(Integer numShards)
    .collectionSchema(CollectionSchema collectionSchema)
    .indexParams(List<IndexParam> indexParams)
    .numPartitions(Integer numPartitions)
    .consistencyLevel(ConsistencyLevel consistencyLevel)
    .properties(final Map<String, String> properties)
    .build()
);
```

**构建器方法：**

- `databaseName(String databaseName)`

    Database 的名称。未指定时默认为当前 Database。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `description(String description)`

    Collection 的描述。该值默认为 `""`。

- `dimension(Integer dimension)`

    向量字段的维度。

- `primaryFieldName(String primaryFieldName)`

    主键字段的名称。该值默认为 `"id"`。

- `idType(DataType idType)`

    主键字段的数据类型。该值默认为 `DataType.Int64`。请参见 [DataType](./Collections-DataType)。

- `maxLength(Integer maxLength)`

    varchar 字段的最大长度。该值默认为 `65535`。

- `vectorFieldName(String vectorFieldName)`

    向量字段的名称。该值默认为 `"vector"`。

- `metricType(String metricType)`

    向量相似度的度量类型。该值默认为 `IndexParam.MetricType.COSINE.name()`。

- `autoID(Boolean autoID)`

    是否自动生成主键值。该值默认为 `Boolean.FALSE`。

- `enableDynamicField(Boolean enableDynamicField)`

    是否启用动态字段。该值默认为 `Boolean.TRUE`。

- `numShards(Integer numShards)`

    Collection 的分片数量。该值默认为 `1`。

- `collectionSchema(CollectionSchema collectionSchema)`

    定义 Collection 结构的 CollectionSchema 对象。请参见 [CollectionSchema](./CollectionSchema-CollectionSchema)。

- `indexParams(List<IndexParam> indexParams)`

    定义索引配置的 IndexParam 对象列表。该值默认为 `new ArrayList<>()`。请参见 [IndexParam](./Management-IndexParam)。

- `indexParam(IndexParam indexParam)`

    追加一个索引参数，使其随 Collection 一并创建。请参见 [IndexParam](./Management-IndexParam)。

- `numPartitions(Integer numPartitions)`

    Collection 的 Partition 数量。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    此操作的一致性级别。该值默认为 `ConsistencyLevel.BOUNDED`。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `properties(final Map<String, String> properties)`

    Collection 属性的映射。该值默认为 `new HashMap<>()`。

- `property(String key, String value)`

    向 Collection 添加单个属性。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    如果此操作期间发生任何错误，则会引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with schema, when indexParams is specified, it will create index as well
int dim = 2;
String collectionName = "test";
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).description("id").build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(dim).build());

IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
CreateCollectionReq createCollectionReq = CreateCollectionReq.builder()
        .collectionName(collectionName)
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build();
client.createCollection(createCollectionReq);
```
