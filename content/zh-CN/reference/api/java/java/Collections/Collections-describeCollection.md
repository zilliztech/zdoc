---
title: "describeCollection() | Java"
slug: /java/java/Collections-describeCollection
sidebar_label: "describeCollection()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出特定 Collection 的详细信息。 | Java"
type: docx
token: WEE6ddFntowCIixVMCmc3pESnug
sidebar_position: 11
keywords: 
  - kNN 算法
  - HNSW
  - 什么是非结构化数据
  - 向量嵌入
  - Zilliz
  - Zilliz Cloud
  - 云
  - describeCollection()
  - javaV230
displayed_sidebar: javaSidebar

---

# describeCollection()

此操作会列出特定 Collection 的详细信息。

```java
public DescribeCollectionResp describeCollection(DescribeCollectionReq request)
```

## 请求语法\{#request-syntax}

```java
describeCollection(DescribeCollectionReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .collectionId(Long collectionId)
    .build()
);
```

**构建器方法：**

- `databaseName(String databaseName)`

    Database 的名称。如果未指定，则默认为当前 Database。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `collectionId(Long collectionId)`

    Collection 的数字 ID。当您需要通过 ID 而不是名称标识 Collection 时，请使用此参数。

**返回类型：**

*DescribeCollectionResp*

**返回：**

包含指定 Collection 详细信息的 **DescribeCollectionResp** 对象。

- `getCollectionName()` (*String*)

    Collection 的名称。

- `getCollectionID()` (*Long*)

    Collection 的内部 ID。

- `getDatabaseName()` (*String*)

    Collection 所属 Database 的名称。

- `getDescription()` (*String*)

    Collection 的描述。

- `getNumOfPartitions()` (*Long*)

    Collection 的 Partition 数量。

- `getFieldNames()` (*List\<String\>*)

    Collection 中所有字段的名称。

- `getVectorFieldNames()` (*List\<String\>*)

    Collection 中所有向量字段的名称。

- `getPrimaryFieldName()` (*String*)

    主键字段的名称。

- `getEnableDynamicField()` (*Boolean*)

    是否启用动态字段。

- `getAutoID()` (*Boolean*)

    主键值是否自动生成。

- `getCollectionSchema()` (*CollectionSchema*)

    Collection 的 Schema。请参见 [CollectionSchema](./CollectionSchema-CollectionSchema)。

- `getCreateTime()` (*Long*)

    Collection 的创建时间。

- `getCreateUtcTime()` (*Long*)

    Collection 的 UTC 创建时间。

- `getConsistencyLevel()` (*ConsistencyLevel*)

    Collection 的一致性级别。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `getShardsNum()` (*Integer*)

    Collection 的分片数量。

- `getProperties()` (*Map&lt;String, String&gt;*)

    Collection 的属性。

- `getAliases()` (*List\<String\>*)

    Collection 的别名。

- `getUpdateTimestamp()` (*Long*)

    Collection 的最后更新时间戳。

- `getEnableNamespace()` (*Boolean*)

    是否启用命名空间。

- `getSchemaVersion()` (*Integer*)

    Collection 的 Schema 版本。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

返回按名称或 ID 选择的 Collection 的元数据。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.DescribeCollectionReq;
import io.milvus.v2.service.collection.response.DescribeCollectionResp;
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

// 3. Describe the collection
DescribeCollectionResp collection = client.describeCollection(
    DescribeCollectionReq.builder()
        .databaseName("default")
        .collectionName("books")
        .build());
```
