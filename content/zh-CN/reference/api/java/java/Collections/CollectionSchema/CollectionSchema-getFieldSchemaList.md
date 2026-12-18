---
title: "getFieldSchemaList() | Java"
slug: /java/java/CollectionSchema-getFieldSchemaList
sidebar_label: "getFieldSchemaList()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作返回 Collection Schema 中所有字段 Schema 的列表。 | Java"
type: docx
token: XssmdFjdZoXgyXxMDxWceywrnud
sidebar_position: 5
keywords: 
  - 私有 LLM
  - nn 搜索
  - LLM 评估
  - 稀疏 vs 稠密
  - zilliz
  - zilliz cloud
  - 云
  - getFieldSchemaList()
  - javaV230
displayed_sidebar: javaSidebar

---

# getFieldSchemaList()

此 getter 返回 Collection Schema 中所有字段 Schema 的列表。

```java
public List<CreateCollectionReq.FieldSchema> getFieldSchemaList()
```

**返回：**

*List&lt;CreateCollectionReq.FieldSchema&gt;*

一个 [FieldSchema](./Collections-FieldSchema) 对象列表，包含 Collection Schema 中每个字段的字段 Schema。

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

// 3. Get the list of field schemas
List<CreateCollectionReq.FieldSchema> fields = schema.getFieldSchemaList();
```
