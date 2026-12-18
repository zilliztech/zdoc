---
title: "hybridSearchAsync() | Java"
slug: /java/java/Vector-hybridSearchAsync
sidebar_label: "hybridSearchAsync()"
beta: false
added_since: v3.0.7
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会使用 Ranker 异步执行多向量相似度搜索，并返回一个 future。 | Java"
type: docx
token: BqO8dsvRBoAZ5Mxgqhscqattnzh
sidebar_position: 15
keywords: 
  - ANNS
  - 向量搜索
  - knn 算法
  - HNSW
  - zilliz
  - zilliz cloud
  - 云
  - hybridSearchAsync()
  - javaV230
displayed_sidebar: javaSidebar

---

# hybridSearchAsync()

使用 Ranker 异步执行多向量相似度搜索，并返回一个 future。

```java
public CompletableFuture<SearchResp> hybridSearchAsync(HybridSearchReq request)
```

此方法使用与 `hybridSearch()` 相同的请求参数，但会立即返回 `CompletableFuture<SearchResp>`。使用返回的 future 来处理结果，或在操作失败时处理异常完成。

## 请求语法\{#request-syntax}

```java
CompletableFuture<SearchResp> future = client.hybridSearchAsync(HybridSearchReq.builder()
    .collectionName(String collectionName)
    .searchRequests(List<AnnSearchReq> searchRequests)
    .ranker(FunctionScore ranker)
    .limit(long limit)
    .build());
```

有关 `HybridSearchReq` 构建器方法的完整列表，请参见 [hybridSearch()](./Vector-hybridSearch)。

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
import io.milvus.v2.service.vector.request.HybridSearchReq;
import io.milvus.v2.service.vector.request.AnnSearchReq;
import io.milvus.v2.service.vector.request.data.BaseVector;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.request.data.SparseFloatVec;
import io.milvus.v2.service.vector.response.SearchResp;
import io.milvus.v2.common.ConsistencyLevel;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.TreeMap;
import java.util.concurrent.CompletableFuture;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with dense and sparse vector fields
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("dense_vector").dataType(DataType.FloatVector).dimension(4).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("sparse_vector").dataType(DataType.SparseFloatVector).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Arrays.asList(
                IndexParam.builder().fieldName("dense_vector").metricType(IndexParam.MetricType.COSINE).build(),
                IndexParam.builder().fieldName("sparse_vector").metricType(IndexParam.MetricType.IP).build()))
        .build());

// 3. Insert a row and load the collection
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("dense_vector", new Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
JsonObject sparse = new JsonObject();
sparse.addProperty("1", 0.2);
sparse.addProperty("2", 0.8);
row.add("sparse_vector", sparse);
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(row))
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

// 4. Run a hybrid search asynchronously
List<BaseVector> queryVector = Collections.singletonList(new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
List<BaseVector> sparseVector = Collections.singletonList(new SparseFloatVec(new TreeMap<Long, Float>() {{
    put(1L, 0.2f);
}}));

// Strong consistency ensures the newly inserted rows are visible to this hybridSearch.
CompletableFuture<SearchResp> future = client.hybridSearchAsync(HybridSearchReq.builder()
        .collectionName("my_collection")
        .searchRequests(Arrays.asList(
                AnnSearchReq.builder()
                        .vectorFieldName("dense_vector")
                        .vectors(queryVector)
                        .limit(10)

    .consistencyLevel(ConsistencyLevel.STRONG).build(),
                AnnSearchReq.builder()
                        .vectorFieldName("sparse_vector")
                        .vectors(sparseVector)
                        .limit(10)
                        .build()))
        .limit(5)
        .build());
SearchResp response = future.get();
```
