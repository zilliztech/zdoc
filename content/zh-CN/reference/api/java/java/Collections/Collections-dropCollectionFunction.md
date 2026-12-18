---
title: "dropCollectionFunction() | Java"
slug: /java/java/Collections-dropCollectionFunction
sidebar_label: "dropCollectionFunction()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作从现有 Collection 中移除函数定义，而不删除其输出字段。使用 `dropFunctionField()` 可同时删除两者。 | Java"
type: docx
token: K0wedJ57uoHCyXxOFtNc673tnuA
sidebar_position: 31
keywords: 
  - Milvus 向量 Database
  - Milvus 数据库
  - Milvus 向量 DB
  - Zilliz Cloud
  - Zilliz
  - Zilliz Cloud
  - 云
  - dropCollectionFunction()
  - javaV230
displayed_sidebar: javaSidebar

---

# dropCollectionFunction()

**自 SDK v3.0.10 起已弃用。** Milvus 3.0 及更高版本不支持单独删除函数。请改用 [`dropFunctionField()`](./Collections-dropFunctionField)，该接口还会移除函数的输出字段及其索引。

此操作从现有 Collection 中移除函数定义，而不删除其输出字段。使用 [`dropFunctionField()`](./Collections-dropFunctionField) 可同时删除两者。

```java
public void dropCollectionFunction(DropCollectionFunctionReq request)
```

## 请求语法\{#request-syntax}

```java
DropCollectionFunctionReq.builder()
    .collectionName(collectionName)
    .databaseName(databaseName)
    .functionName(functionName)
    .build();
```

**构建器方法：**

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `databaseName(String databaseName)`

    Database 的名称。省略时默认为当前 Database。

- `functionName(String functionName)`

    要移除的函数定义名称。

**返回：**

*void*

此操作不返回任何值。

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
import io.milvus.v2.service.collection.request.DropCollectionFunctionReq;
import java.util.Collections;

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

// 3. Drop the function named "bm25"
client.dropCollectionFunction(DropCollectionFunctionReq.builder()
    .collectionName("my_collection")
    .functionName("bm25")
    .build());
```
