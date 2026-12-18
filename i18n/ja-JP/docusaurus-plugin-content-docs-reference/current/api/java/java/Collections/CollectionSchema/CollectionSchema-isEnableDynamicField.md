---
title: "isEnableDynamicField() | Java"
slug: /java/java/CollectionSchema-isEnableDynamicField
sidebar_label: "isEnableDynamicField()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作は、コレクションスキーマで動的フィールドが有効になっているかどうかを返します。 | Java"
type: docx
token: XoUqdHpskoe2mOxPtITcHpPUnHg
sidebar_position: 9
keywords: 
  - Agentic RAG
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - 最近傍検索
  - zilliz
  - zilliz cloud
  - クラウド
  - isEnableDynamicField()
  - javaV230
displayed_sidebar: javaSidebar

---

# isEnableDynamicField()

このゲッターは、コレクションスキーマで動的フィールドが有効になっているかどうかを返します。

```java
public boolean isEnableDynamicField()
```

**戻り値の型：**

*boolean*

**戻り値：**

コレクションスキーマで動的フィールドが有効になっている場合は **true**、それ以外の場合は **false** を返します。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// 2. Define a Collection Schema with dynamic field enabled
CreateCollectionReq.CollectionSchema schema = MilvusClientV2.CreateSchema();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
schema.setEnableDynamicField(true);

// 3. Check whether dynamic field is enabled
boolean enabled = schema.isEnableDynamicField(); // true
```
