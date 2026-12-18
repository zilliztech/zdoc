---
title: "createUser() | Java"
slug: /java/java/Authentication-createUser
sidebar_label: "createUser()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、ユーザーを作成し、必要に応じてそのユーザーの説明を保存します。 | Java"
type: docx
token: DMr4dKSItoNvtYx2XFscQA8RnWf
sidebar_position: 4
keywords: 
  - Serverless ベクトルデータベース
  - milvus オープンソース
  - milvus の仕組み
  - Zilliz ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - createUser()
  - javaV230
displayed_sidebar: javaSidebar

---

# createUser()

この操作では、ユーザーを作成し、必要に応じてそのユーザーの説明を保存します。

```java
public void createUser(CreateUserReq request)
```

## リクエスト構文\{#request-syntax}

```java
client.createUser(CreateUserReq.builder()
    .userName(String userName)
    .password(String password)
    .description(String description)
    .build()
);
```

**ビルダーメソッド：**

- `userName(String userName)`

    **[必須]**

    作成するユーザーの名前です。

- `password(String password)`

    **[必須]**

    ユーザーのパスワードです。

- `description(String description)`

    ユーザーの説明（任意）です。デフォルトは空の文字列です。

**戻り値：**

*void*

この操作は値を返しません。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

認証情報と任意の説明を指定してユーザーを作成します。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.CreateUserReq;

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
```
