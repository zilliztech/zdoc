---
title: "alterCollectionFunction() | Java"
slug: /java/java/Collections-alterCollectionFunction
sidebar_label: "alterCollectionFunction()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作通过将 Collection 中的现有函数替换为新函数定义来更改该函数。 | Java"
type: docx
token: DfZadsub8olf6gx6HIKc3QIVnAg
sidebar_position: 29
keywords: 
  - 嵌入模型
  - 图像相似性搜索
  - 上下文窗口
  - 自然语言搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - alterCollectionFunction()
  - javaV230
displayed_sidebar: javaSidebar

---

# alterCollectionFunction()

此操作通过将 Collection 中的现有函数替换为新函数定义来更改该函数。

```java
public void alterCollectionFunction(AlterCollectionFunctionReq request)
```

## 请求语法\{#request-syntax}

```java
alterCollectionFunction(AlterCollectionFunctionReq.builder()
    .collectionName(String collectionName)
    .databaseName(String databaseName)
    .functionName(String functionName)
    .function(CreateCollectionReq.Function function)
    .build()
);
```

**构建器方法：**

- `collectionName(String collectionName)`

    **[必需]**

    Collection 的名称。

- `databaseName(String databaseName)`

    Database 的名称。如果未指定，则默认为当前 Database。

- `functionName(String functionName)`

    要更改的函数的名称。省略时，将使用 `function()` 定义中的名称。

- `function(CreateCollectionReq.Function function)`

    **[必需]**

    用于替换现有函数的新函数定义。请参见 [Function](./Function-Function)。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.AlterCollectionFunctionReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.common.clientenum.FunctionType;
import java.util.Arrays;
import java.util.Collections;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with a "text" field and a "sparse_vector" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("text").dataType(DataType.VarChar).maxLength(512).enableAnalyzer(Boolean.TRUE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("sparse_vector").dataType(DataType.SparseFloatVector).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .build());

// 3. Alter the BM25 function of the collection
CreateCollectionReq.Function updatedFunc = CreateCollectionReq.Function.builder()
    .name("bm25")
    .functionType(FunctionType.BM25)
    .inputFieldNames(Arrays.asList("text"))
    .outputFieldNames(Arrays.asList("sparse_vector"))
    .param("bm25_k1", "1.5")
    .param("bm25_b", "0.75")
    .build();

client.alterCollectionFunction(AlterCollectionFunctionReq.builder()
    .collectionName("my_collection")
    .function(updatedFunc)
    .build());
```
