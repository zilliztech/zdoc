---
title: "updateUser() | Java"
slug: /java/java/Authentication-updateUser
sidebar_label: "updateUser()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会更新现有用户的描述，且不会更改用户密码。 | Java"
type: docx
token: AAudd8xDRoRfNLx6OpgcsfkpnVb
sidebar_position: 22
keywords: 
  - 开源向量 Database
  - 向量索引
  - 开源向量 Database
  - 开源向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - updateUser()
  - javaV230
displayed_sidebar: javaSidebar

---

# updateUser()

此操作会更新现有用户的描述，且不会更改用户密码。

```java
public void updateUser(UpdateUserReq request)
```

## 请求语法\{#request-syntax}

```java
client.updateUser(UpdateUserReq.builder()
    .userName(String userName)
    .description(String description)
    .build()
);
```

**构建器方法：**

- `userName(String userName)`

    **[必需]**

    要更新的用户的名称。

- `description(String description)`

    用户的新描述。使用空字符串可清除该描述。

**返回：**

*void*

此操作不返回任何值。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

更新现有用户的描述。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.CreateUserReq;
import io.milvus.v2.service.rbac.request.UpdateUserReq;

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

// 3. Update the user description
client.updateUser(UpdateUserReq.builder()
    .userName("alice")
    .description("Senior analytics user")
    .build());
```
