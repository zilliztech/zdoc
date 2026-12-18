---
title: "alterIndex() | Java"
slug: /java/java/Management-alterIndex
sidebar_label: "alterIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、指定されたインデックスのプロパティを変更します。 | Java"
type: origin
token: shared-Management-alterIndex
displayed_sidebar: javaSidebar

---

# alterIndex()

この操作は、指定されたインデックスのプロパティを変更します。

**非推奨です。** SDK v2.5.3 以降では、他の SDK との一貫性を保つため、`alterIndexProperties()` に置き換えられました。

```java
public Void alterIndex(AlterIndexReq request)
```

## リクエスト構文\{#request-syntax}

```java
alterIndex(AlterIndexReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .indexName(String indexName)
    .properties(Map<String, String> properties)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    対象コレクションを保持するデータベースの名前です。

- `collectionName(String collectionName)`

    対象コレクションの名前です。

- `indexName(String indexName)`

    対象インデックスの名前です。

- `properties(Map<String, String> properties)`

    変更するプロパティとその期待値です。プロパティ値は文字列である必要があります。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.index.request.AlterIndexReq;
import java.util.HashMap;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Alter index properties
Map<String, String> properties = new HashMap<>();
properties.put("mmap.enabled", "true");
client.alterIndex(AlterIndexReq.builder()
        .collectionName("my_collection")
        .indexName("my_index")
        .properties(properties)
        .build());
```
