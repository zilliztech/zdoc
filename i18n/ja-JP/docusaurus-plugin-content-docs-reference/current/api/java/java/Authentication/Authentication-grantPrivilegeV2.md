---
title: "grantPrivilegeV2() | Java"
slug: /java/java/Authentication-grantPrivilegeV2
sidebar_label: "grantPrivilegeV2()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、特定のロールに権限または権限グループを付与します。 | Java"
type: docx
token: FQqadrhPqoTo3zxCjRWc6ryUnne
sidebar_position: 11
keywords: 
  - ベクトルデータベース
  - IVF
  - knn
  - 画像検索
  - zilliz
  - zilliz cloud
  - クラウド
  - grantPrivilegeV2()
  - javaV230
displayed_sidebar: javaSidebar

---

# grantPrivilegeV2()

この操作では、特定のロールに権限または権限グループを付与します。

```java
public Void grantPrivilegeV2(GrantPrivilegeReqV2 request)
```

## リクエスト構文\{#request-syntax}

```java
grantPrivilegeV2(GrantPrivilegeReqV2.builder()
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

    指定したロールに付与する権限または権限グループです。設定可能な権限の詳細については、[Grant Privileges or Privilege Group to Roles](https://milvus.io/docs/grant_privileges.md) を参照してください。

- `dbName(String dbName)`

    対象リソースのデータベースです。指定したロールは、指定したデータベース内で指定した権限にアクセスできます。

- `collectionName(String collectionName)`

    指定したデータベース内の対象リソースコレクションです。指定したロールは、指定したコレクション内で指定した権限にアクセスできます。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生すると、この例外がスローされます。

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

// 3. Grant privilege or privilege group
GrantPrivilegeReqV2 grantPrivilegeReqV2 = GrantPrivilegeReqV2.builder()
    .roleName("my_role")
    .privilege("Search")
    .dbName("my_db")
    .collectionName("my_collection")
    .build();

client.grantPrivilegeV2(grantPrivilegeReqV2);
```
