---
title: "createCollection() | Java"
slug: /java/java/Collections-createCollection
sidebar_label: "createCollection()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation creates a collection with either default or customized settings. | Java"
type: docx
token: LhrNdndqnoYPaZxCAMscINykno8
sidebar_position: 7
keywords: 
  - milvus open source
  - how does milvus work
  - Zilliz vector database
  - Zilliz database
  - zilliz
  - zilliz cloud
  - cloud
  - createCollection()
  - javaV230
displayed_sidebar: javaSidebar

---

# createCollection()

This operation creates a collection either with default or customized settings.

```java
public void createCollection(CreateCollectionReq request)
```

## Request Syntax\{#request-syntax}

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

**BUILDER METHODS:**

- `databaseName(String databaseName)`

    The name of the database. Defaults to the current database if not specified.

- `collectionName(String collectionName)`

    The name of the target collection.

- `description(String description)`

    A description of the collection. Defaults to `""`.

- `dimension(Integer dimension)`

    The dimension of the vector field.

- `primaryFieldName(String primaryFieldName)`

    The name of the primary key field. Defaults to `"id"`.

- `idType(DataType idType)`

    The data type of the primary key field. Defaults to `DataType.Int64`. See [DataType](./Collections-DataType).

- `maxLength(Integer maxLength)`

    The maximum length for varchar fields. Defaults to `65535`.

- `vectorFieldName(String vectorFieldName)`

    The name of the vector field. Defaults to `"vector"`.

- `metricType(String metricType)`

    The metric type for vector similarity. Defaults to `IndexParam.MetricType.COSINE.name()`.

- `autoID(Boolean autoID)`

    Whether to auto-generate primary key values. Defaults to `Boolean.FALSE`.

- `enableDynamicField(Boolean enableDynamicField)`

    Whether to enable the dynamic field. Defaults to `Boolean.TRUE`.

- `numShards(Integer numShards)`

    The number of shards for the collection. Defaults to `1`.

- `collectionSchema(CollectionSchema collectionSchema)`

    A CollectionSchema object defining the collection structure. See [CollectionSchema](./CollectionSchema-CollectionSchema).

- `indexParams(List<IndexParam> indexParams)`

    A list of IndexParam objects defining the index configuration. Defaults to `new ArrayList<>()`. See [IndexParam](./Management-IndexParam).

- `indexParam(IndexParam indexParam)`

    Appends a single index parameter to create together with the collection. See [IndexParam](./Management-IndexParam).

- `numPartitions(Integer numPartitions)`

    The number of partitions for the collection.

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    The consistency level for the operation. Defaults to `ConsistencyLevel.BOUNDED`. See [ConsistencyLevel](./Collections-ConsistencyLevel).

- `properties(final Map<String, String> properties)`

    A map of collection properties. Defaults to `new HashMap<>()`.

- `property(String key, String value)`

    Adds a single property to the collection.

**RETURNS:**

*void*

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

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
