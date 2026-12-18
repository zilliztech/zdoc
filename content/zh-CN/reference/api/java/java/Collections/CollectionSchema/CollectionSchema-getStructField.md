---
title: "getStructField() | Java"
slug: /java/java/CollectionSchema-getStructField
sidebar_label: "getStructField()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作按名称从 Collection Schema 中返回 struct 字段 Schema。 | Java"
type: docx
token: KJSvdrks9o6WOsxr0rZcPXe5ngn
sidebar_position: 7
keywords: 
  - 上下文窗口
  - 自然语言搜索
  - 相似性搜索
  - 多模态 RAG
  - zilliz
  - Zilliz Cloud
  - 云
  - getStructField()
  - javaV230
displayed_sidebar: javaSidebar

---

# getStructField()

此 getter 按名称从 Collection Schema 中返回 struct 字段 Schema。

```java
public CreateCollectionReq.StructFieldSchema getStructField(String fieldName)
```

**参数：**

- **fieldName** （*String*） -

    struct 字段的名称。

**返回类型：**

*CreateCollectionReq.StructFieldSchema*

**返回：**

具有指定名称的 **StructFieldSchema**；如果未找到，则返回 `null`。请参见 [StructFieldSchema](./StructFieldSchema-StructFieldSchema)。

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
CreateCollectionReq.CollectionSchema schema = MilvusClientV2.CreateSchema();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());

// 3. Get the struct field by name
CreateCollectionReq.StructFieldSchema structField = schema.getStructField("metadata");
```
