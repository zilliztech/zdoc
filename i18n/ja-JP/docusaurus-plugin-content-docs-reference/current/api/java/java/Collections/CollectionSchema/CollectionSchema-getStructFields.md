---
title: "getStructFields() | Java"
slug: /java/java/CollectionSchema-getStructFields
sidebar_label: "getStructFields()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作は、コレクションスキーマ内のすべての構造体フィールドスキーマを返します。 | Java"
type: docx
token: S0Iudxn6NoqusZx4xjRcLWLpnGc
sidebar_position: 8
keywords: 
  - Milvus ベクトルデータベース
  - Milvus DB
  - Milvus ベクトル DB
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - クラウド
  - getStructFields()
  - javaV230
displayed_sidebar: javaSidebar

---

# getStructFields()

このゲッターは、コレクションスキーマ内のすべての構造体フィールドスキーマを返します。

```java
public List<CreateCollectionReq.StructFieldSchema> getStructFields()
```

**戻り値：**

*List&lt;CreateCollectionReq.StructFieldSchema&gt;*

コレクションスキーマ内の各構造体フィールドの構造体フィールドスキーマを含む [StructFieldSchema](./StructFieldSchema-StructFieldSchema) オブジェクトのリストです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合に、この例外がスローされます。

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

// 3. Get the list of struct fields
List<CreateCollectionReq.StructFieldSchema> fields = schema.getStructFields();
```
