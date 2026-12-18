---
title: "addCollectionField() | Java"
slug: /java/java/Collections-addCollectionField
sidebar_label: "addCollectionField()"
beta: false
added_since: v2.6.x
last_modified: v3.0.1
deprecate_since: false
notebook: false
description: "此操作会向现有 Collection 添加一个新的标量或向量字段，而无需重新创建 Collection。现有行没有新字段的值，因此添加的向量字段必须可为空。 | Java"
type: docx
token: LaHmdGNGZog0JbxA8amcblpsnDR
sidebar_position: 27
keywords: 
  - Milvus 开源
  - Milvus 的工作原理
  - Zilliz 向量 Database
  - Zilliz Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - addCollectionField()
  - javaV230
displayed_sidebar: javaSidebar

---

# addCollectionField()

此操作会向现有 Collection 添加一个新的标量或向量字段，而无需重新创建 Collection。现有行没有新字段的值，因此添加的向量字段必须可为空。

```java
public void addCollectionField(AddCollectionFieldReq request)
```

## 请求语法\{#request-syntax}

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

**构建器方法：**

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `databaseName(String databaseName)`

    Database 的名称。如果未指定，则默认为当前 Database。

- `fieldName(String fieldName)`

    要添加的字段的名称。

- `description(String description)`

    字段的人类可读描述。

- `dataType(DataType dataType)`

    字段的数据类型。标量、向量、数组、JSON 和结构体相关字段类型遵循创建 Collection 时使用的同一组 `DataType` 值。请参见 [DataType](./Collections-DataType)。

- `maxLength(Integer maxLength)`

    `DataType.VarChar` 字段的最大字符数。对于 VarChar 字段，除非该值通过 `typeParams` 提供，否则此参数为必需项。

- `isPrimaryKey(Boolean isPrimaryKey)`

    添加的字段是否为主键。

- `isPartitionKey(Boolean isPartitionKey)`

    添加的字段是否为 Partition 键。

- `isClusteringKey(Boolean isClusteringKey)`

    添加的字段是否为聚类键。

- `autoID(Boolean autoID)`

    主键字段是否使用自动生成的 ID。该值默认为 `Boolean.FALSE`。

- `dimension(Integer dimension)`

    向量维度。对于 `DataType.FloatVector` 等固定维度向量字段，此参数为必需项。

- `elementType(DataType elementType)`

    数组字段的元素类型。请参见 [DataType](./Collections-DataType)。

- `maxCapacity(Integer maxCapacity)`

    数组字段允许的最大元素数。

- `isNullable(Boolean isNullable)`

    添加的字段是否接受 `null` 值。对于 v3.0.1 及更高版本，添加到现有 Collection 的向量字段必须将此参数设置为 `true`；否则 SDK 会引发 `MilvusClientException`。

- `elementNullable(Boolean elementNullable)`

    Array 或 ArrayOfVector 结构体子字段的内部元素是否可为 null。该值默认为 `false`。

- `defaultValue(Object defaultValue)`

    添加字段的默认值。运行时类型必须与 `dataType` 匹配。

- `enableDefaultValue(boolean enableDefaultValue)`

    是否将默认值传递给服务器。此参数由 `defaultValue(Object)` 自动设置；可使用它显式控制该行为。

- `enableAnalyzer(Boolean enableAnalyzer)`

    是否为 `DataType.VarChar` 字段启用文本分析。

- `analyzerParams(Map<String, Object> analyzerParams)`

    VarChar 字段的 Analyzer 配置，例如分词器和过滤器设置。

- `enableMatch(Boolean enableMatch)`

    是否为 VarChar 字段启用关键词匹配。

- `typeParams(Map<String, String> typeParams)`

    额外的字段类型参数。`dimension` 或 `maxLength` 等专用构建器方法会覆盖此映射中对应的条目。

- `multiAnalyzerParams(Map<String, Object> multiAnalyzerParams)`

    文本字段的多语言 Analyzer 配置。

- `structFields(List<CreateCollectionReq.FieldSchema> structFields)`

    结构体字段的嵌套字段 Schema。请参见 [FieldSchema](./Collections-FieldSchema)。

- `addStructField(AddFieldReq addFieldReq)`

    将给定的字段请求转换为 [FieldSchema](./Collections-FieldSchema)，并将其追加到结构体子字段列表中。

- `externalField(String externalField)`

    当 Collection 由外部源提供支持时，映射到该 Milvus 字段的外部源字段。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    在执行此操作期间发生任何错误时，将引发此异常，包括使用 `isNullable(false)` 添加向量字段或未设置 `isNullable(true)` 时。

## 示例\{#example}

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
