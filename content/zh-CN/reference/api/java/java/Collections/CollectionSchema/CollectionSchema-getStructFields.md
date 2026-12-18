---
title: "getStructFields() | Java"
slug: /java/java/CollectionSchema-getStructFields
sidebar_label: "getStructFields()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作返回 Collection Schema 中的所有 Struct 字段 Schema。 | Java"
type: docx
token: S0Iudxn6NoqusZx4xjRcLWLpnGc
sidebar_position: 8
keywords: 
  - Milvus 向量 Database
  - Milvus Database
  - Milvus 向量 Database
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - 云
  - getStructFields()
  - javaV230
displayed_sidebar: javaSidebar

---

# getStructFields()

此 getter 返回 Collection Schema 中的所有 Struct 字段 Schema。

```java
public List<CreateCollectionReq.StructFieldSchema> getStructFields()
```

**返回：**

*List&lt;CreateCollectionReq.StructFieldSchema&gt;*

一个 [StructFieldSchema](./StructFieldSchema-StructFieldSchema) 对象列表，包含 Collection Schema 中每个 Struct 字段的 Struct 字段 Schema。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.List;

// 2. Define a Collection Schema with an "id" field
CreateCollectionReq.CollectionSchema schema = MilvusClientV2.CreateSchema();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());

// 3. Get the list of struct fields
List<CreateCollectionReq.StructFieldSchema> fields = schema.getStructFields();
```
