---
title: "updatePassword() | Java"
slug: /java/java/Authentication-updatePassword
sidebar_label: "updatePassword()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会更新用户密码，也可以更新用户描述。 | Java"
type: docx
token: AnuCd3jgDojhA8x2kNFcddCynLh
sidebar_position: 20
keywords: 
  - 向量维度
  - ANN 搜索
  - 什么是向量嵌入
  - 向量 Database 教程
  - zilliz
  - zilliz cloud
  - 云
  - updatePassword()
  - javaV230
displayed_sidebar: javaSidebar

---

# updatePassword()

此操作会更新用户密码，也可以更新用户描述。

```java
public void updatePassword(UpdatePasswordReq request)
```

## 请求语法\{#request-syntax}

```java
client.updatePassword(UpdatePasswordReq.builder()
    .userName(String userName)
    .password(String password)
    .newPassword(String newPassword)
    .resetConnection(Boolean resetConnection)
    .description(String description)
    .build()
);
```

**构建器方法：**

- `userName(String userName)`

    **[必需]**

    要更新的用户名称。

- `password(String password)`

    用户当前密码。更改密码时，请将此参数与 `newPassword` 一起提供。

- `newPassword(String newPassword)`

    用户的新密码。更改密码时，请将此参数与 `password` 一起提供。

- `resetConnection(Boolean resetConnection)`

    是否在更新密码后重置当前客户端连接。该值默认为 `false`。

- `description(String description)`

    用户的可选新描述。该值默认为空字符串。

**返回：**

*void*

此操作不返回任何值。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    如果此操作期间发生任何错误，将引发此异常。

## 示例\{#example}

更新用户密码，并可选择重置连接或更改用户描述。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.CreateUserReq;
import io.milvus.v2.service.rbac.request.UpdatePasswordReq;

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

// 3. Update the password
client.updatePassword(UpdatePasswordReq.builder()
    .userName("alice")
    .password("Milvus-Password-123")
    .newPassword("Milvus-Password-456")
    .resetConnection(true)
    .build());
```
