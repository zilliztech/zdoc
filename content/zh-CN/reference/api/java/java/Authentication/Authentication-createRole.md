---
title: "createRole() | Java"
slug: /java/java/Authentication-createRole
sidebar_label: "createRole()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会创建一个角色，并可选地存储该角色的描述。 | Java"
type: docx
token: IzfldHDU4o8dDRx377ecqJmlnSf
sidebar_position: 3
keywords: 
  - 问答系统
  - LLM 作为评判器
  - 混合向量搜索
  - 视频去重
  - Zilliz
  - Zilliz Cloud
  - 云
  - createRole()
  - javaV230
displayed_sidebar: javaSidebar

---

# createRole()

此操作会创建一个角色，并可选地存储该角色的描述。

```java
public void createRole(CreateRoleReq request)
```

## 请求语法\{#request-syntax}

```java
client.createRole(CreateRoleReq.builder()
    .roleName(String roleName)
    .description(String description)
    .build()
);
```

**构建器方法：**

- `roleName(String roleName)`

    **[必需]**

    要创建的角色名称。

- `description(String description)`

    角色的可选描述。该值默认为空字符串。

**返回：**

*void*

此操作不返回任何值。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    如果此操作期间发生任何错误，将引发此异常。

## 示例\{#example}

创建一个带有可选描述的角色。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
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
```
