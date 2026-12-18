---
title: "describeUser() | Java"
slug: /java/java/Authentication-describeUser
sidebar_label: "describeUser()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ユーザーに割り当てられたロールとユーザーの説明を返します。 | Java"
type: docx
token: TR9OdLX5PoMZbMx4l2tcWKVmn3b
sidebar_position: 6
keywords: 
  - AI チャットボット
  - コサイン距離
  - ベクトルデータベースとは
  - vectordb
  - zilliz
  - zilliz cloud
  - クラウド
  - describeUser()
  - javaV230
displayed_sidebar: javaSidebar

---

# describeUser()

この操作は、ユーザーに割り当てられたロールとユーザーの説明を返します。

```java
public DescribeUserResp describeUser(DescribeUserReq request)
```

## リクエスト構文\{#request-syntax}

```java
DescribeUserResp resp = client.describeUser(DescribeUserReq.builder()
    .userName(String userName)
    .build()
);
```

**ビルダーメソッド:**

- `userName(String userName)`

    **[必須]**

    詳細を取得するユーザーの名前です。

**戻り値の型:**

*DescribeUserResp*

**戻り値:**

`userName`、`roles`、`description` を含む **DescribeUserResp** オブジェクトです。

- `getUserName()` (*String*)

    ユーザーの名前です。

- `getRoles()` (*List\<String\>*)

    ユーザーに割り当てられたロールです。

- `getDescription()` (*String*)

    ユーザーの説明です。

**例外:**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.CreateUserReq;
import io.milvus.v2.service.rbac.request.DescribeUserReq;
import io.milvus.v2.service.rbac.response.DescribeUserResp;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a user
client.createUser(CreateUserReq.builder()
    .userName("analyst_user")
    .password("Milvus-Password-123")
    .description("Analytics user")
    .build());

// 3. Describe the user
DescribeUserResp resp = client.describeUser(DescribeUserReq.builder()
    .userName("analyst_user")
    .build());
System.out.println(resp.getDescription());
```
