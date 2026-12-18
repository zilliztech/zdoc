---
title: "describeRole() | Java"
slug: /java/java/Authentication-describeRole
sidebar_label: "describeRole()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会返回授予该角色的权限和角色描述。 | Java"
type: docx
token: ZmeDd4zoPo7EynxnyGOckvzvnsh
sidebar_position: 5
keywords: 
  - 视频搜索
  - AI 幻觉
  - AI 智能体
  - 语义搜索
  - zilliz
  - zilliz cloud
  - 云
  - describeRole()
  - javaV230
displayed_sidebar: javaSidebar

---

# describeRole()

此操作会返回授予该角色的权限和角色描述。

```java
public DescribeRoleResp describeRole(DescribeRoleReq request)
```

## 请求语法\{#request-syntax}

```java
DescribeRoleResp resp = client.describeRole(DescribeRoleReq.builder()
    .roleName(String roleName)
    .build()
);
```

**构建器方法：**

- `roleName(String roleName)`

    **[必需]**

    要描述的角色名称。

- `dbName(String dbName)`

    该角色所适用的 Database 名称。省略时，该值默认为当前 Database。

**返回类型：**

*DescribeRoleResp*

**返回：**

一个包含 `roleName`、`grantInfos` 和 `description` 的 **DescribeRoleResp** 对象。

- `getRoleName()` (*String*)

    角色的名称。

- `getGrantInfos()` (*List\<GrantInfo\>*)

    角色已获授予的权限。每个 **GrantInfo** 都有以下 getter：

    - `getObjectType()` (*String*)

        权限所适用的对象类型。

    - `getObjectName()` (*String*)

        权限所适用的对象名称。

    - `getRoleName()` (*String*)

        角色的名称。

    - `getGrantor()` (*String*)

        授予该权限的用户。

    - `getPrivilege()` (*String*)

        已授予的权限。

    - `getDbName()` (*String*)

        Database 的名称。

- `getDescription()` (*String*)

    角色的描述。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作过程中发生任何错误时，将引发此异常。

## 示例\{#example}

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
