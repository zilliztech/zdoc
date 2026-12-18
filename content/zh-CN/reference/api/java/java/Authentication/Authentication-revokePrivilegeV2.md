---
title: "revokePrivilegeV2() | Java"
slug: /java/java/Authentication-revokePrivilegeV2
sidebar_label: "revokePrivilegeV2()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会从特定角色中撤销权限或权限组。 | Java"
type: docx
token: Ai9jdBRUdoOaD4xOrtAcrwj2nEe
sidebar_position: 18
keywords: 
  - 自然语言搜索
  - 相似度搜索
  - 多模态 RAG
  - LLM 幻觉
  - Zilliz
  - Zilliz Cloud
  - 云
  - revokePrivilegeV2()
  - javaV230
displayed_sidebar: javaSidebar

---

# revokePrivilegeV2()

此操作会从特定角色中撤销权限或权限组。

```java
public Void revokePrivilegeV2(RevokePrivilegeReqV2 request)
```

## 请求语法\{#request-syntax}

```java
revokePrivilegeV2(RevokePrivilegeReqV2.builder()
    .roleName(String roleName)
    .privilege(String privilege)
    .dbName(String dbName)
    .collectionName(String collectionName)
    .build()
)
```

**构建器方法：**

- `roleName(String roleName)`

    目标角色的名称。

- `privilege(String privilege)`

    要从指定角色撤销的权限或权限组。有关可用权限的详细信息，请参见 [向角色授予权限或权限组](https://milvus.io/docs/grant_privileges.md)。

- `dbName(String dbName)`

    目标资源 Database。此操作后，指定角色将无法在指定 Database 内访问指定权限。

- `collectionName(String collectionName)`

    指定 Database 中的目标资源 Collection。此操作后，指定角色将无法在指定 Collection 内访问指定权限。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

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
