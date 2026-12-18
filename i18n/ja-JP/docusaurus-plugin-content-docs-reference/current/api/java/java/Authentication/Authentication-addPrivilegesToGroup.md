---
title: "addPrivilegesToGroup() | Java"
slug: /java/java/Authentication-addPrivilegesToGroup
sidebar_label: "addPrivilegesToGroup()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、特定の権限グループに権限を追加します。 | Java"
type: docx
token: Zk2sduIEOoytTDxSFy0cUxiinpg
sidebar_position: 1
keywords: 
  - Zilliz
  - Milvus ベクトルデータベース
  - Milvus DB
  - Milvus ベクトル DB
  - zilliz
  - zilliz cloud
  - クラウド
  - addPrivilegesToGroup()
  - javaV230
displayed_sidebar: javaSidebar

---

# addPrivilegesToGroup()

この操作は、特定の権限グループに権限を追加します。

```java
public Void addPrivilegesToGroup(AddPrivilegesToGroupReq request)
```

## リクエスト構文\{#request-syntax}

```java
addPrivilegesToGroup(AddPrivilegesToGroupReq.builder()
    .groupName(String groupName)
    .privileges(List<String> privileges)
    .build()
)
```

**ビルダーメソッド：**

- `groupName(String groupName)`

    対象の権限グループの名前です。

- `privileges(List<String> privileges)`

    指定された権限グループに追加する権限です。利用可能な権限の詳細については、[Grant Privileges or Privilege Group to Roles](https://milvus.io/docs/grant_privileges.md) を参照してください。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.rbac.request.AddPrivilegesToGroupReq;
import io.milvus.v2.service.rbac.request.CreatePrivilegeGroupReq;
import java.util.ArrayList;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a privilege group
client.createPrivilegeGroup(CreatePrivilegeGroupReq.builder().groupName("read_only").build());

// 3. Add privileges to the group
List<String> privileges = new ArrayList<>();
privileges.add("Query");
privileges.add("Search");

AddPrivilegesToGroupReq addPrivilegesToGroupReq = AddPrivilegesToGroupReq.builder()
        .groupName("read_only")
        .privileges(privileges)
        .build();

client.addPrivilegesToGroup(addPrivilegesToGroupReq);
```
