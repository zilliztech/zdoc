---
title: "addFunctionField() | Java"
slug: /java/java/Collections-addFunctionField
sidebar_label: "addFunctionField()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation adds a function-backed field and its explicitly configured bound index to an existing Milvus 3.0 collection. | Java"
type: docx
token: GTZHdG3fMoBZi0x23BNctsO7nEE
sidebar_position: 38
keywords: 
  - Vector store
  - open source vector database
  - Vector index
  - vector database open source
  - zilliz
  - zilliz cloud
  - cloud
  - addFunctionField()
  - javaV230
displayed_sidebar: javaSidebar

---

# addFunctionField()

Adds a function-backed field and its explicitly configured bound index to an existing Milvus 3.0 collection.

```java
public void addFunctionField(AddFunctionFieldReq request)
```

## Request Syntax\{#request-syntax}

```java
AddFunctionFieldReq.builder()
    .collectionName(collectionName)
    .databaseName(databaseName)
    .fieldName(fieldName)
    .description(description)
    .dataType(dataType)
    .maxLength(maxLength)
    .isPrimaryKey(isPrimaryKey)
    .isPartitionKey(isPartitionKey)
    .isClusteringKey(isClusteringKey)
    .autoID(autoID)
    .dimension(dimension)
    .elementType(elementType)
    .maxCapacity(maxCapacity)
    .isNullable(isNullable)
    .elementNullable(elementNullable)
    .defaultValue(defaultValue)
    .enableDefaultValue(enableDefaultValue)
    .enableAnalyzer(enableAnalyzer)
    .analyzerParams(analyzerParams)
    .enableMatch(enableMatch)
    .typeParams(typeParams)
    .multiAnalyzerParams(multiAnalyzerParams)
    .structFields(structFields)
    .addStructField(addFieldReq)
    .externalField(externalField)
    .function(function)
    .indexParam(indexParam)
    .build();
```

**BUILDER METHODS:**

- `collectionName(String collectionName)`

    The name of the target collection.

- `databaseName(String databaseName)`

    The name of the database. Defaults to the current database when omitted.

- `fieldName(String fieldName)`

    The name of the function output field to add.

- `description(String description)`

    A human-readable description of the new field.

- `dataType(DataType dataType)`

    The data type of the new function output field. See [DataType](./Collections-DataType).

- `maxLength(Integer maxLength)`

    The maximum length for a variable-length field.

- `isPrimaryKey(Boolean isPrimaryKey)`

    Whether the new field is the primary key.

- `isPartitionKey(Boolean isPartitionKey)`

    Whether the new field is a partition key.

- `isClusteringKey(Boolean isClusteringKey)`

    Whether the new field is a clustering key.

- `autoID(Boolean autoID)`

    Whether the primary key field uses auto-generated IDs. Defaults to `Boolean.FALSE`.

- `dimension(Integer dimension)`

    The dimension of the vector field.

- `elementType(DataType elementType)`

    The element type for an array field. See [DataType](./Collections-DataType).

- `maxCapacity(Integer maxCapacity)`

    The maximum number of elements in an array field.

- `isNullable(Boolean isNullable)`

    Whether the field accepts null values.

- `elementNullable(Boolean elementNullable)`

    Whether the inner elements of an Array or ArrayOfVector struct sub-field can be null. Defaults to `false`.

- `defaultValue(Object defaultValue)`

    The default value for a scalar field.

- `enableDefaultValue(boolean enableDefaultValue)`

    Whether the default value is passed to the server. Set by `defaultValue(Object)` automatically; use it to control the behavior explicitly.

- `enableAnalyzer(Boolean enableAnalyzer)`

    Whether text analysis is enabled for the field.

- `analyzerParams(Map<String, Object> analyzerParams)`

    Analyzer configuration for the field.

- `enableMatch(Boolean enableMatch)`

    Whether text match is enabled for the field.

- `typeParams(Map<String, String> typeParams)`

    Additional field type parameters.

- `multiAnalyzerParams(Map<String, Object> multiAnalyzerParams)`

    Multi-language analyzer configuration for a text field.

- `structFields(List<CreateCollectionReq.FieldSchema> structFields)`

    Nested field schemas for a struct field. See [FieldSchema](./Collections-FieldSchema).

- `addStructField(AddFieldReq addFieldReq)`

    Converts the given field request into a [FieldSchema](./Collections-FieldSchema) and appends it to the struct sub-fields list.

- `externalField(String externalField)`

    The external source field that maps to this Milvus field when the collection is backed by an external source.

- `function(CreateCollectionReq.Function function)`

    The function definition. It must have exactly one output matching fieldName. See [Function](./Function-Function).

- `indexParam(IndexParam indexParam)`

    The bound index configuration. It must use the same field and an explicit index type other than None or AUTOINDEX. See [IndexParam](./Management-IndexParam).

**RETURNS:**

*void*

This operation does not return a value.

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    Raised when request validation, transport, or server execution fails. Inspect the exception message for the exact failure reason.

## Example\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.service.collection.request.AddFunctionFieldReq;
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
        .collectionName("books")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());


// 3. Add a BM25 function field (requires StorageV3 enabled on the server)
CreateCollectionReq.Function bm25Function = CreateCollectionReq.Function.builder()
    .name("bm25")
    .functionType(FunctionType.BM25)
    .inputFieldNames(Collections.singletonList("text"))
    .outputFieldNames(Collections.singletonList("sparse"))
    .build();

IndexParam sparseIndex = IndexParam.builder()
    .fieldName("sparse")
    .indexName("sparse_idx")
    .indexType(IndexParam.IndexType.SPARSE_INVERTED_INDEX)
    .metricType(IndexParam.MetricType.BM25)
    .build();

client.addFunctionField(AddFunctionFieldReq.builder()
    .collectionName("books")
    .fieldName("sparse")
    .dataType(DataType.SparseFloatVector)
    .function(bm25Function)
    .indexParam(sparseIndex)
    .build());
```
