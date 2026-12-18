---
title: "revokeRole() | Java"
slug: /java/java/Authentication-revokeRole
sidebar_label: "revokeRole()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ユーザーに割り当てられたロールを取り消します。 | Java"
type: docx
token: H5vPdKb4botW9IxeVC1cNyOJnSf
sidebar_position: 19
keywords: 
  - 動画検索
  - AI ハルシネーション
  - AI エージェント
  - セマンティック検索
  - zilliz
  - zilliz cloud
  - クラウド
  - revokeRole()
  - javaV230
displayed_sidebar: javaSidebar

---

# revokeRole()

この操作は、ユーザーに割り当てられたロールを取り消します。

```java
public void revokeRole(RevokeRoleReq request)
```

## リクエスト構文\{#request-syntax}

```java
revokeRole(RevokeRoleReq.builder()
    .roleName(String roleName)
    .userName(String userName)
    .build()
)
```

**ビルダーメソッド：**

- `roleName(String roleName)`

    取り消すロールの名前です。

- `userName(String userName)`

    既存のユーザーの名前です。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.CreateRoleReq;
import io.milvus.v2.service.rbac.request.CreateUserReq;
import io.milvus.v2.service.rbac.request.GrantRoleReq;
import io.milvus.v2.service.rbac.request.RevokeRoleReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a role and a user, then grant the role to the user
client.createRole(CreateRoleReq.builder().roleName("db_ro").build());
client.createUser(CreateUserReq.builder().userName("test").password("Milvus-Password-123").build());
client.grantRole(GrantRoleReq.builder().roleName("db_ro").userName("test").build());

// 3. Revoke the role from the user
RevokeRoleReq revokeRoleReq = RevokeRoleReq.builder()
        .roleName("db_ro")
        .userName("test")
        .build();
client.revokeRole(revokeRoleReq);
```
