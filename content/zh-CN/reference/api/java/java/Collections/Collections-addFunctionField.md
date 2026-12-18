---
title: "addFunctionField() | Java"
slug: /java/java/Collections-addFunctionField
sidebar_label: "addFunctionField()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会向现有的 Milvus 3.0 Collection 添加一个由函数支持的字段及其显式配置的绑定索引。 | Java"
type: docx
token: GTZHdG3fMoBZi0x23BNctsO7nEE
sidebar_position: 38
keywords: 
  - 向量存储
  - 开源向量 Database
  - 向量索引
  - 开源向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - addFunctionField()
  - javaV230
displayed_sidebar: javaSidebar

---

# addFunctionField()

向现有的 Milvus 3.0 Collection 添加一个由函数支持的字段及其显式配置的绑定索引。

```java
public void addFunctionField(AddFunctionFieldReq request)
```

## 请求语法\{#request-syntax}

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

**构建器方法：**

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `databaseName(String databaseName)`

    Database 的名称。省略时默认为当前 Database。

- `fieldName(String fieldName)`

    要添加的函数输出字段的名称。

- `description(String description)`

    新字段的便于人类阅读的描述。

- `dataType(DataType dataType)`

    新函数输出字段的数据类型。请参见 [DataType](./Collections-DataType)。

- `maxLength(Integer maxLength)`

    可变长度字段的最大长度。

- `isPrimaryKey(Boolean isPrimaryKey)`

    新字段是否为主键。

- `isPartitionKey(Boolean isPartitionKey)`

    新字段是否为 Partition 键。

- `isClusteringKey(Boolean isClusteringKey)`

    新字段是否为聚类键。

- `autoID(Boolean autoID)`

    主键字段是否使用自动生成的 ID。该值默认为 `Boolean.FALSE`。

- `dimension(Integer dimension)`

    向量字段的维度。

- `elementType(DataType elementType)`

    数组字段的元素类型。请参见 [DataType](./Collections-DataType)。

- `maxCapacity(Integer maxCapacity)`

    数组字段中的最大元素数量。

- `isNullable(Boolean isNullable)`

    字段是否接受 null 值。

- `elementNullable(Boolean elementNullable)`

    Array 或 ArrayOfVector 结构子字段的内部元素是否可以为 null。该值默认为 `false`。

- `defaultValue(Object defaultValue)`

    标量字段的默认值。

- `enableDefaultValue(boolean enableDefaultValue)`

    是否将默认值传递给服务器。该值由 `defaultValue(Object)` 自动设置；可使用此参数显式控制该行为。

- `enableAnalyzer(Boolean enableAnalyzer)`

    是否为该字段启用文本分析。

- `analyzerParams(Map<String, Object> analyzerParams)`

    该字段的 Analyzer 配置。

- `enableMatch(Boolean enableMatch)`

    是否为该字段启用文本匹配。

- `typeParams(Map<String, String> typeParams)`

    其他字段类型参数。

- `multiAnalyzerParams(Map<String, Object> multiAnalyzerParams)`

    文本字段的多语言 Analyzer 配置。

- `structFields(List<CreateCollectionReq.FieldSchema> structFields)`

    结构字段的嵌套字段 Schema。请参见 [FieldSchema](./Collections-FieldSchema)。

- `addStructField(AddFieldReq addFieldReq)`

    将给定的字段请求转换为 [FieldSchema](./Collections-FieldSchema)，并将其追加到结构子字段列表。

- `externalField(String externalField)`

    当 Collection 由外部源提供支持时，映射到该 Milvus 字段的外部源字段。

- `function(CreateCollectionReq.Function function)`

    函数定义。它必须恰好有一个与 fieldName 匹配的输出。请参见 [Function](./Function-Function)。

- `indexParam(IndexParam indexParam)`

    绑定索引配置。它必须使用同一字段，并采用除 None 或 AUTOINDEX 之外的显式索引类型。请参见 [IndexParam](./Management-IndexParam)。

**返回：**

*void*

此操作不返回任何值。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    在请求验证、传输或服务器执行失败时抛出。请检查异常消息，以了解确切的失败原因。

## 示例\{#example}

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
