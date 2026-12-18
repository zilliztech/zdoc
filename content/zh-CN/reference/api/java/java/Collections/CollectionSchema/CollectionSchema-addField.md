---
title: "addField() | Java"
slug: /java/java/CollectionSchema-addField
sidebar_label: "addField()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会向 Collection 的 Schema 添加一个字段。 | Java"
type: docx
token: XB9idvIRPo2fEix50dvcAsQHnCg
sidebar_position: 1
keywords: 
  - 图像搜索
  - 大语言模型
  - 机器学习
  - RAG
  - zilliz
  - zilliz cloud
  - 云
  - addField()
  - javaV230
displayed_sidebar: javaSidebar

---

# addField()

此操作会向 Collection 的 Schema 添加一个字段。

```java
public CollectionSchema addField(AddFieldReq addFieldReq)
```

## 请求语法\{#request-syntax}

```java
CollectionSchema.addField(AddFieldReq.builder()
    .fieldName(String fieldName)
    .description(String description)
    .dataType(DataType dataType)
    .maxLength(Integer maxLength)
    .isPrimaryKey(Boolean isPrimaryKey)
    .isPartitionKey(Boolean isPartitionKey)
    .isClusteringKey(Boolean isClusteringKey)
    .autoID(Boolean autoID)
    .dimension(int dimension)
    .elementType(DataType elementType)
    .maxCapacity(Integer maxCapacity)
    .isNullable(Boolean isNullable)
    .elementNullable(Boolean elementNullable)
    .defaultValue(Object defaultValue)
    .enableDefaultValue(boolean enableDefaultValue)
    .enableAnalyzer(Boolean enableAnalyzer)
    .enableMatch(Boolean enableMatch)
    .analyzerParams(Map<String, Object> analyzerParams)
    .typeParams(Map<String, String> typeParams)
    .multiAnalyzerParams(Map<String, Object> multiAnalyzerParams)
    .structFields(List<CreateCollectionReq.FieldSchema> structFields)
    .addStructField(AddFieldReq addFieldReq)
    .externalField(String externalField)
    .build()
)
```

**构建器方法：**

- `fieldName(String fieldName)`

    字段的名称。

- `description(String description)`

    字段的说明。

- `dataType(DataType dataType)`

    字段的数据类型。

    为不同字段选择数据类型时，您可以从以下选项中进行选择。请参见 [DataType](./Collections-DataType)。

- `maxLength(Integer maxLength)`

    值应包含的最大字符数。

    如果此字段的 **[dataType](./Collections-DataType)** 设置为 **DataType.VarChar**，则此参数为必需。

- `isPrimaryKey(Boolean isPrimaryKey)`

    当前字段是否为主字段。

    将其设置为 **True** 会使当前字段成为主字段。

- `isPartitionKey(Boolean isPartitionKey)`

    当前字段是否为 partitionKey 字段。

    将其设置为 **True** 会使当前字段成为 Partition 键。

- `isClusteringKey(Boolean isClusteringKey)`

    当前字段是否为聚类键。聚类键控制磁盘上的 Segment 分组，以加速按此字段进行筛选的查询。

- `autoID(Boolean autoID)`

    是否允许主字段自动递增。

    将其设置为 **True** 会使主字段自动递增。在这种情况下，为避免出错，插入的数据中不应包含主字段。

    请在 **isPrimaryKey** 设置为 **True** 的字段中设置此参数。

- `dimension(int dimension)`

    向量字段的维度。该值应大于 1，通常由所使用的嵌入模型确定。

    如果此字段的 **[dataType](./Collections-DataType)** 设置为 **DataType.FloatVector**，则此参数为必需。

- `elementType(DataType elementType)`

    数组字段中元素的数据类型。

    如果此字段的 **[dataType](./Collections-DataType)** 设置为 **DataType.Array**，则此参数为必需。

- `maxCapacity(Integer maxCapacity)`

    数组字段可以包含的最大元素数量。

    如果此字段的 **[dataType](./Collections-DataType)** 设置为 **DataType.Array**，则此参数为必需。

- `isNullable(Boolean isNullable)`

    一个布尔参数，用于指定字段是否可以接受 null 值。

    有关详细信息，请参阅可空字段和默认值。

- `elementNullable(Boolean elementNullable)`

    Array 或 ArrayOfVector 结构体子字段的内部元素是否可以为 null。该值默认为 `false`。

- `defaultValue(Object defaultValue)`

    在创建 Collection Schema 时，为其中的特定字段设置默认值。当您希望某些字段即使未在数据插入期间显式提供值也具有初始值时，此参数特别有用。请参见 [DataType](./Collections-DataType)。

- `enableDefaultValue(boolean enableDefaultValue)`

    是否将配置的 `defaultValue` 传递给服务器。设置为 `true` 以使默认值生效；否则将忽略默认值。

- `enableAnalyzer(Boolean enableAnalyzer)`

    是否为指定的 `VARCHAR` 字段启用文本分析。设置为 `true` 时，将指示 Milvus 使用文本 Analyzer，对字段的文本内容进行分词和过滤。

- `enableMatch(Boolean enableMatch)`

    是否为指定的 `VARCHAR` 字段启用关键词匹配。设置为 `true` 时，Milvus 会为该字段创建倒排索引，从而实现快速高效的关键词查找。`enableMatch` 与 `enableAnalyzer` 配合使用，可提供结构化的基于词项的文本搜索。

- `analyzerParams(Map<String, Object> analyzerParams)`

    配置用于文本处理的 Analyzer，专门针对 `DataType.VarChar` 字段。此参数用于配置分词器和过滤器设置，尤其适用于关键词匹配或全文搜索所用的文本字段。

- `typeParams(Map<String, String> typeParams)`

    当前待添加字段的数据类型所特有的参数。例如，您可以为 `VarChar` 字段设置 `maxLength`。指定后，将覆盖上文指定的对应参数值。

- `multiAnalyzerParams(Map<String, Object> multiAnalyzerParams)`

    一种多语言 Analyzer，允许您为一个文本字段配置多个 Analyzer，并在该文本字段中存储多语言文档。

- `structFields(List<CreateCollectionReq.FieldSchema> structFields)`

    Array of Structs 字段中的字段列表。

    如果此字段的 **[dataType](./Collections-DataType)** 设置为 **DataType.Array**，且此字段的 **elementType** 设置为 **DataType.Struct**，则此参数为必需。请参见 [FieldSchema](./Collections-FieldSchema)。

- `addStructField(AddFieldReq addFieldReq)`

    将给定的字段请求转换为 [FieldSchema](./Collections-FieldSchema)，并将其追加到结构体子字段列表中。

- `externalField(String externalField)`

    此 Milvus 字段映射到的外部字段的名称。与 `CollectionSchema` 上的 `externalSource` 和 `externalSpec` 配合使用，以声明由外部数据源支持的 Collection。刷新时，外部字段的值会被拉取到此 Milvus 字段中。

**返回：**

*CollectionSchema*

更新后的 `CollectionSchema` 对象。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// Define a Collection Schema and add two fields, id and vector
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
int dim = 2;
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).description("id").build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(dim).build());
```
