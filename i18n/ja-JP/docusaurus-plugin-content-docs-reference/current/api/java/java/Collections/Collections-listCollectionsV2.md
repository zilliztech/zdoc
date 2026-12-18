---
title: "listCollectionsV2() | Java"
slug: /java/java/Collections-listCollectionsV2
sidebar_label: "listCollectionsV2()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定したデータベース内の既存のすべてのコレクションを一覧表示します。 | Java"
type: docx
token: Ot93dm25goTTYOxcXsWcbjq0nsb
sidebar_position: 26
keywords: 
  - sentence transformers
  - レコメンダーシステム
  - 情報検索
  - 次元削減
  - zilliz
  - zilliz cloud
  - クラウド
  - ListCollectionsV2()
  - javaV230
displayed_sidebar: javaSidebar

---

# listCollectionsV2()

この操作は、指定したデータベース内の既存のすべてのコレクションを一覧表示します。

```java
public ListCollectionsResp listCollectionsV2(ListCollectionsReq request)
```

## リクエスト構文\{#request-syntax}

```java
listCollectionsV2(ListCollectionsReq.builder()
    .databaseName(String databaseName)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    対象データベースの名前です。指定すると、この操作は指定したデータベース内のすべてのコレクションを返します。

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
import io.milvus.v2.service.collection.request.ListCollectionsReq;
import io.milvus.v2.service.collection.response.ListCollectionsResp;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. List collections
ListCollectionsReq listCollectionReq = ListCollectionsReq.builder()
    .databaseName("default")
    .build();

ListCollectionsResp listAliasResp = client.listCollectionsV2(listCollectionReq);
```
