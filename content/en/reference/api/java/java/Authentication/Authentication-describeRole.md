---
title: "describeRole() | Java"
slug: /java/java/Authentication-describeRole
sidebar_label: "describeRole()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation returns the privileges granted to a role and the role description. | Java"
type: docx
token: ZmeDd4zoPo7EynxnyGOckvzvnsh
sidebar_position: 5
keywords: 
  - Video search
  - AI Hallucination
  - AI Agent
  - semantic search
  - zilliz
  - zilliz cloud
  - cloud
  - describeRole()
  - javaV230
displayed_sidebar: javaSidebar

---

# describeRole()

This operation returns the privileges granted to a role and the role description.

```java
public DescribeRoleResp describeRole(DescribeRoleReq request)
```

## Request Syntax\{#request-syntax}

```java
DescribeRoleResp resp = client.describeRole(DescribeRoleReq.builder()
    .roleName(String roleName)
    .build()
);
```

**BUILDER METHODS:**

- `roleName(String roleName)`

    **[REQUIRED]**

    The name of the role to describe.

- `dbName(String dbName)`

    The name of the database that the role applies to. Defaults to the current database when omitted.

**RETURN TYPE:**

*DescribeRoleResp*

**RETURNS:**

A **DescribeRoleResp** object that contains `roleName`, `grantInfos`, and `description`.

- `getRoleName()` (*String*)

    The name of the role.

- `getGrantInfos()` (*List\<GrantInfo\>*)

    The privilege grants of the role. Each **GrantInfo** has the following getters:

    - `getObjectType()` (*String*)

        The type of the object to which the privilege applies.

    - `getObjectName()` (*String*)

        The name of the object to which the privilege applies.

    - `getRoleName()` (*String*)

        The name of the role.

    - `getGrantor()` (*String*)

        The user who granted the privilege.

    - `getPrivilege()` (*String*)

        The granted privilege.

    - `getDbName()` (*String*)

        The name of the database.

- `getDescription()` (*String*)

    The description of the role.

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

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
