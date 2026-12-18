---
title: "describeIndex() | Java"
slug: /java/java/Management-describeIndex
sidebar_label: "describeIndex()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作描述特定索引。 | Java"
type: docx
token: HH9bdZvbuoblNfxXeLycoHsSn9g
sidebar_position: 4
keywords: 
  - 向量 Database 对比
  - OpenAI 向量 Database
  - 自然语言处理 Database
  - 低成本向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - describeIndex()
  - javaV230
displayed_sidebar: javaSidebar

---

# describeIndex()

此操作描述特定索引。

```java
public DescribeIndexResp describeIndex(DescribeIndexReq request)
```

## 请求语法\{#request-syntax}

```java
describeIndex(DescribeIndexReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .fieldName(String fieldName)
    .indexName(String indexName)
    .timestamp(Long timestamp)
    .build()
);
```

**构建器方法：**

- `databaseName(String databaseName)`

    Database 的名称。如果未指定，则默认为当前 Database。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `fieldName(String fieldName)`

    目标字段的名称。

- `indexName(String indexName)`

    目标索引的名称。

- `timestamp(Long timestamp)`

    用于时间旅行查询的时间戳。该值默认为 `0L`。

**返回类型：**

*DescribeIndexResp*

**返回：**

一个包含指定索引详细信息的 **DescribeIndexResp** 对象。

- `getIndexDescriptions()`（*List\<IndexDesc\>*）

    每个 **IndexDesc** 都有以下 getter：

    - `getFieldName()`（*String*）

        已建立索引的字段名称。

    - `getIndexName()`（*String*）

        索引的名称。

    - `getId()`（*long*）

        索引的 ID。

    - `getIndexType()`（*IndexParam.IndexType*）

        索引类型。

    - `getMetricType()`（*IndexParam.MetricType*）

        索引使用的度量类型。

    - `getExtraParams()`（*Map&lt;String, String&gt;*）

        额外的索引参数。

    - `getIndexedRows()`（*long*）

        已建立索引的行数。

    - `getTotalRows()`（*long*）

        该索引已知的总行数。

    - `getPendingIndexRows()`（*long*）

        等待建立索引的行数。

    - `getIndexState()`（*IndexBuildState*）

        当前索引构建状态。可能的值包括：

        - **IndexStateNone**

            未设置索引构建状态。

        - **Unissued**

            索引构建任务尚未下发。

        - **InProgress**

            索引构建任务正在进行中。

        - **Finished**

            索引构建任务已成功完成。

        - **Failed**

            索引构建任务已失败。

        - **Retry**

            索引构建任务将重试。

    - `getIndexFailedReason()`（*String*）

        索引构建失败的原因。

    - `getProperties()`（*Map&lt;String, String&gt;*）

        **已弃用。**创建时设置的索引属性。

- `getIndexDescByFieldName(String fieldName)`（*IndexDesc*）

    返回指定字段名称的索引描述；如果未找到，则返回 `null`。如果字段名称为 `null`，则抛出 `IllegalArgumentException`。

- `getIndexDescByIndexName(String indexName)`（*IndexDesc*）

    返回指定索引名称的索引描述；如果未找到，则返回 `null`。如果索引名称为 `null`，则抛出 `IllegalArgumentException`。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    在此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import io.milvus.v2.service.index.request.DescribeIndexReq;
import io.milvus.v2.service.index.response.DescribeIndexResp;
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
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .build());


// 3. Create an index for the field "vector"
IndexParam indexParam = IndexParam.builder()
        .metricType(IndexParam.MetricType.COSINE)
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .fieldName("vector")
        .build();
client.createIndex(CreateIndexReq.builder()
        .collectionName("test")
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 4. Describe the index for the field "vector"
DescribeIndexReq describeIndexReq = DescribeIndexReq.builder()
        .collectionName("test")
        .fieldName("vector")
        .build();
DescribeIndexResp describeIndexResp = client.describeIndex(describeIndexReq);
```
