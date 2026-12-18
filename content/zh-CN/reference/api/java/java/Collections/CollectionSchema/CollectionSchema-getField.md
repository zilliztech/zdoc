---
title: "getField() | Java"
slug: /java/java/CollectionSchema-getField
sidebar_label: "getField()"
beta: false
added_since: v2.3.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作获取特定字段的详细信息，包括 Schema 信息。 | Java"
type: docx
token: AXWod56QkoprlXxOXkwcPXfonHg
sidebar_position: 3
keywords: 
  - knn 算法
  - HNSW
  - 什么是非结构化数据
  - 向量嵌入
  - zilliz
  - zilliz cloud
  - 云
  - getField()
  - javaV230
displayed_sidebar: javaSidebar

---

# getField()

此操作获取特定字段的详细信息，包括 Schema 信息。

```java
public CreateCollectionReq.FieldSchema getField(String fieldName)
```

## 请求语法\{#request-syntax}

```java
CollectionSchema.getField(String fieldName)
```

**参数：**

- `fieldName`（*String*）

    字段的名称。

**返回类型：**

*CreateCollectionReq.FieldSchema*

**返回：**

一个包含该字段详细信息的 [FieldSchema](./Collections-FieldSchema) 对象。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// 2. Define a Collection Schema with an "id" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());

// 3. Get the field by name
CreateCollectionReq.FieldSchema fieldSchema = collectionSchema.getField("id");
```
