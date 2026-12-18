---
title: "grantPrivilegeV2() | Java"
slug: /java/java/Authentication-grantPrivilegeV2
sidebar_label: "grantPrivilegeV2()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation grants privileges or privilege groups to a specific role. | Java"
type: docx
token: FQqadrhPqoTo3zxCjRWc6ryUnne
sidebar_position: 11
keywords: 
  - vector database
  - IVF
  - knn
  - Image Search
  - zilliz
  - zilliz cloud
  - cloud
  - grantPrivilegeV2()
  - javaV230
displayed_sidebar: javaSidebar

---

# grantPrivilegeV2()

This operation grants privileges or privilege groups to a specific role.

```java
public Void grantPrivilegeV2(GrantPrivilegeReqV2 request)
```

## Request Syntax\{#request-syntax}

```java
grantPrivilegeV2(GrantPrivilegeReqV2.builder()
    .roleName(String roleName)
    .privilege(String privilege)
    .dbName(String dbName)
    .collectionName(String collectionName)
    .build()
)
```

**BUILDER METHODS:**

- `roleName(String roleName)`

    The name of the target role.

- `privilege(String privilege)`

    The privilege or privilege group to be granted to the specified role. For details on possible privileges, refer to [Grant Privileges or Privilege Group to Roles](https://milvus.io/docs/grant_privileges.md).

- `dbName(String dbName)`

    The target resource database. The specified role has access to the specified privileges within the specified database.

- `collectionName(String collectionName)`

    The target resource collection in the specified database. The specified role has access to the specified privileges within the specified collection.

**RETURNS:**

*void*

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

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
