---
title: "alterAlias() | Java"
slug: /java/java/Collections-alterAlias
sidebar_label: "alterAlias()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、あるコレクションのエイリアスを別のコレクションに再割り当てします。 | Java"
type: docx
token: SkdsdSZ9lo79GYx31YEcvaSon4c
sidebar_position: 1
keywords: 
  - ベクトルインデックス
  - オープンソースのベクトルデータベース
  - オープンソースのベクトル DB
  - ベクトルデータベースの例
  - zilliz
  - zilliz cloud
  - クラウド
  - alterAlias()
  - javaV230
displayed_sidebar: javaSidebar

---

import Admonition from '@theme/Admonition';

# alterAlias()

この操作は、あるコレクションのエイリアスを別のコレクションに再割り当てします。

```java
public void alterAlias(AlterAliasReq request)
```

## リクエスト構文\{#request-syntax}

```java
alterAlias(AlterAliasReq.builder()
    .alias(String alias)
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .build()
)
```

**ビルダーメソッド：**

- `alias(String alias)`

    コレクションのエイリアスです。なお、このエイリアスは事前に存在している必要があることに注意してください。

    <Admonition type="info" icon="📘" title="Notes">

    コレクションエイリアスは、コレクションに付ける追加の名前です。コレクションエイリアスは、コードに一切変更を加えずにアプリケーションを新しいコレクションに切り替えたい場合に便利です。

    Milvus では、コレクションエイリアスはグローバルに一意な識別子です。1 つのエイリアスは、厳密に 1 つのコレクションにのみ割り当てることができます。逆に、1 つのコレクションは複数のエイリアスを持つことができます。

    以下は、あるコレクションのエイリアスを別のコレクションに再割り当てする例です。

    `collection_1` と `collection_2` の 2 つのコレクションがあるとします。また、`bob` という名前のコレクションエイリアスがあり、これはもともと `collection_1` に割り当てられていました。

    - `collection_1` のエイリアス = ["bob"]

    - `collection_2` のエイリアス = []

    `alterAlias` 関数をパラメーター `collection_2` と `bob` で呼び出した後：

    - `collection_1` のエイリアス = []

    - `collection_2` のエイリアス = ["bob"]

    </Admonition>

- `databaseName(String databaseName)`

    対象のコレクションが属するデータベースの名前です。

- `collectionName(String collectionName)`

    エイリアスを再割り当てする対象のコレクションの名前です。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.utility.request.AlterAliasReq;
import io.milvus.v2.service.utility.request.CreateAliasReq;
import java.util.Collections;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field and a "vector" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Create an alias "test_alias2" for the collection
client.createAlias(CreateAliasReq.builder()
        .collectionName("test")
        .alias("test_alias2")
        .build());

// 4. Alter the alias "test_alias2" so it points to another collection
AlterAliasReq alterAliasReq = AlterAliasReq.builder()
        .collectionName("test")
        .alias("test_alias2")
        .build();
client.alterAlias(alterAliasReq);
```
