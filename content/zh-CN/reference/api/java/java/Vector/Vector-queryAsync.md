---
title: "queryAsync() | Java"
slug: /java/java/Vector-queryAsync
sidebar_label: "queryAsync()"
beta: false
added_since: v3.0.7
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会异步查询 Collection 中的 Entity，并返回一个 future。 | Java"
type: docx
token: PWzJdbh5ZoT8K7xo1j4cbvNsnWe
sidebar_position: 16
keywords: 
  - 上下文窗口
  - 自然语言搜索
  - 相似度搜索
  - 多模态 RAG
  - Zilliz
  - Zilliz Cloud
  - 云
  - queryAsync()
  - javaV230
displayed_sidebar: javaSidebar

---

# queryAsync()

异步查询 Collection 中的 Entity，并返回一个 future。

```java
public CompletableFuture<QueryResp> queryAsync(QueryReq request)
```

此方法使用与 `query()` 相同的请求参数，但会立即返回 `CompletableFuture<QueryResp>`。使用返回的 future 来处理结果，或在操作失败时处理异常完成。

## 请求语法\{#request-syntax}

```java
CompletableFuture<QueryResp> future = client.queryAsync(QueryReq.builder()
    .collectionName(String collectionName)
    .filter(String filter)
    .outputFields(List<String> outputFields)
    .build());
```

有关 `QueryReq` 构建器方法的完整列表，请参见 [query()](./Vector-query)。

**返回类型：**

*CompletableFuture\<QueryResp\>*

**返回：**

一个由 **QueryResp** 对象完成的 future，该对象包含查询结果行和执行指标；如果操作失败，该 future 则会以异常状态完成。**QueryResp** 对象提供以下 getter：

- `getQueryResults()`（*List\<QueryResult\>*）

    查询结果行。每个 **QueryResult** 都具有以下 getter：

    - `getEntity()`（*Map&lt;String, Object&gt;*）

        该行的输出字段名称和值。

    - `getElementOffset()`（*Long*）

        在元素级查询中，为 struct-array 字段内匹配元素的索引；在普通查询中，则为 `null`。

- `getSessionTs()`（*long*）

    查询使用的会话时间戳。

- `getCost()`（*Long*）

    查询操作的时间成本，以毫秒为单位。

- `getScannedRemoteBytes()`（*Long*）

    从远程存储扫描的字节数。

- `getScannedTotalBytes()`（*Long*）

    查询期间扫描的总字节数。

- `getCacheHitRatio()`（*Float*）

    查询的缓存命中率。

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
import io.milvus.v2.service.vector.request.QueryReq;
import io.milvus.v2.service.vector.response.QueryResp;
import io.milvus.v2.common.ConsistencyLevel;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.CompletableFuture;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// Create a collection with "id", "vector", "name", and "age" fields
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("name").dataType(DataType.VarChar).maxLength(128).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("age").dataType(DataType.Int64).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Arrays.asList(indexParam))
        .build());

// Insert rows
List<JsonObject> rows = new ArrayList<>();
for (long id = 0; id < 3; id++) {
    JsonObject row = new JsonObject();
    row.addProperty("id", id);
    row.add("vector", new Gson().toJsonTree(new float[]{id * 0.1f, id * 0.2f}));
    row.addProperty("name", "name_" + id);
    row.addProperty("age", 20L + id);
    rows.add(row);
}
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(rows)
        .build());

// Load the collection
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

// Strong consistency ensures the newly inserted rows are visible to this query.
CompletableFuture<QueryResp> future = client.queryAsync(QueryReq.builder()
        .collectionName("my_collection")
        .filter("age > 20")
        .outputFields(Arrays.asList("name", "age"))
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());
QueryResp response = future.get();
```
