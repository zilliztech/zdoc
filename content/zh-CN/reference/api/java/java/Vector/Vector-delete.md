---
title: "delete() | Java"
slug: /java/java/Vector-delete
sidebar_label: "delete()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作通过 Entity ID 或布尔表达式删除 Entity。 | Java"
type: docx
token: FrMNdXnZYo0oZ9xfs0xcjbVmn2c
sidebar_position: 1
keywords: 
  - 音频搜索
  - 什么是语义搜索
  - 嵌入模型
  - 图像相似度搜索
  - zilliz
  - Zilliz Cloud
  - 云
  - delete()
  - javaV230
displayed_sidebar: javaSidebar

---

# delete()

此操作通过 Entity ID 或布尔表达式删除 Entity。

```java
public DeleteResp delete(DeleteReq request)
```

## 请求语法\{#request-syntax}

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

**构建器方法：**

- `databaseName(String databaseName)`

    Database 的名称。如果未指定，则默认为当前 Database。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `partitionName(String partitionName)`

    目标 Partition 的名称。

- `filter(String filter)`

    用于筛选结果的布尔表达式。

- `ids(List<Object> ids)`

    用于标识特定 Entity 的主键值列表。`filter` 和 `ids` 中必须至少设置一个。

- `filterTemplateValues(Map<String, Object> filterTemplateValues)`

    用于参数化过滤条件的模板变量值映射。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    删除操作的一致性级别。省略时默认为服务器默认值。请参见 [ConsistencyLevel](./Collections-ConsistencyLevel)。

- `rlsPrincipal(String rlsPrincipal)`

    delete 执行时所用的 RLS 主体名称。对于发往启用了 RLS 的 Collection 的请求，除非设置了 `skipRls`，否则必须提供此名称。请参见 RowPolicyType。

- `skipRls(Boolean skipRls)`

    delete 是否显式绕过行级安全。该值默认为 `null`，即使用服务器默认值。

**返回类型：**

*DeleteResp*

**返回：**

一个 **DeleteResp** 对象，包含已删除的 Entity 数量和操作成本。

- `getDeleteCnt()` （*long*）

    已删除的 Entity 数量。

- `getPrimaryKeys()` （*List\<Object\>*）

    已删除 Entity 的主键。

- `getCost()` （*Long*）

    删除操作的时间成本，以毫秒为单位。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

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
