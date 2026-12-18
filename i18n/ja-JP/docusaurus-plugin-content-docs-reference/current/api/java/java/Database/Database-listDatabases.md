---
title: "listDatabases() | Java"
slug: /java/java/Database-listDatabases
sidebar_label: "listDatabases()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、すべてのデータベース名を一覧表示します。 | Java"
type: docx
token: X2dbdeazuofnEVxVQtgcBHujnvf
sidebar_position: 6
keywords: 
  - LLM 評価
  - スパースとデンス
  - デンスベクトル
  - 階層型ナビゲート可能スモールワールド
  - zilliz
  - zilliz cloud
  - クラウド
  - listDatabases()
  - javaV230
displayed_sidebar: javaSidebar

---

# listDatabases()

この操作は、すべてのデータベース名を一覧表示します。

```java
public ListDatabasesResp listDatabases()
```

**戻り値の型：**

*ListDatabasesResp*

**戻り値の型：**

*ListDatabasesResp*

**戻り値：**

すべてのデータベース名のリストを含む **ListDatabasesResp** オブジェクトです。

- `getDatabaseNames()` (*List\<String\>*)

    クラスター内のすべてのデータベースの名前です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.database.response.ListDatabasesResp;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. List databases
ListDatabasesResp listDatabasesResp = client.listDatabases();
List<String> dbNames = listDatabasesResp.getDatabaseNames();
```
