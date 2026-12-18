---
title: "getAsync() | Java"
slug: /java/java/Vector-getAsync
sidebar_label: "getAsync()"
beta: false
added_since: v3.0.7
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会按其 ID 异步获取特定 Entity，并返回一个 future。 | Java"
type: docx
token: BvuWd2mJUotj3kxXhbqczE9Zn3U
sidebar_position: 13
keywords: 
  - 向量存储
  - 开源向量 Database
  - 向量索引
  - 向量 Database 开源
  - Zilliz
  - Zilliz Cloud
  - 云
  - getAsync()
  - javaV230
displayed_sidebar: javaSidebar

---

# getAsync()

按其 ID 异步获取特定 Entity，并返回一个 future。

```java
public CompletableFuture<GetResp> getAsync(GetReq request)
```

此方法使用与 `get()` 相同的请求参数，但会立即返回 `CompletableFuture<GetResp>`。使用返回的 future 来处理结果，或在操作失败时处理异常完成。

## 请求语法\{#request-syntax}

```java
CompletableFuture<GetResp> future = client.getAsync(GetReq.builder()
    .collectionName(String collectionName)
    .ids(List<Object> ids)
    .build());
```

有关 `GetReq` 构建器方法的完整列表，请参见 [get()](./Vector-get)。

**返回类型：**

*CompletableFuture\<GetResp\>*

**返回：**

一个由 **GetResp** 对象完成的 future，该对象表示一个或多个查询到的 Entity；如果操作失败，该 future 则会以异常状态完成。**GetResp** 对象提供以下 getter：

- `getQueryResults()`（*List\<QueryResult\>*）

    查询结果行。每个 **QueryResult** 都具有以下 getter：

    - `getEntity()`（*Map&lt;String, Object&gt;*）

        该行的输出字段名称和值。

    - `getElementOffset()`（*Long*）

        在元素级查询中，为 struct-array 字段内匹配元素的索引；在普通查询中，则为 `null`。

- `getSessionTs()`（*long*）

    操作使用的会话时间戳。

- `getCost()`（*Long*）

    操作的时间成本，以毫秒为单位。

- `getScannedRemoteBytes()`（*Long*）

    从远程存储扫描的字节数。

- `getScannedTotalBytes()`（*Long*）

    操作期间扫描的总字节数。

- `getCacheHitRatio()`（*Float*）

    操作的缓存命中率。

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
import io.milvus.v2.service.vector.request.GetReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.response.GetResp;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.Collections;
import java.util.concurrent.CompletableFuture;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// Create a collection with an "id" field and a "vector" field with dimension 2
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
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

// Insert a row
JsonObject row = new JsonObject();
row.addProperty("id", 0L);
row.add("vector", new Gson().toJsonTree(new float[]{1.0f, 2.0f}));
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(row))
        .build());

// Load the collection
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

CompletableFuture<GetResp> future = client.getAsync(GetReq.builder()
        .collectionName("my_collection")
        .ids(Collections.singletonList(0L))
        .build());
GetResp response = future.get();
```
