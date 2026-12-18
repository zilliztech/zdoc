---
title: "listPrivilegeGroups() | Java"
slug: /java/java/Authentication-listPrivilegeGroups
sidebar_label: "listPrivilegeGroups()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、すべての権限グループを一覧表示します。 | Java"
type: docx
token: AxcldAxjAocxVVxW6WgcIu6Lnsd
sidebar_position: 13
keywords: 
  - AI チャットボット
  - コサイン距離
  - ベクトルデータベースとは
  - ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - listPrivilegeGroups()
  - javaV230
displayed_sidebar: javaSidebar

---

# listPrivilegeGroups()

この操作では、すべての権限グループを一覧表示します。

```java
public ListPrivilegeGroupsResp listPrivilegeGroups(ListPrivilegeGroupsReq request)
```

## リクエスト構文\{#request-syntax}

```java
listPrivilegeGroups(ListPrivilegeGroupsReq.builder()
    .build()
)
```

**戻り値の型：**

*ListPrivilegeGroupsResp*

**戻り値：**

**ListPrivilegeGroupsResp** オブジェクトには、以下のゲッターが含まれています。

- `getPrivilegeGroups()` (*List&lt;PrivilegeGroup&gt;*)

    権限グループの一覧です。各権限グループは **PrivilegeGroup** オブジェクトです。

    - `getGroupName()` (String)

        現在の権限グループの名前です。

    - `getPrivileges()` (List&lt;String&gt;)

        現在の権限グループに追加された権限です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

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
