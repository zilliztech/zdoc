---
title: "upsert() | Java"
slug: /java/java/Vector-upsert
sidebar_label: "upsert()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会将行 upsert 到 Collection 中。部分更新可以应用字段操作，且每一行都会根据 Collection Schema 进行验证。 | Java"
type: docx
token: I7UWdVnAJobbSSxSPdHc024unMe
sidebar_position: 9
keywords: 
  - 向量索引
  - 开源向量 Database
  - 开源向量 Database
  - 向量 Database 示例
  - Zilliz
  - Zilliz Cloud
  - 云
  - upsert()
  - javaV230
displayed_sidebar: javaSidebar

---

# upsert()

此操作会将行 upsert 到 Collection 中。部分更新可以应用字段操作，且每一行都会根据 Collection Schema 进行验证。

```java
public UpsertResp upsert(UpsertReq request)
```

## 请求语法\{#request-syntax}

```java
UpsertReq.builder()
    .data(data)
    .databaseName(databaseName)
    .collectionName(collectionName)
    .partitionName(partitionName)
    .partialUpdate(partialUpdate)
    .fieldOps(fieldOps)
    .rlsPrincipal(rlsPrincipal)
    .skipRls(skipRls)
    .build();
```

**构建器方法：**

- `data(List<JsonObject> data)`

    要插入或更新的行。每个部分更新的行都必须包含其主键。

- `databaseName(String databaseName)`

    Database 的名称。如果未指定，则默认为当前 Database。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `partitionName(String partitionName)`

    目标 Partition 的名称。

- `partialUpdate(boolean partialUpdate)`

    省略的非主键字段是否应保持不变。

- `fieldOps(List<FieldPartialUpdateOp> fieldOps)`

    字段级操作。`ARRAY_APPEND` 和 `ARRAY_REMOVE` 隐含部分更新语义。每个 **FieldPartialUpdateOp** 都具有以下构建器方法：

    - `fieldName(String fieldName)`

        要更新的字段名称。

    - `opType(OpType opType)`

        要应用的操作。**OpType** 的值为 `REPLACE`、`ARRAY_APPEND`、`ARRAY_REMOVE` 和 `PATH_REPLACE`。

    - `path(String path)`

        `PATH_REPLACE` 操作的路径。该路径相对于父字段，并使用 `[index]` 替换一个完整的 struct 元素，或使用 `[index][child]` 替换一个子项。对于非路径操作，请保持未设置。

- `rlsPrincipal(String rlsPrincipal)`

    upsert 执行时所用的 RLS 主体名称。对于发往启用了 RLS 的 Collection 的请求，除非设置了 `skipRls`，否则必须提供此名称。请参见 RowPolicyType。

- `skipRls(Boolean skipRls)`

    upsert 是否显式绕过行级安全。该值默认为 `null`，即使用服务器默认值。

**返回类型：**

*UpsertResp*

**返回：**

一个 **UpsertResp** 对象，包含此操作的结果。

- `getUpsertCnt()` （*long*）

    已 upsert 的 Entity 数量。

- `getPrimaryKeys()` （*List\<Object\>*）

    已 upsert 的 Entity 主键。

- `getCost()` （*Long*）

    upsert 操作的时间成本，以毫秒为单位。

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
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.UpsertReq;
import io.milvus.v2.service.vector.response.UpsertResp;
import com.google.gson.Gson;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field, a "vector" field, and a "tags" array field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("tags").dataType(DataType.Array).elementType(DataType.VarChar).maxCapacity(8).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("books")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Insert a row with a tags array
JsonObject row = new JsonObject();
row.addProperty("id", 0L);
row.add("vector", new Gson().toJsonTree(new float[]{1.0f, 2.0f}));
JsonArray tags = new JsonArray();
tags.add("fiction");
tags.add("classic");
row.add("tags", tags);
client.insert(InsertReq.builder()
        .collectionName("books")
        .data(Collections.singletonList(row))
        .build());

// 4. Upsert with a partial field update that appends to the "tags" array
List<JsonObject> rows = Collections.singletonList(row);
UpsertResp response = client.upsert(UpsertReq.builder()
    .databaseName("default")
    .collectionName("books")
    .data(rows)
    .partialUpdate(true)
    .fieldOps(Collections.singletonList(
        UpsertReq.FieldPartialUpdateOp.builder()
            .fieldName("tags")
            .opType(UpsertReq.FieldPartialUpdateOp.OpType.ARRAY_APPEND)
            .build()))
    .build());
```
