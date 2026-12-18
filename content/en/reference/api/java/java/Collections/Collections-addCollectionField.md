---
title: "addCollectionField() | Java"
slug: /java/java/Collections-addCollectionField
sidebar_label: "addCollectionField()"
beta: false
added_since: v2.6.x
last_modified: v3.0.1
deprecate_since: false
notebook: false
description: "This operation adds a new scalar or vector field to an existing collection without recreating the collection. Existing rows do not have values for the new field, so added vector fields must be nullable. | Java"
type: docx
token: LaHmdGNGZog0JbxA8amcblpsnDR
sidebar_position: 27
keywords: 
  - milvus open source
  - how does milvus work
  - Zilliz vector database
  - Zilliz database
  - zilliz
  - zilliz cloud
  - cloud
  - addCollectionField()
  - javaV230
displayed_sidebar: javaSidebar

---

# addCollectionField()

This operation adds a new scalar or vector field to an existing collection without recreating the collection. Existing rows do not have values for the new field, so added vector fields must be nullable.

```java
public void addCollectionField(AddCollectionFieldReq request)
```

## Request Syntax\{#request-syntax}

```java
client.addCollectionField(AddCollectionFieldReq.builder()
    .collectionName(String collectionName)
    .databaseName(String databaseName)
    .fieldName(String fieldName)
    .description(String description)
    .dataType(DataType dataType)
    .maxLength(Integer maxLength)
    .isPrimaryKey(Boolean isPrimaryKey)
    .isPartitionKey(Boolean isPartitionKey)
    .isClusteringKey(Boolean isClusteringKey)
    .autoID(Boolean autoID)
    .dimension(Integer dimension)
    .elementType(DataType elementType)
    .maxCapacity(Integer maxCapacity)
    .isNullable(Boolean isNullable)
    .elementNullable(Boolean elementNullable)
    .defaultValue(Object defaultValue)
    .enableDefaultValue(boolean enableDefaultValue)
    .enableAnalyzer(Boolean enableAnalyzer)
    .analyzerParams(Map<String, Object> analyzerParams)
    .enableMatch(Boolean enableMatch)
    .typeParams(Map<String, String> typeParams)
    .multiAnalyzerParams(Map<String, Object> multiAnalyzerParams)
    .structFields(List<CreateCollectionReq.FieldSchema> structFields)
    .addStructField(AddFieldReq addFieldReq)
    .externalField(String externalField)
    .build()
);
```

**BUILDER METHODS:**

- `collectionName(String collectionName)`

    The name of the target collection.

- `databaseName(String databaseName)`

    The name of the database. Defaults to the current database if not specified.

- `fieldName(String fieldName)`

    The name of the field to add.

- `description(String description)`

    A human-readable description for the field.

- `dataType(DataType dataType)`

    The data type of the field. Scalar, vector, array, JSON, and struct-related field types follow the same `DataType` values used when creating a collection. See [DataType](./Collections-DataType).

- `maxLength(Integer maxLength)`

    The maximum number of characters for a `DataType.VarChar` field. This is required for VarChar fields unless the value is supplied through `typeParams`.

- `isPrimaryKey(Boolean isPrimaryKey)`

    Whether the added field is the primary key.

- `isPartitionKey(Boolean isPartitionKey)`

    Whether the added field is a partition key.

- `isClusteringKey(Boolean isClusteringKey)`

    Whether the added field is a clustering key.

- `autoID(Boolean autoID)`

    Whether the primary key field uses auto-generated IDs. Defaults to `Boolean.FALSE`.

- `dimension(Integer dimension)`

    The vector dimension. This is required for fixed-dimension vector fields such as `DataType.FloatVector`.

- `elementType(DataType elementType)`

    The element type for an array field. See [DataType](./Collections-DataType).

- `maxCapacity(Integer maxCapacity)`

    The maximum number of elements allowed in an array field.

- `isNullable(Boolean isNullable)`

    Whether the added field accepts `null` values. For v3.0.1 and later, vector fields added to an existing collection must set this to `true`; otherwise the SDK raises `MilvusClientException`.

- `elementNullable(Boolean elementNullable)`

    Whether the inner elements of an Array or ArrayOfVector struct sub-field can be null. Defaults to `false`.

- `defaultValue(Object defaultValue)`

    The default value for the added field. The runtime type must match `dataType`.

- `enableDefaultValue(boolean enableDefaultValue)`

    Whether the default value is passed to the server. Set by `defaultValue(Object)` automatically; use it to control the behavior explicitly.

- `enableAnalyzer(Boolean enableAnalyzer)`

    Whether to enable text analysis for a `DataType.VarChar` field.

- `analyzerParams(Map<String, Object> analyzerParams)`

    Analyzer configuration for a VarChar field, such as tokenizer and filter settings.

- `enableMatch(Boolean enableMatch)`

    Whether to enable keyword matching for a VarChar field.

- `typeParams(Map<String, String> typeParams)`

    Additional field type parameters. Dedicated builder methods such as `dimension` or `maxLength` override corresponding entries in this map.

- `multiAnalyzerParams(Map<String, Object> multiAnalyzerParams)`

    Multi-language analyzer configuration for a text field.

- `structFields(List<CreateCollectionReq.FieldSchema> structFields)`

    Nested field schemas for a struct field. See [FieldSchema](./Collections-FieldSchema).

- `addStructField(AddFieldReq addFieldReq)`

    Converts the given field request into a [FieldSchema](./Collections-FieldSchema) and appends it to the struct sub-fields list.

- `externalField(String externalField)`

    The external source field that maps to this Milvus field when the collection is backed by an external source.

**RETURNS:**

*void*

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation, including when a vector field is added with `isNullable(false)` or without setting `isNullable(true)`.

## Example\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddCollectionFieldReq;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;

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
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Add a nullable VarChar field to the existing collection.
// The new field must be nullable so that existing rows get null values.
client.addCollectionField(AddCollectionFieldReq.builder()
        .collectionName("my_collection")
        .fieldName("text")
        .dataType(DataType.VarChar)
        .maxLength(100)
        .isNullable(true)
        .build());
```
