---
title: "alterCollection() | Java"
slug: /java/java/Collections-alterCollection
sidebar_label: "alterCollection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、指定されたコレクションのプロパティを変更します。 | Java"
type: origin
token: shared-Collections-alterCollection
displayed_sidebar: javaSidebar

---

# alterCollection()

この操作は、指定されたコレクションのプロパティを変更します。

**非推奨です。** SDK v2.5.3 以降では、他の SDK との一貫性を保つため、`alterCollectionProperties()` に置き換えられました。

```java
public Void alterCollection(AlterCollectionReq request)
```

## リクエスト構文\{#request-syntax}

```java
alterCollection(AlterCollectionReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .properties(Map<String, String> properties)
    .property(String key, String value)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    対象のコレクションが格納されているデータベースの名前です。

- `collectionName(String collectionName)`

    対象のコレクションの名前です。

- `properties(Map<String, String> properties)`

    変更するプロパティとその期待値です。プロパティ値は文字列である必要があります。利用可能なデータベースプロパティは以下の通りです。

    - **コレクション.ttl.seconds**

        コレクションの有効期間（TTL）を秒単位で表します。

    - **mmap.enabled**

        コレクション内のすべてのフィールドの生データとインデックスに対して mmap を有効にするかどうかです。

- `property(String key, String value)`

    コレクションで変更する単一のプロパティを追加します。プロパティ値は文字列である必要があり、プロパティキーは `properties()` の下に記載されているものと同じである必要があります。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.collection.request.AlterCollectionReq;
import java.util.HashMap;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Alter collection properties
Map<String, String> properties = new HashMap<>();
properties.put("collection.ttl.seconds", "1000");
client.alterCollection(AlterCollectionReq.builder()
        .collectionName("my_collection")
        .properties(properties)
        .build());
```
