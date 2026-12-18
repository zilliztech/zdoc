---
title: "revokePrivilegeV2() | Java"
slug: /java/java/Authentication-revokePrivilegeV2
sidebar_label: "revokePrivilegeV2()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、特定のロールから権限または権限グループを取り消します。 | Java"
type: docx
token: Ai9jdBRUdoOaD4xOrtAcrwj2nEe
sidebar_position: 18
keywords: 
  - 自然言語検索
  - 類似検索
  - マルチモーダル RAG
  - LLM ハルシネーション
  - zilliz
  - zilliz cloud
  - クラウド
  - revokePrivilegeV2()
  - javaV230
displayed_sidebar: javaSidebar

---

# revokePrivilegeV2()

この操作では、特定のロールから権限または権限グループを取り消します。

```java
public Void revokePrivilegeV2(RevokePrivilegeReqV2 request)
```

## リクエスト構文\{#request-syntax}

```java
revokePrivilegeV2(RevokePrivilegeReqV2.builder()
    .roleName(String roleName)
    .privilege(String privilege)
    .dbName(String dbName)
    .collectionName(String collectionName)
    .build()
)
```

**ビルダーメソッド：**

- `roleName(String roleName)`

    対象ロールの名前です。

- `privilege(String privilege)`

    指定したロールから取り消す権限または権限グループです。設定可能な権限の詳細については、[Grant Privileges or Privilege Group to Roles](https://milvus.io/docs/grant_privileges.md) を参照してください。

- `dbName(String dbName)`

    対象リソースのデータベースです。この操作後、指定したロールは、指定したデータベース内で指定した権限にアクセスできなくなります。

- `collectionName(String collectionName)`

    指定したデータベース内の対象リソースコレクションです。この操作後、指定したロールは、指定したコレクション内で指定した権限にアクセスできなくなります。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.rbac.request.CreateRoleReq;
import io.milvus.v2.service.rbac.request.GrantPrivilegeReqV2;
import io.milvus.v2.service.rbac.request.RevokePrivilegeReqV2;
import java.util.Collections;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a database, a collection, and a role
client.createDatabase(io.milvus.v2.service.database.request.CreateDatabaseReq.builder().databaseName("my_db").build());
client.useDatabase("my_db");
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(IndexParam.builder().fieldName("vector").metricType(IndexParam.MetricType.COSINE).build()))
        .build());
client.createRole(CreateRoleReq.builder().roleName("my_role").build());

// 3. Grant a privilege to the role
client.grantPrivilegeV2(GrantPrivilegeReqV2.builder()
    .roleName("my_role")
    .privilege("Search")
    .dbName("my_db")
    .collectionName("my_collection")
    .build());

// 4. Revoke privilege or privilege group
RevokePrivilegeReqV2 revokePrivilegeReqV2 = RevokePrivilegeReqV2.builder()
    .roleName("my_role")
    .privilege("Search")
    .dbName("my_db")
    .collectionName("my_collection")
    .build();

client.revokePrivilegeV2(revokePrivilegeReqV2);
```
