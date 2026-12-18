---
title: "alterDatabaseProperties() | Java"
slug: /java/java/Database-alterDatabaseProperties
sidebar_label: "alterDatabaseProperties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、データベースのプロパティを変更します。 | Java"
type: docx
token: HQXgddhkMoC3onxxjFjc46W3nNf
sidebar_position: 1
keywords: 
  - 機械学習
  - RAG
  - NLP
  - ニューラルネットワーク
  - zilliz
  - zilliz cloud
  - クラウド
  - alterDatabaseProperties()
  - javaV230
displayed_sidebar: javaSidebar

---

# alterDatabaseProperties()

この操作は、データベースのプロパティを変更します。

```java
public Void alterDatabaseProperties(AlterDatabasePropertiesReq request)
```

## リクエスト構文\{#request-syntax}

```java
alterDatabaseProperties(AlterDatabasePropertiesReq.builder()
    .databaseName(String databaseName)
    .properties(Map<String, String> properties)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。

- `properties(Map<String, String> properties)`

    データベースのプロパティ（レプリカ数、リソースグループなど）です。指定可能なデータベースプロパティは以下の通りです。

    - **データベース.replica.number**

        データベースのレプリカ数です。

    - **データベース.resource_groups**

        データベース専用のリソースグループです。

    - **データベース.diskQuota.mb**

        データベースに割り当てられるディスククォータです。単位はメガバイト（**MB**）です。

    - **データベース.max.コレクション**

        データベースで許可されるコレクションの最大数です。

    - **データベース.force.deny.writing**

        データベース内のすべての書き込み操作を拒否するかどうかです。

    - **データベース.force.deny.reading**

        データベース内のすべての読み取り操作を拒否するかどうかです。

- `property(String key, String value)`

    データベースにプロパティを1つ追加します。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.database.request.AlterDatabasePropertiesReq;
import io.milvus.v2.service.database.request.CreateDatabaseReq;
import java.util.HashMap;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a database
String databaseName = "my_database";
client.createDatabase(CreateDatabaseReq.builder().databaseName(databaseName).build());

// 3. Alter database properties
Map<String, String> properties = new HashMap<>();
properties.put("database.replica.number", "1");
AlterDatabasePropertiesReq alterDatabasePropertiesReq = AlterDatabasePropertiesReq.builder()
        .databaseName(databaseName)
        .properties(properties)
        .build();
client.alterDatabaseProperties(alterDatabasePropertiesReq);
```
