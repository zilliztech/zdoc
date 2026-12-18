---
title: "queryIterator() | Java"
slug: /java/java/Vector-queryIterator
sidebar_label: "queryIterator()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作返回用于遍历数据的查询迭代器。 | Java"
type: docx
token: HnxQdhvGQotpwfxgo4pcviKNn4g
sidebar_position: 6
keywords: 
  - 什么是向量数据库
  - 向量数据库对比
  - Faiss
  - 视频搜索
  - zilliz
  - zilliz cloud
  - 云
  - queryIterator()
  - javaV230
displayed_sidebar: javaSidebar

---

# queryIterator()

此方法返回用于遍历数据的查询迭代器。

```java
public QueryIterator queryIterator(QueryIteratorReq request)
```

## 请求语法\{#request-syntax}

```java
queryIterator(QueryIteratorReq.builder()
queryIterator(QueryIteratorReq.builder()
    .collectionName(String collectionName)
    .partitionNames(List<String> partitionNames)
    .outputFields(List<String> outputFields)
    .expr(String expr)
    .consistencyLevel(ConsistencyLevel consistencyLevel)
    .offset(long offset)
    .limit(long limit)
    .ignoreGrowing(boolean ignoreGrowing)
    .timezone(String timezone)
    .batchSize(long batchSize)
    .reduceStopForBest(boolean reduceStopForBest)
    .cursor(QueryIteratorCursor cursor)
    .filterTemplateValues(Map<String, Object> filterTemplateValues)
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

    目标 Partition 的名称列表。

- `outputFields(List<String> outputFields)`

    要在输出中包含的字段名称列表。

- `expr(String expr)`

    用于筛选结果的布尔表达式。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    此操作的一致性级别。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `offset(long offset)`

    返回前要跳过的结果数。

- `limit(long limit)`

    要返回的最大结果数。

- `ignoreGrowing(boolean ignoreGrowing)`

    操作期间是否忽略正在增长的 Segment。

- `timezone(String timezone)`

    用于时间相关筛选的时区字符串。

- `batchSize(long batchSize)`

    迭代器操作的批次大小。

- `reduceStopForBest(boolean reduceStopForBest)`

    当找到最佳结果时是否停止迭代。

- `cursor(QueryIteratorCursor cursor)`

    先前捕获的游标，用于恢复分页。设置后，迭代器将从该游标的会话时间戳和位置继续，而不是从头开始；在这种情况下，将忽略 `offset()`。

- `filterTemplateValues(Map<String, Object> filterTemplateValues)`

    用于参数化过滤条件的模板变量值映射。

- `rlsPrincipal(String rlsPrincipal)`

    查询迭代器执行时所用的 RLS 主体名称。对于发往启用了 RLS 的 Collection 的请求，除非设置了 `skipRls`，否则必须提供此名称。请参见 RowPolicyType。

- `skipRls(Boolean skipRls)`

    查询迭代器是否显式绕过行级安全。该值默认为 `null`，即使用服务器默认值。

**返回：**

*QueryIterator*

一个按批次迭代查询结果的 **QueryIterator** 对象。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作期间发生任何错误时，将引发此异常。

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
import io.milvus.v2.service.vector.request.QueryIteratorReq;
import io.milvus.orm.iterator.QueryIterator;
import io.milvus.response.QueryResultsWrapper;
import com.google.gson.Gson;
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

// 2. Create a collection with "id", "userID", and "userAge" fields
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("userID").dataType(DataType.Int64).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("userAge").dataType(DataType.Int64).build());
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

// 3. Insert rows and load the collection
List<JsonObject> rows = new ArrayList<>();
for (long i = 1; i <= 5; i++) {
    JsonObject row = new JsonObject();
    row.addProperty("id", i);
    row.addProperty("userID", i * 100L);
    row.addProperty("userAge", 20L + i);
    row.add("vector", new Gson().toJsonTree(new float[]{i * 0.1f, i * 0.2f}));
    rows.add(row);
}
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(rows)
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

// 4. Create a query iterator to retrieve results in batches
QueryIterator queryIterator = client.queryIterator(QueryIteratorReq.builder()
// Strong consistency ensures the newly inserted rows are visible to this iterator.
        .collectionName("my_collection")
        .expr("userID < 3000")
        .outputFields(Arrays.asList("userID", "userAge"))
        .batchSize(100)
        .offset(0)
        .limit(10000)
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());

// 5. Iterate through all results
int counter = 0;
while (true) {
    List<QueryResultsWrapper.RowRecord> res = queryIterator.next();
    if (res.isEmpty()) {
        queryIterator.close();
        break;
    }
    for (QueryResultsWrapper.RowRecord record : res) {
        System.out.println(record);
        counter++;
    }
}
System.out.printf("%d query results returned%n", counter);
```
