---
title: "listPrivilegeGroups() | Java"
slug: /java/java/Authentication-listPrivilegeGroups
sidebar_label: "listPrivilegeGroups()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出所有权限组。 | Java"
type: docx
token: AxcldAxjAocxVVxW6WgcIu6Lnsd
sidebar_position: 13
keywords: 
  - AI 聊天机器人
  - 余弦距离
  - 什么是向量 Database
  - 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - listPrivilegeGroups()
  - javaV230
displayed_sidebar: javaSidebar

---

# listPrivilegeGroups()

此操作会列出所有权限组。

```java
public ListPrivilegeGroupsResp listPrivilegeGroups(ListPrivilegeGroupsReq request)
```

## 请求语法\{#request-syntax}

```java
listPrivilegeGroups(ListPrivilegeGroupsReq.builder()
    .build()
)
```

**返回类型：**

*ListPrivilegeGroupsResp*

**返回：**

一个 **ListPrivilegeGroupsResp** 对象包含以下 getter：

- `getPrivilegeGroups()`（*List&lt;PrivilegeGroup&gt;*）

    一个权限组列表，其中每个权限组都是一个 **PrivilegeGroup** 对象。

    - `getGroupName()`（String）

        当前权限组的名称。

    - `getPrivileges()`（List&lt;String&gt;）

        已添加到当前权限组的权限。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.PrivilegeGroup;
import io.milvus.v2.service.rbac.request.CreatePrivilegeGroupReq;
import io.milvus.v2.service.rbac.request.ListPrivilegeGroupsReq;
import io.milvus.v2.service.rbac.response.ListPrivilegeGroupsResp;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a privilege group
client.createPrivilegeGroup(CreatePrivilegeGroupReq.builder().groupName("read_only").build());

// 3. List privilege groups
ListPrivilegeGroupsReq listPrivilegeGroupsReq = ListPrivilegeGroupsReq.builder()
        .build();

ListPrivilegeGroupsResp resp = client.listPrivilegeGroups(listPrivilegeGroupsReq);
List<PrivilegeGroup> groups = resp.getPrivilegeGroups();
for (PrivilegeGroup group : groups) {
    System.out.println(group.getGroupName() + group.getPrivileges());
}
```
