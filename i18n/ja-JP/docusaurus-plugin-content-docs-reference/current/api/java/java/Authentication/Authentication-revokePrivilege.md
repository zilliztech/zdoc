---
title: "revokePrivilege() | Java"
slug: /java/java/Authentication-revokePrivilege
sidebar_label: "revokePrivilege()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ロールにすでに割り当てられている権限を取り消します。 | Java"
type: docx
token: SOiMdD68wohoLqxFmltc6vwDnTf
sidebar_position: 17
keywords: 
  - 最近傍検索
  - Agentic RAG
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - zilliz
  - zilliz cloud
  - クラウド
  - revokePrivilege()
  - javaV230
displayed_sidebar: javaSidebar

---

# revokePrivilege()

この操作は、ロールにすでに割り当てられている権限を取り消します。

```java
public void revokePrivilege(RevokePrivilegeReq request)
```

## リクエスト構文\{#request-syntax}

```java
revokePrivilege(RevokePrivilegeReq.builder()
    .dbName(String databaseName)
    .roleName(String roleName)
    .objectType(String objectType)
    .privilege(String privilege)
    .objectName(String objectName)
    .build()
)
```

**ビルダーメソッド：**

- `dbName(String databaseName)`

    データベースの名前です。

    このパラメーターは省略可能です。このパラメーターを設定すると、権限の取り消しは指定したデータベース内に制限されます。

- `objectName(String objectName)`

    アクセスを制御するオブジェクトの名前です。たとえば、オブジェクトタイプが **コレクション** の場合は、オブジェクト名はコレクションの名前です。オブジェクトタイプが **User** の場合は、オブジェクト名はデータベースユーザーの名前です。

    **object_type** が **Global** に設定されている場合は、**object_name** をワイルドカード（**&ast;**）に設定し、指定されたタイプのすべてのオブジェクトを示します。詳細については、[Users and Roles](https://milvus.io/docs/users_and_roles.md) ページの表にある Relevant API 列を参照してください。

- `objectType(String objectType)`

    権限を取り消すオブジェクトのタイプです。

    指定可能な値：

    - **Global**：システム全体のオブジェクトです。ユーザーが、すべてのコレクション、ユーザー、またはシステム全体の設定に影響する操作を実行できるようにします。**object_type** が **Global** に設定されている場合は、**object_name** をワイルドカード（**&ast;**）に設定し、指定されたタイプのすべてのオブジェクトを示します。

    - **コレクション**：コレクション固有のオブジェクトです。ユーザーが、特定のコレクション内で、インデックスの作成、データのロード、データの挿入や削除、データのクエリなどの操作を実行できるようにします。

    - **User**：ユーザー管理に関連するオブジェクトです。ユーザーが、データベースユーザーの認証情報やロールの管理、ユーザー認証情報の更新、ユーザー詳細の表示などの操作を実行できるようにします。

- `privilege(String privilege)`

    割り当てる権限の名前です。

    詳細については、[Users and Roles](https://milvus.io/docs/users_and_roles.md) ページの表にある **Privilege name** 列を参照してください。

- `roleName(String roleName)`

    権限を取り消すロールの名前です。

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
import io.milvus.v2.service.rbac.request.RevokePrivilegeReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a role and grant a privilege
client.createRole(CreateRoleReq.builder().roleName("db_rw").build());
client.grantPrivilege(GrantPrivilegeReq.builder()
        .roleName("db_rw")
        .objectType("Global")
        .objectName("*")
        .privilege("DescribeCollection")
        .build());

// 3. Revoke the privilege
RevokePrivilegeReq revokePrivilegeReq = RevokePrivilegeReq.builder()
        .roleName("db_rw")
        .privilege("DescribeCollection")
        .objectName("*")
        .objectType("Global")
        .build();
client.revokePrivilege(revokePrivilegeReq);
```
