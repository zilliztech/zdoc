---
title: "alterRole() | Java"
slug: /java/java/Authentication-alterRole
sidebar_label: "alterRole()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation updates the description of an existing role. | Java"
type: docx
token: Ufpqdh2gaossHmxZ4CacIO0Hnyc
sidebar_position: 21
keywords: 
  - LLMs
  - Machine Learning
  - RAG
  - NLP
  - zilliz
  - zilliz cloud
  - cloud
  - alterRole()
  - javaV230
displayed_sidebar: javaSidebar

---

# alterRole()

This operation updates the description of an existing role.

```java
public void alterRole(AlterRoleReq request)
```

## Request Syntax\{#request-syntax}

```java
client.alterRole(AlterRoleReq.builder()
    .roleName(String roleName)
    .description(String description)
    .build()
);
```

**BUILDER METHODS:**

- `roleName(String roleName)`

    **[REQUIRED]**

    The name of the role to update.

- `description(String description)`

    The new description of the role. Use an empty string to clear the description.

**RETURNS:**

*void*

This operation returns no value.

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

Updates the description of an existing role.

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.AlterRoleReq;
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

// 3. Alter the role description
client.alterRole(AlterRoleReq.builder()
    .roleName("analyst")
    .description("Read-only analytics role v2")
    .build());
```
