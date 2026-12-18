---
title: "hybridSearch() | Java"
slug: /java/java/Vector-hybridSearch
sidebar_label: "hybridSearch()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作对 Collection 执行多向量搜索，并在重新排序后返回搜索结果。 | Java"
type: docx
token: R1NDdFPnVo4wTuxvHjFcozc8nMa
sidebar_position: 3
keywords: 
  - Faiss
  - 视频搜索
  - AI 幻觉
  - AI 智能体
  - Zilliz
  - Zilliz Cloud
  - 云
  - hybridSearch()
  - javaV230
displayed_sidebar: javaSidebar

---

# hybridSearch()

此操作对 Collection 执行多向量搜索，并在重新排序后返回搜索结果。

```java
public SearchResp hybridSearch(HybridSearchReq request)
```

## 请求语法\{#request-syntax}

```java
hybridSearch(HybridSearchReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .partitionNames(List<String> partitionNames)
    .searchRequests(List<AnnSearchReq> searchRequests)
    .topK(int topK)
    .limit(long limit)
    .outFields(List<String> outFields)
    .offset(long offset)
    .roundDecimal(int roundDecimal)
    .consistencyLevel(ConsistencyLevel consistencyLevel)
    .groupByFieldName(String groupByFieldName)
    .groupSize(Integer groupSize)
    .strictGroupSize(Boolean strictGroupSize)
    .functionScore(FunctionScore functionScore)
    .rlsPrincipal(String rlsPrincipal)
    .skipRls(Boolean skipRls)
    .build()
);
```

**构建器方法：**

- `databaseName(String databaseName)`

    Database 的名称。如果未指定，则默认为当前 Database。

- `clusterId(String clusterId)`

    **已弃用。** 要查询的集群 ID。适用于全局集群部署。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `partitionNames(List<String> partitionNames)`

    作为搜索目标的 Partition 名称列表。

- `searchRequests(List<AnnSearchReq> searchRequests)`

    用于混合搜索的 AnnSearchReq 对象列表。

- `topK(int topK)`

    **已弃用。** 要返回的排名靠前的结果数量。

- `limit(long limit)`

    要返回的结果数量上限。

- `outFields(List<String> outFields)`

    要包含在输出中的字段名称列表。

- `offset(long offset)`

    返回前要跳过的结果数量。

- `roundDecimal(int roundDecimal)`

    用于对 distance/score 进行舍入的小数位数。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    此操作的一致性级别。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `groupByFieldName(String groupByFieldName)`

    用于对搜索结果进行分组的字段名称。

- `groupSize(Integer groupSize)`

    每组要返回的结果数量。

- `strictGroupSize(Boolean strictGroupSize)`

    是否严格强制执行组大小。

- `functionScore(FunctionScore functionScore)`

    用于自定义评分的 FunctionScore 对象。请参见 [FunctionScore](./FunctionScore-FunctionScore)。

- `ranker(CreateCollectionReq.Function ranker)`

    **已弃用。** 应用于搜索结果的单个重排函数。建议改用 `functionScore()`。请参见 [Function](./Function-Function)。

- `rlsPrincipal(String rlsPrincipal)`

    混合搜索执行时所用的 RLS 主体名称。对于发往启用了 RLS 的 Collection 的请求，除非设置了 `skipRls`，否则必须提供此名称。请参见 RowPolicyType。

- `skipRls(Boolean skipRls)`

    混合搜索是否显式绕过行级安全。该值默认为 `null`，即使用服务器默认值。

**返回类型：**

*SearchResp*

**返回：**

一个 **SearchResp** 对象，包含搜索结果、召回率、成本、扫描字节数、缓存命中率和聚合桶。请参见 [AggregationBucket](./Vector-AggregationBucket)。

