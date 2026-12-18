---
title: "CreateSchema() | Java"
slug: /java/java/Collections-CreateSchema
sidebar_label: "CreateSchema()"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、コレクションスキーマを作成します。 | Java"
type: docx
token: DAIfdXKk5oCHeNxOUvCc1KcpnNh
sidebar_position: 21
keywords: 
  - セマンティック検索
  - 異常検知
  - sentence transformers
  - レコメンダーシステム
  - zilliz
  - zilliz cloud
  - クラウド
  - CreateSchema()
  - javaV230
displayed_sidebar: javaSidebar

---

# CreateSchema()

この操作は、コレクションスキーマを作成します。

```java
public static CreateCollectionReq.CollectionSchema CreateSchema()
```

## リクエスト構文\{#request-syntax}

```java
MilvusClientV2.CreateSchema()
```

**パラメーター：**

なし

**戻り値の型：**

*CreateCollectionReq.CollectionSchema*

**戻り値：**

**CreateCollectionReq.CollectionSchema** オブジェクトです。詳細については、[CollectionSchema](./CollectionSchema-CollectionSchema) を参照してください。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2 Quickly create a collectionSchema
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
int dim = 2;
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).description("id").build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(dim).build());
```
