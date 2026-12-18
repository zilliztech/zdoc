---
title: "listRoles() | Java"
slug: /java/java/Authentication-listRoles
sidebar_label: "listRoles()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、すべてのカスタムロールを一覧表示します。 | Java"
type: docx
token: M4KYdO6CWofowQxFYDecYxjknEg
sidebar_position: 14
keywords: 
  - ベクトルデータベースの例
  - RAG ベクトルデータベース
  - ベクトルデータベースとは
  - ベクトルデータベースとは何か
  - zilliz
  - zilliz cloud
  - クラウド
  - listRoles()
  - javaV230
displayed_sidebar: javaSidebar

---

# listRoles()

この操作は、すべてのカスタムロールを一覧表示します。

```java
public List<String> listRoles()
```

## リクエスト構文\{#request-syntax}

```java
MilvusClientV2 client = new MilvusClientV2(connectConfig);

List<String> roles = client.listRoles();
```

**戻り値の型：**

*List\<String\>*

**戻り値：**

ロール名を含む文字列のリストです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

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


// 2. List roles
List<String> roles = client.listRoles();
```
