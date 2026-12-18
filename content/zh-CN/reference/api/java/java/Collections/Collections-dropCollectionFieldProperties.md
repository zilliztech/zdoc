---
title: "dropCollectionFieldProperties() | Java"
slug: /java/java/Collections-dropCollectionFieldProperties
sidebar_label: "dropCollectionFieldProperties()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会移除字段的指定属性。 | Java"
type: docx
token: DU5gdncRGoDE0exDDUXcxAOsnIi
sidebar_position: 23
keywords: 
  - ANNS
  - 向量搜索
  - knn 算法
  - HNSW
  - zilliz
  - zilliz cloud
  - 云
  - dropCollectionFieldProperties()
  - javaV230
displayed_sidebar: javaSidebar

---

# dropCollectionFieldProperties()

此操作会移除字段的指定属性。

```java
public void dropCollectionFieldProperties(DropCollectionFieldPropertiesReq request)
```

## 请求语法\{#request-syntax}

```java
dropCollectionFieldProperties(DropCollectionFieldPropertiesReq.builder()
    .collectionName(String collectionName)
    .databaseName(String databaseName)
    .fieldName(String fieldName)
    .propertyKeys(List<String> propertyKeys)
    .build()
)
```

**构建器方法：**

- `collectionName(String collectionName)`

    现有 Collection 的名称。

- `databaseName(String databaseName)`

    包含上述 Collection 的 Database 名称。

- `fieldName(String fieldName)`

    指定 Collection 中目标字段的名称。

- `propertyKeys(List<String> propertyKeys)`

    要从指定字段中移除的属性名称。

**返回类型：**

*void*

**返回：**

None

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import io.milvus.v2.service.collection.request.DropCollectionFieldPropertiesReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field and a "vector" field
String collectionName = "test";
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName(collectionName)
        .collectionSchema(collectionSchema)
        .build());

// 3. Drop field properties
client.dropCollectionFieldProperties(DropCollectionFieldPropertiesReq.builder()
        .collectionName(collectionName)
        .fieldName("vector")
        .propertyKeys(Collections.singletonList("mmap.enabled"))
        .build());
```
