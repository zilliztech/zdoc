---
title: "listCollections() | Java"
slug: /java/java/Collections-listCollections
sidebar_label: "listCollections()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、既存のすべてのコレクションを一覧表示します。 | Java"
type: docx
token: VtCvd8vpoo1P7hxhJltcAIldnDg
sidebar_position: 18
keywords: 
  - 密ベクトル
  - Hierarchical Navigable Small Worlds
  - 密な埋め込み
  - Faiss ベクトルデータベース
  - zilliz
  - Zilliz Cloud
  - クラウド
  - listCollections()
  - javaV230
displayed_sidebar: javaSidebar

---

# listCollections()

この操作は、既存のすべてのコレクションを一覧表示します。

```java
public ListCollectionsResp listCollections()
```

## リクエスト構文\{#request-syntax}

```java
listCollections()
```

**戻り値の型：**

*ListCollectionsResp*

**戻り値：**

コレクション名のリストを含む **ListCollectionsResp** オブジェクトです。コレクションが存在しない場合は、空のリストが返されます。

- `getCollectionNames()` (*List&lt;String&gt;*)

    既存のすべてのコレクションの名前を含む文字列のリストです。

- `getCollectionInfos()` (*List&lt;CollectionInfo&gt;*)

    **CollectionInfo** オブジェクトのリストです。詳細については、[CollectionInfo](./Collections-CollectionInfo) を参照してください。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.collection.response.ListCollectionsResp;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. List collections
ListCollectionsResp listAliasResp = client.listCollections();
```
