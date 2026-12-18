---
title: "alterRole() | Java"
slug: /java/java/Authentication-alterRole
sidebar_label: "alterRole()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、既存のロールの説明を更新します。 | Java"
type: docx
token: Ufpqdh2gaossHmxZ4CacIO0Hnyc
sidebar_position: 21
keywords: 
  - LLMs
  - 機械学習
  - RAG
  - NLP
  - zilliz
  - zilliz cloud
  - クラウド
  - alterRole()
  - javaV230
displayed_sidebar: javaSidebar

---

# alterRole()

この操作は、既存のロールの説明を更新します。

```java
public void alterRole(AlterRoleReq request)
```

## リクエスト構文\{#request-syntax}

```java
client.alterRole(AlterRoleReq.builder()
    .roleName(String roleName)
    .description(String description)
    .build()
);
```

**ビルダーメソッド：**

- `roleName(String roleName)`

    **[必須]**

    更新するロールの名前です。

- `description(String description)`

    **[必須]**

    ロールの新しい説明です。説明をクリアするには、空の文字列を使用します。

**戻り値：**

*void*

この操作は値を返しません。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

既存のロールの説明を更新します。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.AlterRoleReq;
import io.milvus.v2.service.rbac.request.CreateRoleReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a role
client.createRole(CreateRoleReq.builder()
    .roleName("analyst")
    .description("Read-only analytics role")
    .build());

// 3. Alter the role description
client.alterRole(AlterRoleReq.builder()
    .roleName("analyst")
    .description("Read-only analytics role v2")
    .build());
```
