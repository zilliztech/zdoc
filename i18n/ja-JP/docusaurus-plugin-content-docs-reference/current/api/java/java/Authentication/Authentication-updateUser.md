---
title: "updateUser() | Java"
slug: /java/java/Authentication-updateUser
sidebar_label: "updateUser()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ユーザーのパスワードを変更せずに、既存のユーザーの説明を更新します。 | Java"
type: docx
token: AAudd8xDRoRfNLx6OpgcsfkpnVb
sidebar_position: 22
keywords: 
  - オープンソースのベクトルデータベース
  - ベクトルインデックス
  - オープンソースのベクトルデータベース
  - オープンソースのベクトル DB
  - zilliz
  - zilliz cloud
  - クラウド
  - updateUser()
  - javaV230
displayed_sidebar: javaSidebar

---

# updateUser()

この操作は、ユーザーのパスワードを変更せずに、既存のユーザーの説明を更新します。

```java
public void updateUser(UpdateUserReq request)
```

## リクエスト構文\{#request-syntax}

```java
client.updateUser(UpdateUserReq.builder()
    .userName(String userName)
    .description(String description)
    .build()
);
```

**ビルダーメソッド：**

- `userName(String userName)`

    **[必須]**

    更新するユーザーの名前です。

- `description(String description)`

    ユーザーの新しい説明です。説明をクリアするには、空の文字列を使用します。

**戻り値：**

*void*

この操作は値を返しません。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

既存のユーザーの説明を更新します。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.CreateUserReq;
import io.milvus.v2.service.rbac.request.UpdateUserReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a user
client.createUser(CreateUserReq.builder()
    .userName("alice")
    .password("Milvus-Password-123")
    .description("Analytics user")
    .build());

// 3. Update the user description
client.updateUser(UpdateUserReq.builder()
    .userName("alice")
    .description("Senior analytics user")
    .build());
```
