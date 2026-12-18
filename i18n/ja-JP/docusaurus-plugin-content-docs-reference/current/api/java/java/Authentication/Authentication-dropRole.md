---
title: "dropRole() | Java"
slug: /java/java/Authentication-dropRole
sidebar_label: "dropRole()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作はカスタムロールを削除します。 | Java"
type: docx
token: EzGSdmnVYoWJ0WxiglLcoxn2neb
sidebar_position: 8
keywords: 
  - NLP 検索
  - LLM ハルシネーション
  - マルチモーダル検索
  - ベクトル検索アルゴリズム
  - zilliz
  - zilliz cloud
  - クラウド
  - dropRole()
  - javaV230
displayed_sidebar: javaSidebar

---

# dropRole()

この操作はカスタムロールを削除します。

```java
public void dropRole(DropRoleReq request)
```

## リクエスト構文\{#request-syntax}

```java
dropRole(DropRoleReq.builder()
    .roleName(String roleName)
    .build()
)
```

**ビルダーメソッド：**

- `roleName(String roleName)`

    削除するロールの名前です。

- `forceDrop(boolean forceDrop)`

    ロールがまだ使用中であっても、強制的に削除するかどうかを指定します。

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
import io.milvus.v2.service.rbac.request.DropRoleReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a role
client.createRole(CreateRoleReq.builder()
        .roleName("test")
        .build());

// 3. Drop the role
DropRoleReq dropRoleReq = DropRoleReq.builder()
        .roleName("test")
        .build();
client.dropRole(dropRoleReq);
```
