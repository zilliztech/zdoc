---
title: "alterDatabase() | Java"
slug: /java/java/Database-alterDatabase
sidebar_label: "alterDatabase()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、指定されたデータベースのプロパティを変更します。 | Java"
type: origin
token: shared-Database-alterDatabase
displayed_sidebar: javaSidebar

---

# alterDatabase()

この操作は、指定されたデータベースのプロパティを変更します。

**非推奨です。** SDK v2.5.3 以降では、他の SDK との一貫性を保つため、`alterDatabaseProperties()` に置き換えられました。

```java
public Void alterDatabase(AlterDatabaseReq request)
```

## リクエスト構文\{#request-syntax}

```java
alterDatabase(AlterDatabaseReq.builder()
    .databaseName(String databaseName)
    .properties(Map<String, String> properties)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    対象データベースの名前です。

- `properties(Map<String, String> properties)`

    変更するプロパティとその期待値です。プロパティ値は文字列である必要があります。利用可能なデータベースプロパティは以下の通りです。

    - **データベース.max.replica.num**

        このデータベース内のコレクションに許可されるレプリカの最大数です。

    - **データベース.resource_groups**

        このデータベースで使用できるリソースグループです。

    - **データベース.disk_quota**

        このデータベースで使用できる最大ディスク容量です。

    - **データベース.force_deny_reading**

        このデータベースの読み取り操作を拒否するかどうかです。

    - **データベース.force_deny_writing**

        このデータベースの書き込み操作を拒否するかどうかです。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.database.request.AlterDatabaseReq;
import java.util.HashMap;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Alter database properties
Map<String, String> properties = new HashMap<>();
properties.put("database.max.replica.num", "3");
client.alterDatabase(AlterDatabaseReq.builder()
        .databaseName("my_database")
        .properties(properties)
        .build());
```
