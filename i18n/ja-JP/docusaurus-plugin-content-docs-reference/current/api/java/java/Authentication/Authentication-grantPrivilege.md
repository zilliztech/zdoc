---
title: "grantPrivilege() | Java"
slug: /java/java/Authentication-grantPrivilege
sidebar_label: "grantPrivilege()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ロールに権限を割り当てます。 | Java"
type: docx
token: LcitdP8NuoIahexCUMQcOgg2nYg
sidebar_position: 10
keywords: 
  - 画像類似検索
  - コンテキストウィンドウ
  - 自然言語検索
  - 類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - grantPrivilege()
  - javaV230
displayed_sidebar: javaSidebar

---

# grantPrivilege()

この操作は、ロールに権限を割り当てます。

```java
public void grantPrivilege(GrantPrivilegeReq request)
```

## リクエスト構文\{#request-syntax}

```java
grantPrivilege(GrantPrivilegeReq.builder()
    .roleName(String roleName)
    .dbName(String dbName)
    .objectType(String objectType)
    .privilege(String privilege)
    .objectName(String objectName)
    .build()
)
```

**ビルダーメソッド：**

- `roleName(String roleName)`

    権限を割り当てるロールの名前です。

- `dbName(String dbName)`

    権限を適用するデータベースの名前です。省略した場合、現在のデータベースがデフォルトになります。

- `objectType(String objectType)`

    権限を割り当てるオブジェクトのタイプです。

    指定可能な値：

    - **Global**：システム全体のオブジェクトです。ユーザーが、すべてのコレクション、ユーザー、またはシステム全体の設定に影響する操作を実行できるようにします。**objectType** が **Global** に設定されている場合は、**objectName** をワイルドカード（**&ast;**）に設定し、指定されたタイプのすべてのオブジェクトを示します。

    - **コレクション**：コレクション固有のオブジェクトです。ユーザーが、特定のコレクション内で、インデックスの作成、データのロード、データの挿入や削除、データのクエリなどの操作を実行できるようにします。

    - **User**：ユーザー管理に関連するオブジェクトです。ユーザーが、データベースユーザーの認証情報やロールの管理、ユーザー認証情報の更新、ユーザー詳細の表示などの操作を実行できるようにします。

- `privilege(String privilege)`

    割り当てる権限の名前です。

    詳細については、[Users and Roles](https://milvus.io/docs/users_and_roles.md) ページの表にある **Privilege name** 列を参照してください。

- `objectName(String objectName)`

    アクセスを制御するオブジェクトの名前です。たとえば、オブジェクトタイプが **コレクション** の場合は、オブジェクト名はコレクションの名前です。オブジェクトタイプが **User** の場合は、オブジェクト名はデータベースユーザーの名前です。

    **object_type** が **Global** に設定されている場合は、**object_name** をワイルドカード（**&ast;**）に設定し、指定されたタイプのすべてのオブジェクトを示します。詳細については、[Users and Roles](https://milvus.io/docs/users_and_roles.md) ページの表にある Relevant API 列を参照してください。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.CreateRoleReq;
import io.milvus.v2.service.rbac.request.GrantPrivilegeReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a role
client.createRole(CreateRoleReq.builder().roleName("db_rw").build());

// 3. Grant privileges
GrantPrivilegeReq grantPrivilegeReq = GrantPrivilegeReq.builder()
        .roleName("db_rw")
        .objectType("Global")
        .objectName("*")
        .privilege("DescribeCollection")
        .build();
client.grantPrivilege(grantPrivilegeReq);
```
