---
title: "dropRole() | Java"
slug: /java/java/Authentication-dropRole
sidebar_label: "dropRole()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会删除自定义角色。 | Java"
type: docx
token: EzGSdmnVYoWJ0WxiglLcoxn2neb
sidebar_position: 8
keywords: 
  - NLP 搜索
  - LLM 幻觉
  - 多模态搜索
  - 向量搜索算法
  - zilliz
  - Zilliz Cloud
  - 云
  - dropRole()
  - javaV230
displayed_sidebar: javaSidebar

---

# dropRole()

此操作会删除自定义角色。

```java
public void dropRole(DropRoleReq request)
```

## 请求语法\{#request-syntax}

```java
dropRole(DropRoleReq.builder()
    .roleName(String roleName)
    .build()
)
```

**构建器方法：**

- `roleName(String roleName)`

    要删除的角色的名称。

- `forceDrop(boolean forceDrop)`

    是否强制删除该角色，即使该角色仍在使用中。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    如果此操作期间发生任何错误，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.CreateRoleReq;
import io.milvus.v2.service.rbac.request.DropRoleReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a role
client.createRole(CreateRoleReq.builder()
        .roleName("test")
        .build());

// 3. Drop the role
DropRoleReq dropRoleReq = DropRoleReq.builder()
        .roleName("test")
        .build();
client.dropRole(dropRoleReq);
```
