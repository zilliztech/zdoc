---
title: "listAliases() | Java"
slug: /java/java/Collections-listAliases
sidebar_label: "listAliases()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出特定 Collection 的所有现有别名。 | Java"
type: docx
token: DqOKdIhSZoQpDWxsUeocILbXn4g
sidebar_position: 17
keywords: 
  - Milvus 向量 Database
  - Zilliz Cloud
  - 什么是 Milvus
  - Milvus Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - listAliases()
  - javaV230
displayed_sidebar: javaSidebar

---

# listAliases()

此操作会列出特定 Collection 的所有现有别名。

```java
public ListAliasResp listAliases()
```

## 请求语法\{#request-syntax}

```java
MilvusClientV2.listAliases(ListAliasesReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .build();
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    目标 Collection 所属的 Database 名称。

- `collectionName(String collectionName)`

    此操作的目标 Collection 的名称。

**返回类型：**

*ListAliasResp*

**返回类型：**

*ListAliasResp*

**返回：**

一个 **ListAliasResp** 对象，其中包含指定 Collection 的别名列表。如果该 Collection 没有别名，则返回空列表。

- `getAlias()`（*List\<String\>*）

    包含这些别名的字符串列表。

- `getCollectionName()`（*String*）

    Collection 的名称。

- `getDbName()`（*String*）

    Database 的名称。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，会引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import io.milvus.v2.service.utility.request.CreateAliasReq;
import io.milvus.v2.service.utility.request.ListAliasesReq;
import io.milvus.v2.service.utility.response.ListAliasResp;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field and a "vector" field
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

// 3. Create an alias "test_alias" for collection "my_collection"
client.createAlias(CreateAliasReq.builder()
        .collectionName("my_collection")
        .alias("test_alias")
        .build());

// 4. List aliases
ListAliasesReq listAliasesReq = ListAliasesReq.builder()
        .collectionName("my_collection")
        .build();
ListAliasResp listAliasResp = client.listAliases(listAliasesReq);
```
