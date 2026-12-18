---
title: "getStructField() | Java"
slug: /java/java/CollectionSchema-getStructField
sidebar_label: "getStructField()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作は、名前を指定してコレクションスキーマから構造体フィールドスキーマを返します。 | Java"
type: docx
token: KJSvdrks9o6WOsxr0rZcPXe5ngn
sidebar_position: 7
keywords: 
  - コンテキストウィンドウ
  - 自然言語検索
  - 類似検索
  - マルチモーダル RAG
  - zilliz
  - zilliz cloud
  - クラウド
  - getStructField()
  - javaV230
displayed_sidebar: javaSidebar

---

# getStructField()

このゲッターは、名前を指定してコレクションスキーマから構造体フィールドスキーマを返します。

```java
public CreateCollectionReq.StructFieldSchema getStructField(String fieldName)
```

**パラメーター：**

- **fieldName**（*String*）

    構造体フィールドの名前です。

**戻り値の型：**

*CreateCollectionReq.StructFieldSchema*

**戻り値：**

指定した名前の **StructFieldSchema** を返します。該当するものが見つからない場合は `null` を返します。詳細については、[StructFieldSchema](./StructFieldSchema-StructFieldSchema) を参照してください。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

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
