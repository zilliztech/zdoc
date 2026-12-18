---
title: "revokeRole() | Java"
slug: /java/java/Authentication-revokeRole
sidebar_label: "revokeRole()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会撤销分配给用户的角色。 | Java"
type: docx
token: H5vPdKb4botW9IxeVC1cNyOJnSf
sidebar_position: 19
keywords: 
  - 视频搜索
  - AI 幻觉
  - AI 智能体
  - 语义搜索
  - zilliz
  - zilliz cloud
  - 云
  - revokeRole()
  - javaV230
displayed_sidebar: javaSidebar

---

# revokeRole()

此操作会撤销分配给用户的角色。

```java
public void revokeRole(RevokeRoleReq request)
```

## 请求语法\{#request-syntax}

```java
revokeRole(RevokeRoleReq.builder()
    .roleName(String roleName)
    .userName(String userName)
    .build()
)
```

**构建器方法：**

- `roleName(String roleName)`

    要撤销的角色名称。

- `userName(String userName)`

    现有用户的名称。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    在执行此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.CreateRoleReq;
import io.milvus.v2.service.rbac.request.CreateUserReq;
import io.milvus.v2.service.rbac.request.GrantRoleReq;
import io.milvus.v2.service.rbac.request.RevokeRoleReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a role and a user, then grant the role to the user
client.createRole(CreateRoleReq.builder().roleName("db_ro").build());
client.createUser(CreateUserReq.builder().userName("test").password("Milvus-Password-123").build());
client.grantRole(GrantRoleReq.builder().roleName("db_ro").userName("test").build());

// 3. Revoke the role from the user
RevokeRoleReq revokeRoleReq = RevokeRoleReq.builder()
        .roleName("db_ro")
        .userName("test")
        .build();
client.revokeRole(revokeRoleReq);
```
