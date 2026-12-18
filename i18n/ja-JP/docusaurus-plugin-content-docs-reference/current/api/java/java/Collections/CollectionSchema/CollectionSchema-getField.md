---
title: "getField() | Java"
slug: /java/java/CollectionSchema-getField
sidebar_label: "getField()"
beta: false
added_since: v2.3.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作では、スキーマ情報を含む特定のフィールドの詳細を取得します。 | Java"
type: docx
token: AXWod56QkoprlXxOXkwcPXfonHg
sidebar_position: 3
keywords: 
  - kNN アルゴリズム
  - HNSW
  - 非構造化データとは
  - ベクトル埋め込み
  - zilliz
  - zilliz cloud
  - クラウド
  - getField()
  - javaV230
displayed_sidebar: javaSidebar

---

# getField()

この操作では、スキーマ情報を含む特定のフィールドの詳細を取得します。

```java
public CreateCollectionReq.FieldSchema getField(String fieldName)
```

## リクエスト構文\{#request-syntax}

```java
CollectionSchema.getField(String fieldName)
```

**パラメーター：**

- `fieldName`（*String*）

    フィールドの名前です。

**戻り値の型：**

*CreateCollectionReq.FieldSchema*

**戻り値：**

フィールドの詳細を含む [FieldSchema](./Collections-FieldSchema) オブジェクトです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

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
