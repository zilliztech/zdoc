---
title: "search() | Java"
slug: /java/java/Vector-search
sidebar_label: "search()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作执行向量搜索，并支持可选的结果排序、聚合请求和聚合桶，以及执行指标。 | Java"
type: docx
token: ANw4d8gGEo46B4xxde3cC0xqndf
sidebar_position: 7
keywords: 
  - 词法搜索
  - 最近邻搜索
  - Agentic RAG
  - RAG LLM 架构
  - Zilliz
  - Zilliz Cloud
  - 云
  - search()
  - javaV230
displayed_sidebar: javaSidebar

---

# search()

执行向量搜索，并支持可选的结果排序、聚合请求和聚合桶，以及执行指标。

```java
public SearchResp search(SearchReq request)
```

## 请求语法\{#request-syntax}

```java
// include-start milvus
SearchReq.builder()
    .databaseName(databaseName)
    .collectionName(collectionName)
    .partitionNames(partitionNames)
    .annsField(annsField)
    .topK(topK)
    .filter(filter)
    .outputFields(outputFields)
    .data(data)
    .ids(ids)
    .offset(offset)
    .limit(limit)
    .roundDecimal(roundDecimal)
    .searchParams(searchParams)
    .guaranteeTimestamp(guaranteeTimestamp)
    .gracefulTime(gracefulTime)
    .consistencyLevel(consistencyLevel)
    .ignoreGrowing(ignoreGrowing)
    .timezone(timezone)
    .orderByFields(orderByFields)
    .groupByFieldName(groupByFieldName)
    .groupSize(groupSize)
    .strictGroupSize(strictGroupSize)
    .functionScore(functionScore)
    .functionChains(functionChains)
    .filterTemplateValues(filterTemplateValues)
    .highlighter(highlighter)
    .searchAggregation(searchAggregation)
    .rlsPrincipal(rlsPrincipal)
    .skipRls(skipRls)
    .build();
// include-end
// include-start zilliz
SearchReq.builder()
    .databaseName(databaseName)
    .collectionName(collectionName)
    .clusterId(clusterId)
    .partitionNames(partitionNames)
    .annsField(annsField)
    .topK(topK)
    .filter(filter)
    .outputFields(outputFields)
    .data(data)
    .ids(ids)
    .offset(offset)
    .limit(limit)
    .roundDecimal(roundDecimal)
    .searchParams(searchParams)
    .guaranteeTimestamp(guaranteeTimestamp)
    .gracefulTime(gracefulTime)
    .consistencyLevel(consistencyLevel)
    .ignoreGrowing(ignoreGrowing)
    .timezone(timezone)
    .orderByFields(orderByFields)
    .groupByFieldName(groupByFieldName)
    .groupSize(groupSize)
    .strictGroupSize(strictGroupSize)
    .functionScore(functionScore)
    .functionChains(functionChains)
    .filterTemplateValues(filterTemplateValues)
    .highlighter(highlighter)
    .searchAggregation(searchAggregation)
    .rlsPrincipal(rlsPrincipal)
    .skipRls(skipRls)
    .build();
// include-end
```

**构建器方法：**

- `databaseName(String databaseName)`

    Database 的名称。省略时，该值默认为当前 Database。

- `clusterId(String clusterId)`

    **已弃用。** 要搜索的集群 ID。适用于全局集群部署。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `partitionNames(List<String> partitionNames)`

    要搜索的 Partition。

- `annsField(String annsField)`

    用于近似最近邻搜索的向量字段。

- `metricType(IndexParam.MetricType metricType)`

    用于度量向量相似度的度量类型。请参见 [MetricType](./Management-MetricType)。

- `topK(int topK)`

    **已弃用。** 从服务器请求的最近候选数量。

- `filter(String filter)`

    标量过滤表达式。

- `outputFields(List<String> outputFields)`

    每条匹配结果中包含的 Entity 字段。

- `data(List<BaseVector> data)`

    查询向量。请勿与 ids 一起使用。

- `ids(List<Object> ids)`

    以存储的向量作为查询向量的主键。请勿与 data 一起使用。

- `offset(long offset)`

    要跳过的匹配结果数量。

- `limit(long limit)`

    每个查询返回的最大匹配结果数量。

- `roundDecimal(int roundDecimal)`

    用于对分数进行舍入的小数位数。

- `searchParams(Map<String, Object> searchParams)`

    特定于索引的搜索参数。

- `guaranteeTimestamp(long guaranteeTimestamp)`

    已弃用的保证时间戳。

- `gracefulTime(Long gracefulTime)`

    已弃用的一致性宽限窗口。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    搜索的一致性级别。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `ignoreGrowing(boolean ignoreGrowing)`

    是否忽略正在增长的 Segment。

- `timezone(String timezone)`

    用于解释时间表达式的时区。

- `orderByFields(List<OrderByField> orderByFields)`

    用于对搜索结果排序的标量字段和方向。

- `groupByFieldName(String groupByFieldName)`

    用于对匹配的 Entity 进行分组的字段。

