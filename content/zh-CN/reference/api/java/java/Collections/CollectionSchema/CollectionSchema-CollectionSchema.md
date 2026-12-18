---
title: "CollectionSchema | Java"
slug: /java/java/CollectionSchema-CollectionSchema
sidebar_label: "CollectionSchema"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "CollectionSchema 实例表示 Collection 的 Schema。Schema 概括了 Collection 的结构。 | Java"
type: docx
token: IXVHdXVncoEp64xD6vdcvUJwnlH
sidebar_position: 2
keywords: 
  - 图像相似度搜索
  - 上下文窗口
  - 自然语言搜索
  - 相似度搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - CollectionSchema
  - javaV230
displayed_sidebar: javaSidebar

---

# CollectionSchema

**CollectionSchema** 实例表示 Collection 的 Schema。Schema 概括了 Collection 的结构。

```java
io.milvus.v2.service.collection.request.CreateCollectionReq.CollectionSchema
```

## 构造函数\{#constructor}

通过定义字段、数据类型和其他参数来构造 Collection 的 Schema。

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

**构建器方法：**

- `fieldSchemaList(List<CreateCollectionReq.FieldSchema> fieldSchemaList)`

    定义 Collection Schema 中字段的 **[FieldSchema](./Collections-FieldSchema)** 对象列表。字段 Schema 表示单个字段并包含该字段的元数据，而 **CollectionSchema** 则将一组 [FieldSchema](./Collections-FieldSchema) 对象连接在一起，以定义完整的 Schema。

- `structFields(List<CreateCollectionReq.StructFieldSchema> structFields)`

    用于 Schema 的结构体字段（嵌套对象字段）列表。当 Collection 包含的字段值本身就是结构化记录时，请使用此方法。请参见 [StructFieldSchema](./StructFieldSchema-StructFieldSchema)。

- `enableDynamicField(boolean enableDynamicField)`

    当设置为 `true` 时，启用隐藏的动态字段（`$meta`），使插入操作能够携带已声明 Schema 之外的任意键值属性。默认值：`false`。

- `functionList(List<CreateCollectionReq.Function> functionList)`

    附加函数（例如 BM25 和 JSON 路径提取），用于在插入时从现有字段派生值。每个 `Function` 都会声明其输入、输出和参数。请参见 [Function](./Function-Function)。

- `externalSource(String externalSource)`

    标识绑定到该 Collection 的外部源（例如 S3 存储桶和 Lakehouse 表）。与 `externalSpec` 配合使用，以定义从 Milvus 外部刷新的外部 Collection。

- `externalSpec(JsonObject externalSpec)`

    外部源的规格说明，通常为描述连接详细信息和刷新策略的 JSON。与 `externalSource` 一起使用。

    该规格说明包含 `format` 等次级参数。`format` 的可选值为 `parquet`、`vortex`、`lance-table`、`iceberg-table` 和 `milvus-table`。对于 `milvus-table`，请将 `externalSource` 设置为 Milvus 快照元数据 JSON 路径，例如 `s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`。

**返回类型：**

*CollectionSchema*

**返回：**

一个 **CollectionSchema** 对象。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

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

## 方法\{#methods}

以下是 `CollectionSchema` 类的方法：
