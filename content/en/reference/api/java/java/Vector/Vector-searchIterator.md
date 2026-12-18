---
title: "searchIterator() | Java"
slug: /java/java/Vector-searchIterator
sidebar_label: "searchIterator()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation returns a search iterator to iterate search results. | Java"
type: docx
token: X7Ybdk6yRoVRPZxeHklct1i2n8c
sidebar_position: 8
keywords: 
  - llm eval
  - Sparse vs Dense
  - Dense vector
  - Hierarchical Navigable Small Worlds
  - zilliz
  - zilliz cloud
  - cloud
  - searchIterator()
  - javaV230
displayed_sidebar: javaSidebar

---

# searchIterator()

This method returns a search iterator to iterate search results.

```java
public SearchIterator searchIterator(SearchIteratorReq request)
```

## Request Syntax\{#request-syntax}

```java
searchIterator(SearchIteratorReq.builder()
searchIterator(SearchIteratorReq.builder()
    .collectionName(String collectionName)
    .partitionNames(List<String> partitionNames)
    .vectorFieldName(String vectorFieldName)
    .metricType(IndexParam.MetricType metricType)
    .topK(int topK)
    .limit(long limit)
    .expr(String expr)
    .outputFields(List<String> outputFields)
    .vectors(List<BaseVector> vectors)
    .roundDecimal(int roundDecimal)
    .params(String params)
    .consistencyLevel(ConsistencyLevel consistencyLevel)
    .ignoreGrowing(boolean ignoreGrowing)
    .groupByFieldName(String groupByFieldName)
    .batchSize(long batchSize)
    .rlsPrincipal(String rlsPrincipal)
    .skipRls(Boolean skipRls)
    .build()
);
```

**BUILDER METHODS:**

- `databaseName(String databaseName)`

    The name of the database. Defaults to the current database if not specified.

- `clusterId(String clusterId)`

    **Deprecated.** The ID of the cluster to query. Applies to global-cluster deployments.

- `collectionName(String collectionName)`

    The name of the target collection.

- `partitionNames(List<String> partitionNames)`

    A list of partition names to target.

- `vectorFieldName(String vectorFieldName)`

    The name of the vector field.

- `metricType(IndexParam.MetricType metricType)`

    The metric type used to measure vector similarity. See [MetricType](./Management-MetricType).

- `topK(int topK)`

    **Deprecated.** The number of top results to return.

- `limit(long limit)`

    The maximum number of results to return.

- `expr(String expr)`

    A boolean expression to filter results.

- `outputFields(List<String> outputFields)`

    A list of field names to include in the output.

- `vectors(List<BaseVector> vectors)`

    A list of vectors to search with.

- `roundDecimal(int roundDecimal)`

    The number of decimal places for distance/score rounding.

- `params(String params)`

    Additional search parameters as a JSON string.

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    The consistency level for the operation. See [ConsistencyLevel](./Collections-ConsistencyLevel).

- `ignoreGrowing(boolean ignoreGrowing)`

    Whether to ignore growing segments during the operation.

- `groupByFieldName(String groupByFieldName)`

    The field name to group search results by.

- `batchSize(long batchSize)`

    The batch size for iterator operations.

- `rlsPrincipal(String rlsPrincipal)`

    The name of the RLS principal the search iterator runs as. Required for requests against an RLS-enabled collection unless `skipRls` is set. See RowPolicyType.

- `skipRls(Boolean skipRls)`

    Whether the search iterator explicitly bypasses row-level security. Defaults to `null`, which uses the server default.

**RETURNS:**

*SearchIterator*

A **SearchIterator** object that iterates over the search results in batches.

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```java
import io.milvus.orm.iterator.SearchIterator;
import io.milvus.response.QueryResultsWrapper;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.ConsistencyLevel;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.SearchIteratorReq;
import io.milvus.v2.service.vector.request.data.FloatVec;
import com.google.common.collect.Lists;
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

// 2. Create a collection with an "id" field and a "vector" field with dimension 2
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.L2)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Insert rows and load the collection
List<JsonObject> rows = new ArrayList<>();
for (long i = 0; i < 200; i++) {
    JsonObject row = new JsonObject();
    row.addProperty("id", i);
    row.add("vector", new Gson().toJsonTree(new float[]{i * 0.01f, i * 0.02f}));
    rows.add(row);
}
client.insert(InsertReq.builder()
        .collectionName("test")
        .data(rows)
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("test").build());

// 4. Iterator search
List<Float> vector = Arrays.asList(0.1f, 0.2f);
SearchIterator searchIterator = client.searchIterator(SearchIteratorReq.builder()
// Strong consistency ensures the newly inserted rows are visible to this iterator.
        .collectionName("test")
        .outputFields(Lists.newArrayList("vector"))
        .batchSize(50L)
        .vectorFieldName("vector")
        .vectors(Collections.singletonList(new FloatVec(vector)))
        .expr("id > 100")
        .params("{\"range_filter\": 15.0, \"radius\": 20.0}")
        .topK(300)
        .metricType(IndexParam.MetricType.L2)
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());

System.out.println("SearchIteratorV1 results:");
while (true) {
    List<QueryResultsWrapper.RowRecord> res = searchIterator.next();
    if (res.isEmpty()) {
        System.out.println("Search iteration finished, close");
        searchIterator.close();
        break;
    }

    for (QueryResultsWrapper.RowRecord record : res) {
        System.out.println(record);
    }
}
```