- `groupSize(Integer groupSize)`

    每组返回的最大 Entity 数量。

- `strictGroupSize(Boolean strictGroupSize)`

    每个返回的组是否必须包含 groupSize 个 Entity。

- `functionScore(FunctionScore functionScore)`

    应用于搜索结果的评分函数。请参见 [FunctionScore](./FunctionScore-FunctionScore)。

- `ranker(CreateCollectionReq.Function ranker)`

    应用于搜索结果的单个重排函数。请勿与 `functionScore()` 或 `functionChains()` 一起使用。请参见 [Function](./Function-Function)。

- `functionChains(List<FunctionChain> functionChains)`

    用于后处理搜索结果的函数链。函数链与重排（`ranker()`/`functionScore()`）不能一起使用。请参见 [FunctionChain](./FunctionChain-FunctionChain)。

- `addFunctionChain(FunctionChain functionChain)`

    向搜索请求追加一个函数链。函数链与重排（`ranker()`/`functionScore()`）不能一起使用。请参见 [FunctionChain](./FunctionChain-FunctionChain)。

- `filterTemplateValues(Map<String, Object> filterTemplateValues)`

    用于替换过滤表达式中占位符的值。

- `highlighter(Highlighter highlighter)`

    返回字段的文本高亮配置。请参见 [Highlighter](./Highlighter-Highlighter)。

- `searchAggregation(SearchAggregation searchAggregation)`

    聚合字段、指标、排序、top hits 和嵌套聚合配置。请参见 [SearchAggregation](./Vector-SearchAggregation)。

- `rlsPrincipal(String rlsPrincipal)`

    搜索执行时所用的 RLS 主体名称。对于发往启用了 RLS 的 Collection 的请求，除非设置了 `skipRls`，否则必须提供此名称。请参见 RowPolicyType。

- `skipRls(Boolean skipRls)`

    搜索是否显式绕过行级安全。该值默认为 `null`，即使用服务器默认值。

**返回类型：**

*SearchResp*

**返回：**

一个 **SearchResp** 对象，包含搜索结果、召回率、成本、扫描字节数、缓存命中率和聚合桶。请参见 [AggregationBucket](./Vector-AggregationBucket)。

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

    当请求验证、传输或服务器执行失败时引发。请检查异常消息以获取确切的失败原因。

## 示例\{#example}

```java
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.FunctionScore;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import io.milvus.v2.service.vector.request.ranker.DecayRanker;
import io.milvus.v2.service.vector.response.SearchResp;
import io.milvus.v2.common.ConsistencyLevel;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with a "text" field, a BM25 output field "sparse_vector",
// and "birth_year"/"lifespan" fields used for reranking
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("text").dataType(DataType.VarChar).maxLength(512).enableAnalyzer(Boolean.TRUE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("sparse_vector").dataType(DataType.SparseFloatVector).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("birth_year").dataType(DataType.Int64).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("lifespan").dataType(DataType.Int64).build());
collectionSchema.addFunction(CreateCollectionReq.Function.builder()
        .functionType(FunctionType.BM25)
        .name("text_bm25")
        .inputFieldNames(Collections.singletonList("text"))
        .outputFieldNames(Collections.singletonList("sparse_vector"))
        .build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("sparse_vector")
        .metricType(IndexParam.MetricType.BM25)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Insert rows and load the collection
List<JsonObject> rows = new ArrayList<>();
JsonObject row1 = new JsonObject();
row1.addProperty("id", 1L);
row1.addProperty("text", "Albert Darwin was born in 1809 and died in 1882");
row1.addProperty("birth_year", 1809L);
row1.addProperty("lifespan", 73L);
rows.add(row1);
JsonObject row2 = new JsonObject();
row2.addProperty("id", 2L);
row2.addProperty("text", "Artificial intelligence was founded as an academic discipline in 1956");
row2.addProperty("birth_year", 1956L);
row2.addProperty("lifespan", 0L);
rows.add(row2);
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(rows)
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

// 4. Build a DecayRanker to rerank results by field value proximity
DecayRanker decay = DecayRanker.builder()
        .name("birth_year_decay")
        .inputFieldNames(Collections.singletonList("birth_year"))
        .function("linear")
        .origin(1900)
        .scale(50)
        .offset(0)
        .decay(0.1)
        .build();

// Strong consistency ensures the newly inserted rows are visible to this search.
// 5. Search with FunctionScore for reranking
SearchResp searchResp = client.search(SearchReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(new EmbeddedText("Albert Darwin")))
        .limit(100)
        .outputFields(Arrays.asList("birth_year", "lifespan"))
        .functionScore(FunctionScore.builder()
        .addFunction(decay)
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build())
        .build());

List<List<SearchResp.SearchResult>> searchResults = searchResp.getSearchResults();
for (List<SearchResp.SearchResult> results : searchResults) {
    for (SearchResp.SearchResult result : results) {
        System.out.println(result);
    }
}
```
