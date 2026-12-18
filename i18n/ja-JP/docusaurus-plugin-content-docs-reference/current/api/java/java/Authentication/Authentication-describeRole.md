---
title: "describeRole() | Java"
slug: /java/java/Authentication-describeRole
sidebar_label: "describeRole()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ロールに付与された権限とロールの説明を返します。 | Java"
type: docx
token: ZmeDd4zoPo7EynxnyGOckvzvnsh
sidebar_position: 5
keywords: 
  - 動画検索
  - AI ハルシネーション
  - AI エージェント
  - セマンティック検索
  - zilliz
  - zilliz cloud
  - クラウド
  - describeRole()
  - javaV230
displayed_sidebar: javaSidebar

---

# describeRole()

この操作は、ロールに付与された権限とロールの説明を返します。

```java
public DescribeRoleResp describeRole(DescribeRoleReq request)
```

## リクエスト構文\{#request-syntax}

```java
DescribeRoleResp resp = client.describeRole(DescribeRoleReq.builder()
    .roleName(String roleName)
    .build()
);
```

**ビルダーメソッド：**

- `roleName(String roleName)`

    **[必須]**

    詳細を取得するロールの名前です。

- `dbName(String dbName)`

    ロールが適用されるデータベースの名前です。省略した場合は、現在のデータベースが既定値になります。

**戻り値の型：**

*DescribeRoleResp*

**戻り値：**

`roleName`、`grantInfos`、`description` を含む **DescribeRoleResp** オブジェクトです。

- `getRoleName()` (*String*)

    ロールの名前です。

- `getGrantInfos()` (*List\<GrantInfo\>*)

    ロールの権限付与情報です。各 **GrantInfo** には、以下のゲッターがあります。

    - `getObjectType()` (*String*)

        権限が適用されるオブジェクトの種類です。

    - `getObjectName()` (*String*)

        権限が適用されるオブジェクトの名前です。

    - `getRoleName()` (*String*)

        ロールの名前です。

    - `getGrantor()` (*String*)

        権限を付与したユーザーです。

    - `getPrivilege()` (*String*)

        付与された権限です。

    - `getDbName()` (*String*)

        データベースの名前です。

- `getDescription()` (*String*)

    ロールの説明です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.CreateRoleReq;
import io.milvus.v2.service.rbac.request.DescribeRoleReq;
import io.milvus.v2.service.rbac.response.DescribeRoleResp;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a role
client.createRole(CreateRoleReq.builder()
    .roleName("analytics_reader")
    .description("Read-only analytics role")
    .build());

// 3. Describe the role
DescribeRoleResp resp = client.describeRole(DescribeRoleReq.builder()
    .roleName("analytics_reader")
    .build());
System.out.println(resp.getDescription());
```
