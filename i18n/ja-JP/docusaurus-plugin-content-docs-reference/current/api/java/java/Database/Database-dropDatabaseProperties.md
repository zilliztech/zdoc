---
title: "dropDatabaseProperties() | Java"
slug: /java/java/Database-dropDatabaseProperties
sidebar_label: "dropDatabaseProperties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、データベースのプロパティをデフォルト値にリセットします。 | Java"
type: docx
token: IeNKdLhpKovMZ4x6sYtc6ZEsnqg
sidebar_position: 5
keywords: 
  - LLM 評価
  - スパースとデンス
  - デンスベクトル
  - 階層型ナビゲート可能スモールワールド
  - zilliz
  - zilliz cloud
  - クラウド
  - dropDatabaseProperties()
  - javaV230
displayed_sidebar: javaSidebar

---

# dropDatabaseProperties()

この操作は、データベースのプロパティをデフォルト値にリセットします。

```java
public void dropDatabaseProperties(DropDatabasePropertiesReq request)
```

## リクエスト構文\{#request-syntax}

```java
dropDatabaseProperties(DropDatabasePropertiesReq.builder()
    .databaseName(String databaseName)
    .propertyKeys(List<String> propertyKeys)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合は、現在のデータベースがデフォルトになります。

- `propertyKeys(List<String> propertyKeys)`

    削除するプロパティキー名のリストです。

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
import io.milvus.v2.service.database.request.DropDatabasePropertiesReq;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a database and set a property
String databaseName = "my_database";
client.createDatabase(CreateDatabaseReq.builder().databaseName(databaseName).build());
Map<String, String> props = new HashMap<>();
props.put("database.replica.number", "1");
client.alterDatabaseProperties(AlterDatabasePropertiesReq.builder()
        .databaseName(databaseName)
        .properties(props)
        .build());

// 3. Drop database properties
List<String> propertyKeys = new ArrayList<>();
propertyKeys.add("database.replica.number");

DropDatabasePropertiesReq dropDatabasePropertiesReq = DropDatabasePropertiesReq.builder()
        .databaseName(databaseName)
        .propertyKeys(propertyKeys)
        .build();
client.dropDatabaseProperties(dropDatabasePropertiesReq);
```
