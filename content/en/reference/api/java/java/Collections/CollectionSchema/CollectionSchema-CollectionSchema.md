---
title: "CollectionSchema | Java"
slug: /java/java/CollectionSchema-CollectionSchema
sidebar_label: "CollectionSchema"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "A CollectionSchema instance represents the schema of a collection. A schema sketches the structure of a collection. | Java"
type: docx
token: IXVHdXVncoEp64xD6vdcvUJwnlH
sidebar_position: 2
keywords: 
  - image similarity search
  - Context Window
  - Natural language search
  - Similarity Search
  - zilliz
  - zilliz cloud
  - cloud
  - CollectionSchema
  - javaV230
displayed_sidebar: javaSidebar

---

# CollectionSchema

A **CollectionSchema** instance represents the schema of a collection. A schema sketches the structure of a collection.

```java
io.milvus.v2.service.collection.request.CreateCollectionReq.CollectionSchema
```

## Constructor\{#constructor}

Constructs the schema of a collection by defining fields, data types, and other parameters.

```java
CreateCollectionReq.CollectionSchema.builder()
    .fieldSchemaList(List<CreateCollectionReq.FieldSchema> fieldSchemaList)
    .structFields(List<CreateCollectionReq.StructFieldSchema> structFields)
    .enableDynamicField(boolean enableDynamicField)
    .functionList(List<CreateCollectionReq.Function> functionList)
    .externalSource(String externalSource)
    .externalSpec(JsonObject externalSpec)
    .build();
```

**BUILDER METHODS:**

- `fieldSchemaList(List<CreateCollectionReq.FieldSchema> fieldSchemaList)`

    A list of **[FieldSchema](./Collections-FieldSchema)** objects that define the fields in the collection schema. A field schema represents and contains metadata for a single field, while **CollectionSchema** ties together a list of [FieldSchema](./Collections-FieldSchema) objects to define the full schema.

- `structFields(List<CreateCollectionReq.StructFieldSchema> structFields)`

    A list of struct fields (nested-object fields) for the schema. Use this when the collection contains fields whose values are themselves structured records. See [StructFieldSchema](./StructFieldSchema-StructFieldSchema).

- `enableDynamicField(boolean enableDynamicField)`

    When set to `true`, enables a hidden dynamic field (`$meta`) so inserts can carry arbitrary key-value attributes outside the declared schema. Default: `false`.

- `functionList(List<CreateCollectionReq.Function> functionList)`

    Attaches functions (e.g., BM25, JSON-path extraction) that derive values from existing fields at insert time. Each `Function` declares its inputs, outputs, and parameters. See [Function](./Function-Function).

- `externalSource(String externalSource)`

    Identifies the external source (e.g., a S3 bucket, a Lakehouse table) bound to this collection. Pairs with `externalSpec` to define an external collection that refreshes from outside Milvus.

- `externalSpec(JsonObject externalSpec)`

    Specification for the external source — typically JSON describing connection details and refresh policy. Used together with `externalSource`.

    The specification carries secondary parameters such as `format`. Possible `format` values are `parquet`, `vortex`, `lance-table`, `iceberg-table`, and `milvus-table`. For `milvus-table`, set `externalSource` to a Milvus snapshot metadata JSON path, for example `s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`.

**RETURN TYPE:**

*CollectionSchema*

**RETURNS:**

A **CollectionSchema** object.

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```java
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.client.MilvusClientV2;

// 2. Define a Collection Schema
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
int dim = 2;
// add two fields, id and vector
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).description("id").build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(dim).build());
```

## Methods\{#methods}

The following are the methods of the `CollectionSchema` class:
