---
title: "getFieldSchemaList() | Java"
slug: /java/java/CollectionSchema-getFieldSchemaList
sidebar_label: "getFieldSchemaList()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作は、コレクションスキーマ内のすべてのフィールドスキーマのリストを返します。 | Java"
type: docx
token: XssmdFjdZoXgyXxMDxWceywrnud
sidebar_position: 5
keywords: 
  - プライベート LLM
  - 最近傍検索
  - LLM 評価
  - スパースとデンス
  - zilliz
  - zilliz cloud
  - クラウド
  - getFieldSchemaList()
  - javaV230
displayed_sidebar: javaSidebar

---

# getFieldSchemaList()

このゲッターは、コレクションスキーマ内のすべてのフィールドスキーマのリストを返します。

```java
public List<CreateCollectionReq.FieldSchema> getFieldSchemaList()
```

**戻り値：**

*List&lt;CreateCollectionReq.FieldSchema&gt;*

コレクションスキーマ内の各フィールドのフィールドスキーマを含む [FieldSchema](./Collections-FieldSchema) オブジェクトのリストです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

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
