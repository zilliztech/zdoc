---
title: "searchIteratorV2() | Java"
slug: /java/java/Vector-searchIteratorV2
sidebar_label: "searchIteratorV2()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会创建一个迭代器，供您遍历搜索结果。当搜索结果包含大量数据时，这一点尤其有用。 | Java"
type: docx
token: ZouQdklUsoSZEDxWkJvc90pvnmg
sidebar_position: 11
keywords: 
  - 向量 Database 对比
  - OpenAI 向量 Database
  - 自然语言处理 Database
  - 低成本向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - SearchIteratorV2()
  - javaV230
displayed_sidebar: javaSidebar

---

# searchIteratorV2()

此操作会创建一个迭代器，供您遍历搜索结果。当搜索结果包含大量数据时，这一点尤其有用。

```java
public SearchIteratorV2 searchIteratorV2(SearchIteratorReqV2 request)
```

## 请求语法\{#request-syntax}

```java
searchIteratorV2(SearchIteratorReqV2.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .clusterId(String clusterId)
    .partitionNames(List<String> partitionNames)
    .vectorFieldName(String vectorFieldName)
    .topK(int topK)
    .limit(long limit)
    .filter(String filter)
    .outputFields(List<String> outputFields)
    .vectors(List<BaseVector> vectors)
    .roundDecimal(int roundDecimal)
    .searchParams(Map<String, Object> searchParams)
    .consistencyLevel(ConsistencyLevel consistencyLevel)
    .ignoreGrowing(boolean ignoreGrowing)
    .timezone(String timezone)
    .groupByFieldName(String groupByFieldName)
    .batchSize(long batchSize)
    .filterTemplateValues(Map<String, Object> filterTemplateValues)
    .rlsPrincipal(String rlsPrincipal)
    .skipRls(Boolean skipRls)
    .build()
);
```

**构建器方法：**

- `databaseName(String databaseName)`

    Database 名称。如果未指定，则默认为当前 Database。

- `clusterId(String clusterId)`

    **已弃用。** 不再使用请求级集群路由。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `partitionNames(List<String> partitionNames)`

    目标 Partition 的名称列表。

- `vectorFieldName(String vectorFieldName)`

    要搜索的向量字段的名称。

- `metricType(IndexParam.MetricType metricType)`

    用于衡量向量相似度的度量类型。请参见 [MetricType](./Management-MetricType)。

- `topK(int topK)`

    **已弃用。** 请改用 `limit(long limit)`。

    要返回的排名靠前的结果数量。

- `limit(long limit)`

    要返回的最大结果数。

- `filter(String filter)`

    用于筛选结果的布尔表达式。

- `outputFields(List<String> outputFields)`

    要在输出中包含的字段名称列表。

- `vectors(List<BaseVector> vectors)`

    用于搜索的向量列表。

- `roundDecimal(int roundDecimal)`

    用于对距离/score 进行舍入的小数位数。

- `searchParams(Map<String, Object> searchParams)`

    以键值对形式表示的附加搜索参数。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    此操作的一致性级别。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `ignoreGrowing(boolean ignoreGrowing)`

    操作期间是否忽略正在增长的 Segment。

- `timezone(String timezone)`

    用于时间相关筛选的时区字符串。

- `groupByFieldName(String groupByFieldName)`

    用于对搜索结果进行分组的字段名称。

- `batchSize(long batchSize)`

    迭代器操作的批次大小。

- `externalFilterFunc(Function\<List\<SearchResp.SearchResult\>, List\<SearchResp.SearchResult\>\> externalFilterFunc)`

    检索后用于筛选搜索结果的函数。

- `filterTemplateValues(Map<String, Object> filterTemplateValues)`

    用于参数化过滤条件的模板变量值映射。

- `rlsPrincipal(String rlsPrincipal)`

    搜索迭代器执行时所用的 RLS 主体名称。对于发往启用了 RLS 的 Collection 的请求，除非设置了 `skipRls`，否则必须提供此名称。请参见 RowPolicyType。

- `skipRls(Boolean skipRls)`

    搜索迭代器是否显式绕过行级安全。该值默认为 `null`，即使用服务器默认值。

**返回：**

*SearchIteratorV2*

一个按批次迭代搜索结果的 **SearchIteratorV2** 对象。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.orm.iterator.SearchIteratorV2;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.ConsistencyLevel;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.SearchIteratorReqV2;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.response.SearchResp;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with a "userFace" vector field and a "userAge" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("userFace").dataType(DataType.FloatVector).dimension(4).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("userAge").dataType(DataType.Int64).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("userFace")
        .metricType(IndexParam.MetricType.L2)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Insert rows and load the collection
List<JsonObject> rows = new ArrayList<>();
for (long i = 1; i <= 5; i++) {
    JsonObject row = new JsonObject();
    row.addProperty("id", i);
    row.add("userFace", new Gson().toJsonTree(new float[]{i * 0.1f, i * 0.2f, i * 0.3f, i * 0.4f}));
    row.addProperty("userAge", 15L + i);
    rows.add(row);
}
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(rows)
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

// 4. Create a SearchIteratorV2 for paginated vector search.
// V2 is recommended over V1: 20-30% faster with better recall.
List<Float> queryVector = Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f);
SearchIteratorV2 searchIterator = client.searchIteratorV2(SearchIteratorReqV2.builder()
        .collectionName("my_collection")
        .outputFields(Arrays.asList("userAge"))
        .batchSize(50)
        .vectorFieldName("userFace")
        .vectors(Collections.singletonList(new FloatVec(queryVector)))
        .filter("userAge > 10 && userAge < 20")
        .searchParams(new HashMap<>())
        .limit(120)
        .metricType(IndexParam.MetricType.L2)
        // Strong consistency ensures the newly inserted rows are visible to this searchIteratorV2.
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());

// 5. Iterate through search results
int counter = 0;
while (true) {
    List<SearchResp.SearchResult> res = searchIterator.next();
    if (res.isEmpty()) {
        searchIterator.close();
        break;
    }
    for (SearchResp.SearchResult result : res) {
        System.out.println(result);
        counter++;
    }
}
System.out.printf("%d search results returned%n", counter);
```
