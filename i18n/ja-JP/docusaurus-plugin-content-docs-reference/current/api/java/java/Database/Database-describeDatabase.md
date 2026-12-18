---
title: "describeDatabase() | Java"
slug: /java/java/Database-describeDatabase
sidebar_label: "describeDatabase()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、特定のデータベースに関する詳細情報を取得します。 | Java"
type: docx
token: VZ64davS5osZHKxxbPac3Ixtnlc
sidebar_position: 3
keywords: 
  - スパースベクトル
  - ベクトル次元
  - ANN 検索
  - ベクトル埋め込みとは
  - zilliz
  - zilliz cloud
  - クラウド
  - describeDatabase()
  - javaV230
displayed_sidebar: javaSidebar

---

# describeDatabase()

この操作は、特定のデータベースに関する詳細情報を取得します。

```java
public DescribeDatabaseResp describeDatabase(DescribeDatabaseReq request)
```

## リクエスト構文\{#request-syntax}

```java
describeDatabase(DescribeDatabaseReq.builder()
    .databaseName(String databaseName)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。

**戻り値の型：**

*DescribeDatabaseResp*

**戻り値：**

指定したデータベースに関する詳細情報を含む **DescribeDatabaseResp** オブジェクトです。

- `getDatabaseName()` (*String*)

    データベースの名前です。

- `getProperties()` (*Map&lt;String, String&gt;*)

    データベースのプロパティです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.param.Constant;
import io.milvus.v2.service.database.request.CreateDatabaseReq;
import io.milvus.v2.service.database.request.DescribeDatabaseReq;
import io.milvus.v2.service.database.response.DescribeDatabaseResp;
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

// 3. Describe the database
DescribeDatabaseResp descResp = client.describeDatabase(DescribeDatabaseReq.builder()
        .databaseName(databaseName)
        .build());
Map<String,String> propertiesResp = descResp.getProperties();
System.out.println(propertiesResp.get(Constant.DATABASE_REPLICA_NUMBER));
```
