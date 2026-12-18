---
title: "currentUsedDatabase() | Java"
slug: /java/java/Database-currentUsedDatabase
sidebar_label: "currentUsedDatabase()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作は、このクライアントが現在使用しているデータベースの名前を返します。 | Java"
type: docx
token: UCpTdpkNEoHDyjxxCqqcZLSXnAe
sidebar_position: 8
keywords: 
  - ベクトルデータベースの比較
  - OpenAI ベクトルデータベース
  - 自然言語処理データベース
  - 安価なベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - currentUsedDatabase()
  - javaV230
displayed_sidebar: javaSidebar

---

# currentUsedDatabase()

この操作は、このクライアントが現在使用しているデータベースの名前を返します。

```java
public String currentUsedDatabase()
```

**戻り値の型：**

*String*

**戻り値：**

現在アクティブなデータベースの名前。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Get the current database in use
String dbName = client.currentUsedDatabase();
System.out.println("Current database: " + dbName);
```
