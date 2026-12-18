---
title: "grantRole() | Java"
slug: /java/java/Authentication-grantRole
sidebar_label: "grantRole()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会向用户授予角色。 | Java"
type: docx
token: YjXDdG9vjoCXmJxnysrci2Y0nZd
sidebar_position: 12
keywords: 
  - 音频相似度搜索
  - 弹性向量 Database
  - Pinecone 与 Milvus 对比
  - Chroma 与 Milvus 对比
  - Zilliz
  - Zilliz Cloud
  - 云
  - grantRole()
  - javaV230
displayed_sidebar: javaSidebar

---

# grantRole()

此操作会向用户授予角色。

```java
public void grantRole(GrantRoleReq request)
```

## 请求语法\{#request-syntax}

```java
grantRole(GrantRoleReq.builder()
    .roleName(String roleName)
    .userName(String userName)
    .build()
)
```

**构建器方法：**

- `roleName(String roleName)`

    要分配的角色名称。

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

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a role and a user
client.createRole(CreateRoleReq.builder().roleName("db_ro").build());
client.createUser(CreateUserReq.builder().userName("test").password("Milvus-Password-123").build());

// 3. Grant the role to the user
GrantRoleReq grantRoleReq = GrantRoleReq.builder()
        .roleName("db_ro")
        .userName("test")
        .build();
client.grantRole(grantRoleReq);
```
