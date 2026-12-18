---
title: "createRole() | Java"
slug: /java/java/Authentication-createRole
sidebar_label: "createRole()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、ロールを作成し、そのロールの説明を任意で保存します。 | Java"
type: docx
token: IzfldHDU4o8dDRx377ecqJmlnSf
sidebar_position: 3
keywords: 
  - 質問応答システム
  - llm-as-a-judge
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - zilliz
  - Zilliz Cloud
  - クラウド
  - createRole()
  - javaV230
displayed_sidebar: javaSidebar

---

# createRole()

この操作では、ロールを作成し、そのロールの説明を任意で保存します。

```java
public void createRole(CreateRoleReq request)
```

## リクエスト構文\{#request-syntax}

```java
client.createRole(CreateRoleReq.builder()
    .roleName(String roleName)
    .description(String description)
    .build()
);
```

**ビルダーメソッド：**

- `roleName(String roleName)`

    **[必須]**

    作成するロールの名前です。

- `description(String description)`

    ロールの説明です。省略可能で、デフォルトは空文字列です。

**戻り値：**

*void*

この操作は値を返しません。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

説明を任意で指定してロールを作成します。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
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
```
