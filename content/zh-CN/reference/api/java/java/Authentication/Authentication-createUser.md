---
title: "createUser() | Java"
slug: /java/java/Authentication-createUser
sidebar_label: "createUser()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会创建一个用户，并可选地存储该用户的描述。 | Java"
type: docx
token: DMr4dKSItoNvtYx2XFscQA8RnWf
sidebar_position: 4
keywords: 
  - Serverless 向量 Database
  - Milvus 开源
  - Milvus 如何工作
  - Zilliz 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - createUser()
  - javaV230
displayed_sidebar: javaSidebar

---

# createUser()

此操作会创建一个用户，并可选地存储该用户的描述。

```java
public void createUser(CreateUserReq request)
```

## 请求语法\{#request-syntax}

```java
client.createUser(CreateUserReq.builder()
    .userName(String userName)
    .password(String password)
    .description(String description)
    .build()
);
```

**构建器方法：**

- `userName(String userName)`

    **[必需]**

    要创建的用户名称。

- `password(String password)`

    **[必需]**

    用户的密码。

- `description(String description)`

    用户的可选描述。该值默认为空字符串。

**返回：**

*void*

此操作不返回任何值。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    如果此操作期间发生任何错误，将引发此异常。

## 示例\{#example}

创建一个带有凭据和可选描述的用户。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.CreateUserReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a user
client.createUser(CreateUserReq.builder()
    .userName("alice")
    .password("Milvus-Password-123")
    .description("Analytics user")
    .build());
```
