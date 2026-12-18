---
title: "delete() | Java"
slug: /java/java/Vector-delete
sidebar_label: "delete()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation deletes entities by their IDs or with a boolean expression. | Java"
type: docx
token: FrMNdXnZYo0oZ9xfs0xcjbVmn2c
sidebar_position: 1
keywords: 
  - Audio search
  - what is semantic search
  - Embedding model
  - image similarity search
  - zilliz
  - zilliz cloud
  - cloud
  - delete()
  - javaV230
displayed_sidebar: javaSidebar

---

# delete()

This operation deletes entities by their IDs or with a boolean expression.

```java
public DeleteResp delete(DeleteReq request)
```

## Request Syntax\{#request-syntax}

```java
delete(DeleteReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .partitionName(String partitionName)
    .filter(String filter)
    .ids(List<Object> ids)
    .filterTemplateValues(Map<String, Object> filterTemplateValues)
    .consistencyLevel(ConsistencyLevel consistencyLevel)
    .rlsPrincipal(String rlsPrincipal)
    .skipRls(Boolean skipRls)
    .build()
);
```

**BUILDER METHODS:**

- `databaseName(String databaseName)`

    The name of the database. Defaults to the current database if not specified.

- `collectionName(String collectionName)`

    The name of the target collection.

- `partitionName(String partitionName)`

    The name of the target partition.

- `filter(String filter)`

    A boolean expression to filter results.

- `ids(List<Object> ids)`

    A list of primary key values to identify specific entities. At least one of `filter` and `ids` must be set.

- `filterTemplateValues(Map<String, Object> filterTemplateValues)`

    A map of template variable values for parameterized filters.

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    The consistency level for the delete operation. Defaults to the server default when omitted. See [ConsistencyLevel](./Collections-ConsistencyLevel).

- `rlsPrincipal(String rlsPrincipal)`

    The name of the RLS principal the delete runs as. Required for requests against an RLS-enabled collection unless `skipRls` is set. See RowPolicyType.

- `skipRls(Boolean skipRls)`

    Whether the delete explicitly bypasses row-level security. Defaults to `null`, which uses the server default.

**RETURN TYPE:**

*DeleteResp*

**RETURNS:**

A **DeleteResp** object that contains the number of deleted entities and the operation cost.

- `getDeleteCnt()` (*long*)

    The number of entities deleted.

- `getPrimaryKeys()` (*List\<Object\>*)

    The primary keys of the deleted entities.

- `getCost()` (*Long*)

    The time cost of the delete operation, in milliseconds.

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.DeleteReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.response.DeleteResp;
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

// 3. Insert rows and load the collection
List<JsonObject> rows = new ArrayList<>();
for (long id = 0; id < 20; id++) {
    JsonObject row = new JsonObject();
    row.addProperty("id", id);
    row.add("vector", new Gson().toJsonTree(new float[]{id * 0.1f, id * 0.2f}));
    rows.add(row);
}
client.insert(InsertReq.builder()
        .collectionName("test")
        .data(rows)
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("test").build());

// 4. Delete entities with filter "id > 10"
DeleteReq deleteReq = DeleteReq.builder()
        .collectionName("test")
        .filter("id > 10")
        .build();
DeleteResp deleteResp = client.delete(deleteReq);
```
