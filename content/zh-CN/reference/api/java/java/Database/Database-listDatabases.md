---
title: "listDatabases() | Java"
slug: /java/java/Database-listDatabases
sidebar_label: "listDatabases()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出所有 Database 名称。 | Java"
type: docx
token: X2dbdeazuofnEVxVQtgcBHujnvf
sidebar_position: 6
keywords: 
  - LLM 评估
  - 稀疏 vs 稠密
  - 稠密向量
  - 分层可导航小世界
  - zilliz
  - zilliz cloud
  - 云
  - listDatabases()
  - javaV230
displayed_sidebar: javaSidebar

---

# listDatabases()

此操作会列出所有 Database 名称。

```java
public ListDatabasesResp listDatabases()
```

**返回类型：**

*ListDatabasesResp*

**返回类型：**

*ListDatabasesResp*

**返回：**

一个 **ListDatabasesResp** 对象包含所有 Database 名称的列表。

- `getDatabaseNames()`（*List\<String\>*）

    集群中所有 Database 的名称。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.database.response.ListDatabasesResp;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. List databases
ListDatabasesResp listDatabasesResp = client.listDatabases();
List<String> dbNames = listDatabasesResp.getDatabaseNames();
```
