---
title: "currentUsedDatabase() | Java"
slug: /java/java/Database-currentUsedDatabase
sidebar_label: "currentUsedDatabase()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作返回此客户端当前正在使用的 Database 名称。 | Java"
type: docx
token: UCpTdpkNEoHDyjxxCqqcZLSXnAe
sidebar_position: 8
keywords: 
  - 向量 Database 对比
  - OpenAI 向量 Database
  - 自然语言处理 Database
  - 低成本向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - currentUsedDatabase()
  - javaV230
displayed_sidebar: javaSidebar

---

# currentUsedDatabase()

此操作返回此客户端当前正在使用的 Database 名称。

```java
public String currentUsedDatabase()
```

**返回类型：**

*String*

**返回：**

当前处于活动状态的 Database 名称。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Get the current database in use
String dbName = client.currentUsedDatabase();
System.out.println("Current database: " + dbName);
```
