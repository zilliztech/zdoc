---
title: "get() | Java"
slug: /java/java/Vector-get
sidebar_label: "get()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作按其 ID 获取特定 Entity。 | Java"
type: docx
token: Xl3QdxmFxo3MNCxWlrxc9jFbnFc
sidebar_position: 2
keywords: 
  - LLM 作为评审器
  - 混合向量搜索
  - 视频去重
  - 视频相似度搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - get()
  - javaV230
displayed_sidebar: javaSidebar

---

# get()

此操作按其 ID 获取特定 Entity。

```java
public GetResp get(GetReq request)
```

## 请求语法\{#request-syntax}

```java
get(GetReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .clusterId(String clusterId)
    .partitionName(String partitionName)
    .partitionNames(List<String> partitionNames)
    .ids(List<Object> ids)
    .outputFields(List<String> outputFields)
    .consistencyLevel(ConsistencyLevel consistencyLevel)
    .queryParams(Map<String, Object> queryParams)
    .rlsPrincipal(String rlsPrincipal)
    .skipRls(Boolean skipRls)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    目标 Collection 所属 Database 的名称。

- `collectionName(String collectionName)`

    现有 Collection 的名称。

- `clusterId(String clusterId)`

    **已弃用。** 要查询的集群 ID。适用于全局集群部署。

- `partitionName(String partitionName)`

    Partition 的名称。

- `partitionNames(List<String> partitionNames)`

    要查询的 Partition 名称列表。

- `ids(List<Object> ids)`

    特定 Entity ID 或 Entity ID 列表。

- `outputFields(List<String> outputFields)`

    要包含在查询结果中的字段名称列表。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    get 操作的一致性级别。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `queryParams(Map<String, Object> queryParams)`

    底层查询的附加参数，例如 `timezone` 或 `time_fields`。确保每个值都能通过 `String.valueOf()` 转换为字符串。例如：`{"timezone": "America/Chicago"}`。

- `rlsPrincipal(String rlsPrincipal)`

    get 执行时所用的 RLS 主体名称。对于发往启用了 RLS 的 Collection 的请求，除非设置了 `skipRls`，否则必须提供此名称。请参见 RowPolicyType。

- `skipRls(Boolean skipRls)`

    get 是否显式绕过行级安全。该值默认为 `null`，即使用服务器默认值。

**返回类型：**

*GetResp*

**返回：**

一个 **GetResp** 对象，表示一个或多个查询到的 Entity，并在可用时包含操作成本（`getCost()`）和扫描字节指标（`getScannedRemoteBytes()`、`getScannedTotalBytes()` 和 `getCacheHitRatio()`）。

- `getQueryResults()` (*List\<QueryResult\>*)

    查询结果行。每个 **QueryResult** 都具有以下 getter：

    - `getEntity()` (*Map&lt;String, Object&gt;*)

        该行的输出字段名称和值。

    - `getElementOffset()` (*Long*)

        在元素级查询中，为 struct-array 字段内匹配元素的索引；在普通查询中，则为 `null`。

- `getSessionTs()` (*long*)

    操作使用的会话时间戳。

- `getCost()` (*Long*)

    操作的时间成本，以毫秒为单位。

- `getScannedRemoteBytes()` (*Long*)

    从远程存储扫描的字节数。

- `getScannedTotalBytes()` (*Long*)

    操作期间扫描的总字节数。

- `getCacheHitRatio()` (*Float*)

    操作的缓存命中率。

- `getGetResults()` (*List\<QueryResult\>*)

    **已弃用。** 请改用 `getQueryResults()`。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.ConsistencyLevel;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.DropCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.GetReq;
import io.milvus.v2.service.vector.response.GetResp;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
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

// 3. Insert a row
JsonObject row = new JsonObject();
row.addProperty("id", 0L);
row.add("vector", new Gson().toJsonTree(new float[]{1.0f, 2.0f}));
client.insert(InsertReq.builder()
        .collectionName("test")
        .data(Collections.singletonList(row))
        .build());

// 4. Load the collection
client.loadCollection(LoadCollectionReq.builder().collectionName("test").build());

// 5. Get entity with id 0
GetReq getReq = GetReq.builder()
        .collectionName("test")
        .ids(Collections.singletonList(0L))
        // Strong consistency ensures the freshly inserted row is visible to this get
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build();
GetResp getResp = client.get(getReq);
```
