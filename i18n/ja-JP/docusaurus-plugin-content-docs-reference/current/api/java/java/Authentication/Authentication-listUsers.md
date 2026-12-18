---
title: "listUsers() | Java"
slug: /java/java/Authentication-listUsers
sidebar_label: "listUsers()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、既存のすべてのユーザー名を一覧表示します。 | Java"
type: docx
token: Ewtkdz0gSo38D4xf9eecRyzynRd
sidebar_position: 15
keywords: 
  - Zilliz
  - Milvus ベクトルデータベース
  - Milvus DB
  - Milvus ベクトル DB
  - zilliz
  - zilliz cloud
  - クラウド
  - listUsers()
  - javaV230
displayed_sidebar: javaSidebar

---

# listUsers()

この操作は、既存のすべてのユーザー名を一覧表示します。

```java
public List<String> listUsers()
```

## リクエスト構文\{#request-syntax}

```java
listUsers();
```

**戻り値の型：**

*List\<String\>*

**戻り値：**

ユーザー名を含む文字列のリストです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. List users
List<String> resp = client.listUsers();
```
