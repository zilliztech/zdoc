---
title: "updatePassword() | Java"
slug: /java/java/Authentication-updatePassword
sidebar_label: "updatePassword()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、ユーザーのパスワードを更新し、ユーザーの説明も更新できます。 | Java"
type: docx
token: AnuCd3jgDojhA8x2kNFcddCynLh
sidebar_position: 20
keywords: 
  - ベクトル次元
  - ANN 検索
  - ベクトル埋め込みとは
  - ベクトルデータベースのチュートリアル
  - zilliz
  - zilliz cloud
  - クラウド
  - updatePassword()
  - javaV230
displayed_sidebar: javaSidebar

---

# updatePassword()

この操作では、ユーザーのパスワードを更新し、ユーザーの説明も更新できます。

```java
public void updatePassword(UpdatePasswordReq request)
```

## リクエスト構文\{#request-syntax}

```java
client.updatePassword(UpdatePasswordReq.builder()
    .userName(String userName)
    .password(String password)
    .newPassword(String newPassword)
    .resetConnection(Boolean resetConnection)
    .description(String description)
    .build()
);
```

**ビルダーメソッド：**

- `userName(String userName)`

    **[必須]**

    更新するユーザーの名前です。

- `password(String password)`

    ユーザーの現在のパスワードです。パスワードを変更する場合は、`newPassword` と併せて指定します。

- `newPassword(String newPassword)`

    ユーザーの新しいパスワードです。パスワードを変更する場合は、`password` と併せて指定します。

- `resetConnection(Boolean resetConnection)`

    パスワードの更新後に現在のクライアント接続をリセットするかどうかです。デフォルトは `false` です。

- `description(String description)`

    ユーザーの新しい説明（任意）です。デフォルトは空文字列です。

**戻り値：**

*void*

この操作は値を返しません。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生した場合、この例外がスローされます。

## 例\{#example}

ユーザーのパスワードを更新し、任意で接続のリセットまたはユーザーの説明の変更を行います。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.CreateUserReq;
import io.milvus.v2.service.rbac.request.UpdatePasswordReq;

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

// 3. Update the password
client.updatePassword(UpdatePasswordReq.builder()
    .userName("alice")
    .password("Milvus-Password-123")
    .newPassword("Milvus-Password-456")
    .resetConnection(true)
    .build());
```
