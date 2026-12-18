---
title: "query() | Java"
slug: /java/java/Vector-query
sidebar_label: "query()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作按主键或过滤器查询 Entity，并可通过 `orderByFields` 选择排序方式。 | Java"
type: docx
token: U7eQdBzB0opJOXxRUcncnRDInSf
sidebar_position: 5
keywords: 
  - Chroma 向量 Database
  - NLP 搜索
  - LLM 幻觉
  - 多模态搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - query()
  - javaV230
displayed_sidebar: javaSidebar

---

# query()

此操作按主键或过滤器查询 Entity，并可通过 `orderByFields` 选择排序方式。

```java
public QueryResp query(QueryReq request)
```

## 请求语法\{#request-syntax}

```java
// include-start milvus
QueryReq.builder()
    .databaseName(databaseName)
    .collectionName(collectionName)
    .partitionNames(partitionNames)
    .outputFields(outputFields)
    .ids(ids)
    .filter(filter)
    .consistencyLevel(consistencyLevel)
    .offset(offset)
    .limit(limit)
    .ignoreGrowing(ignoreGrowing)
    .timezone(timezone)
    .orderByFields(orderByFields)
    .queryParams(queryParams)
    .filterTemplateValues(filterTemplateValues)
    .groupByFields(groupByFields)
    .rlsPrincipal(rlsPrincipal)
    .skipRls(skipRls)
    .build();
// include-end
// include-start zilliz
QueryReq.builder()
    .databaseName(databaseName)
    .collectionName(collectionName)
    .clusterId(clusterId)
    .partitionNames(partitionNames)
    .outputFields(outputFields)
    .ids(ids)
    .filter(filter)
    .consistencyLevel(consistencyLevel)
    .offset(offset)
    .limit(limit)
    .ignoreGrowing(ignoreGrowing)
    .timezone(timezone)
    .orderByFields(orderByFields)
    .queryParams(queryParams)
    .filterTemplateValues(filterTemplateValues)
    .groupByFields(groupByFields)
    .rlsPrincipal(rlsPrincipal)
    .skipRls(skipRls)
    .build();
// include-end
```

**构建器方法：**

- `databaseName(String databaseName)`

    Database 的名称。省略时，该值默认为当前 Database。

- `clusterId(String clusterId)`

    **已弃用。** 要查询的集群 ID。适用于全局集群部署。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `partitionNames(List<String> partitionNames)`

    要查询的 Partition。

- `outputFields(List<String> outputFields)`

    要在每个返回行中包含的字段。

- `ids(List<Object> ids)`

    要查询的主键值。

- `filter(String filter)`

    一个标量过滤表达式。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    查询的一致性级别。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `offset(long offset)`

    要跳过的匹配行数。

- `limit(long limit)`

    要返回的最大行数。

- `ignoreGrowing(boolean ignoreGrowing)`

    是否忽略正在增长的 Segment。

- `timezone(String timezone)`

    用于解释时间表达式的时区。

- `orderByFields(List<OrderByField> orderByFields)`

    用于对匹配行进行排序的标量字段和方向。

- `queryParams(Map<String, Object> queryParams)`

    其他查询参数。

- `filterTemplateValues(Map<String, Object> filterTemplateValues)`

    用于替换过滤表达式中占位符的值。

- `groupByFields(List<String> groupByFields)`

    用于对查询结果分组的标量字段。设置后，查询会针对指定字段值的每个唯一组合返回一行，并且 `outputFields` 中的任何聚合表达式（`count(*)`、`count(<f>)`、`min(<f>)`、`max(<f>)`、`sum(<f>)` 和 `avg(<f>)`）都会按组计算。支持的分组键字段类型为 Int8、Int16、Int32、Int64、VarChar 和 Timestamptz；按 Float、Double、向量、JSON 或 Array 字段分组会返回错误。

- `rlsPrincipal(String rlsPrincipal)`

    query 执行时所用的 RLS 主体名称。对于发往启用了 RLS 的 Collection 的请求，除非设置了 `skipRls`，否则必须提供此名称。请参见 RowPolicyType。

- `skipRls(Boolean skipRls)`

    query 是否显式绕过行级安全。该值默认为 `null`，即使用服务器默认值。

**返回类型：**

*QueryResp*

**返回：**

一个 **QueryResp** 对象，包含查询行（如果提供了 `orderByFields`，则按该参数排序）以及执行指标。

- `getQueryResults()` （*List\<QueryResult\>*）

    查询结果行。每个 **QueryResult** 都具有以下 getter：

    - `getEntity()` （*Map&lt;String, Object&gt;*）

        该行的输出字段名称和值。

    - `getElementOffset()` （*Long*）

        在元素级查询中，为 struct-array 字段内匹配元素的索引；在普通查询中，则为 `null`。

- `getSessionTs()` （*long*）

    查询使用的会话时间戳。

- `getCost()` （*Long*）

    查询操作的时间成本，以毫秒为单位。

- `getScannedRemoteBytes()` （*Long*）

    从远程存储扫描的字节数。

- `getScannedTotalBytes()` （*Long*）

    查询期间扫描的总字节数。

- `getCacheHitRatio()` （*Float*）

    查询的缓存命中率。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当请求验证、传输或服务器执行失败时引发。请检查异常消息以获取确切的失败原因。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.DropCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.QueryReq;
import io.milvus.v2.service.vector.response.QueryResp;
import io.milvus.v2.common.ConsistencyLevel;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field and a "vector" field with dimension 2
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Insert data
List<JsonObject> rows = new ArrayList<>();
for (long id = 0; id < 10; id++) {
    JsonObject row = new JsonObject();
    row.addProperty("id", id);
    row.add("vector", new Gson().toJsonTree(new float[]{id * 0.1f, id * 0.2f}));
    rows.add(row);
}
client.insert(InsertReq.builder()
        .collectionName("test")
        .data(rows)
        .build());

// 4. Load the collection
client.loadCollection(LoadCollectionReq.builder().collectionName("test").build());

// Strong consistency ensures the newly inserted rows are visible to this query.
// 5. Query by filter "id < 10"
QueryReq queryReq = QueryReq.builder()
        .collectionName("test")
        .filter("id < 10")
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build();
QueryResp queryResp = client.query(queryReq);
for (QueryResp.QueryResult result : queryResp.getQueryResults()) {
    System.out.println(result.getEntity());
}
```
