---
title: "searchAsync() | Java"
slug: /java/java/Vector-searchAsync
sidebar_label: "searchAsync()"
beta: false
added_since: v3.0.7
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会异步执行向量搜索并返回一个 future。 | Java"
type: docx
token: DONndM4QbouPN1xdGujcWedRnXb
sidebar_position: 17
keywords: 
  - knn 算法
  - HNSW
  - 什么是非结构化数据
  - 向量嵌入
  - zilliz
  - zilliz cloud
  - 云
  - searchAsync()
  - javaV230
displayed_sidebar: javaSidebar

---

# searchAsync()

异步执行向量搜索，并返回一个 future。

```java
public CompletableFuture<SearchResp> searchAsync(SearchReq request)
```

此方法使用与 `search()` 相同的请求参数，但会立即返回 `CompletableFuture<SearchResp>`。使用返回的 future 来处理结果，或在操作失败时处理异常完成。

## 请求语法\{#request-syntax}

```java
CompletableFuture<SearchResp> future = client.searchAsync(SearchReq.builder()
    .collectionName(String collectionName)
    .data(List<BaseVector> data)
    .annsField(String annsField)
    .limit(long limit)
    .build());
```

有关 `SearchReq` 构建器方法的完整列表，请参见 [search()](./Vector-search)。

**返回类型：**

*CompletableFuture\<SearchResp\>*

**返回：**

一个由 **SearchResp** 对象完成的 future，该对象包含搜索结果、召回率、成本、扫描字节数、缓存命中率和聚合桶；如果操作失败，该 future 则会以异常状态完成。**SearchResp** 对象提供以下 getter（当请求使用桶聚合时，每个查询的结果包含 [AggregationBucket](./Vector-AggregationBucket) 条目）：

- `getSearchResults()`（*List\<List\<SearchResult\>\>*）

    搜索结果，每个查询向量对应一个列表。每个 **SearchResult** 都具有以下 getter：

    - `getEntity()`（*Map&lt;String, Object&gt;*）

        该结果的输出字段名称和值。

    - `getScore()`（*Float*）

        该结果的相似度分数。

    - `getId()`（*Object*）

        该结果的主键值。

    - `getPrimaryKey()`（*String*）

        主键字段的名称。

    - `getHighlightResults()`（*Map&lt;String, HighlightResult&gt;*）

        以字段名为键的高亮结果。每个 **HighlightResult** 都具有 `getFieldName()`（*String*）、`getFragments()`（*List&lt;String&gt;*）和 `getScores()`（*List&lt;Float&gt;*）。

    - `getHighlightResult(String fieldName)`（*HighlightResult*）

        指定字段的高亮结果；如果不存在，则为 `null`。

    - `getElementOffset()`（*Long*）

        在 struct-array 元素查询中，为匹配元素的偏移量；对于普通查询，则为 `null`。

- `getSessionTs()`（*long*）

    搜索所使用的会话时间戳。

- `getRecalls()`（*List\<Float\>*）

    搜索的召回率值，每个查询向量对应一个值。

- `getCost()`（*Long*）

    搜索操作的时间成本，以毫秒为单位。

- `getScannedRemoteBytes()`（*Long*）

    从远程存储扫描的字节数。

- `getScannedTotalBytes()`（*Long*）

    搜索期间扫描的总字节数。

- `getCacheHitRatio()`（*Float*）

    搜索的缓存命中率。

- `getAggregationBuckets()`（*List\<List\<AggregationBucket\>\>*）

    聚合桶，每个查询向量对应一个列表。请参见 [AggregationBucket](./Vector-AggregationBucket)。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当请求验证、传输或服务器执行失败时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.response.SearchResp;
import io.milvus.v2.common.ConsistencyLevel;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.Collections;
import java.util.concurrent.CompletableFuture;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// Create a collection with an "id" field and a "vector" field with dimension 3
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(3).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// Insert a row
JsonObject row = new JsonObject();
row.addProperty("id", 0L);
row.add("vector", new Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f}));
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(row))
        .build());

// Load the collection
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

// Strong consistency ensures the newly inserted rows are visible to this search.
CompletableFuture<SearchResp> future = client.searchAsync(SearchReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(new FloatVec(new float[]{0.1f, 0.2f, 0.3f})))
        .annsField("vector")
        .limit(10)
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());
SearchResp response = future.get();
```
