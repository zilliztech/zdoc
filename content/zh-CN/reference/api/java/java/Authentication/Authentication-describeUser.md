---
title: "describeUser() | Java"
slug: /java/java/Authentication-describeUser
sidebar_label: "describeUser()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会返回分配给用户的角色和用户描述。 | Java"
type: docx
token: TR9OdLX5PoMZbMx4l2tcWKVmn3b
sidebar_position: 6
keywords: 
  - AI 聊天机器人
  - 余弦距离
  - 什么是向量 Database
  - vectordb
  - zilliz
  - zilliz cloud
  - 云
  - describeUser()
  - javaV230
displayed_sidebar: javaSidebar

---

# describeUser()

此操作会返回分配给用户的角色和用户描述。

```java
public DescribeUserResp describeUser(DescribeUserReq request)
```

## 请求语法\{#request-syntax}

```java
DescribeUserResp resp = client.describeUser(DescribeUserReq.builder()
    .userName(String userName)
    .build()
);
```

**构建器方法：**

- `userName(String userName)`

    **[必需]**

    要描述的用户名称。

**返回类型：**

*DescribeUserResp*

**返回：**

一个包含 `userName`、`roles` 和 `description` 的 **DescribeUserResp** 对象。

- `getUserName()`（*String*）

    用户名称。

- `getRoles()`（*List\<String\>*）

    分配给该用户的角色。

- `getDescription()`（*String*）

    用户的描述。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作过程中发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.CreateUserReq;
import io.milvus.v2.service.rbac.request.DescribeUserReq;
import io.milvus.v2.service.rbac.response.DescribeUserResp;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a user
client.createUser(CreateUserReq.builder()
    .userName("analyst_user")
    .password("Milvus-Password-123")
    .description("Analytics user")
    .build());

// 3. Describe the user
DescribeUserResp resp = client.describeUser(DescribeUserReq.builder()
    .userName("analyst_user")
    .build());
System.out.println(resp.getDescription());
```