- `getSearchResults()`（*List\<List\<SearchResult\>\>*）

    搜索结果，每个查询向量对应一个列表。每个 **SearchResult** 都具有以下 getter：

    - `getEntity()`（*Map&lt;String, Object&gt;*）

        结果的输出字段名称和值。

    - `getScore()`（*Float*）

        结果的相似度分数。

    - `getId()`（*Object*）

        结果的主键值。

    - `getPrimaryKey()`（*String*）

        主键字段的名称。

    - `getHighlightResults()`（*Map&lt;String, HighlightResult&gt;*）

        按字段名称键控的高亮结果。每个 **HighlightResult** 都具有 `getFieldName()`（*String*）、`getFragments()`（*List&lt;String&gt;*）和 `getScores()`（*List&lt;Float&gt;*）。

    - `getHighlightResult(String fieldName)`（*HighlightResult*）

        指定字段的高亮结果；如果不存在，则为 `null`。

    - `getElementOffset()`（*Long*）

        在 struct-array 元素查询中，匹配元素的偏移量；对于普通查询，则为 `null`。

- `getSessionTs()`（*long*）

    搜索所使用的会话时间戳。

- `getRecalls()`（*List\<Float\>*）

    搜索的召回率，每个查询向量对应一个。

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

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.common.ConsistencyLevel;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.AnnSearchReq;
import io.milvus.v2.service.vector.request.HybridSearchReq;
import io.milvus.v2.service.vector.request.FunctionScore;
import io.milvus.v2.service.vector.request.ranker.WeightedRanker;
import io.milvus.v2.service.vector.response.SearchResp;
import io.milvus.v2.service.vector.request.data.BaseVector;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.request.data.BinaryVec;
import io.milvus.v2.service.vector.request.data.SparseFloatVec;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.TreeMap;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with float, binary, and sparse vector fields
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("float_vector").dataType(DataType.FloatVector).dimension(4).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("binary_vector").dataType(DataType.BinaryVector).dimension(32).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("sparse_vector").dataType(DataType.SparseFloatVector).build());
List<IndexParam> indexParams = Arrays.asList(
        IndexParam.builder().fieldName("float_vector").metricType(IndexParam.MetricType.COSINE).build(),
        IndexParam.builder().fieldName("binary_vector").metricType(IndexParam.MetricType.HAMMING).build(),
        IndexParam.builder().fieldName("sparse_vector").metricType(IndexParam.MetricType.IP).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(indexParams)
        .build());

// 3. Insert a row and load the collection
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("float_vector", new Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
row.add("binary_vector", new Gson().toJsonTree(new int[]{1, 2, 3, 4}));
JsonObject sparse = new JsonObject();
sparse.addProperty("1", 0.2);
sparse.addProperty("2", 0.8);
row.add("sparse_vector", sparse);
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(row))
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

// 4. Build ANN search requests for the multiple vector fields
List<BaseVector> floatVectors = Collections.singletonList(new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
List<BaseVector> binaryVectors = Collections.singletonList(new BinaryVec(new byte[]{1, 2, 3, 4}));
List<BaseVector> sparseVectors = Collections.singletonList(new SparseFloatVec(new TreeMap<Long, Float>() {{
    put(1L, 0.2f);
}}));

List<AnnSearchReq> searchRequests = new ArrayList<>();
searchRequests.add(AnnSearchReq.builder()
        .vectorFieldName("float_vector")
        .vectors(floatVectors)
        .params("{\"nprobe\": 10}")
        .limit(10)
        .build());
searchRequests.add(AnnSearchReq.builder()
        .vectorFieldName("binary_vector")
        .vectors(binaryVectors)
        .limit(50)
        .build());
searchRequests.add(AnnSearchReq.builder()
        .vectorFieldName("sparse_vector")
        .vectors(sparseVectors)
        .limit(100)
        .build());

// 5. Hybrid search with WeightedRanker via FunctionScore
// Strong consistency ensures the newly inserted rows are visible to this hybridSearch.
SearchResp searchResp = client.hybridSearch(HybridSearchReq.builder()
        .collectionName("my_collection")
        .searchRequests(searchRequests)
        .functionScore(FunctionScore.builder()
                .addFunction(WeightedRanker.builder()
                        .weights(Arrays.asList(0.2f, 0.5f, 0.6f))
                .build()))
        .limit(5)
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());

List<List<SearchResp.SearchResult>> searchResults = searchResp.getSearchResults();
for (List<SearchResp.SearchResult> results : searchResults) {
    for (SearchResp.SearchResult result : results) {
        System.out.println(result);
    }
}
```
