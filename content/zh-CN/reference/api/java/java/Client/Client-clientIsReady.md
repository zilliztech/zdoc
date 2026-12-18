---
title: "clientIsReady() | Java"
slug: /java/java/Client-clientIsReady
sidebar_label: "clientIsReady()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作检查客户端到服务器的连接是否已就绪。 | Java"
type: docx
token: I1sMd0t6qoNuIWx3mjecEfjwnyc
sidebar_position: 3
keywords: 
  - Milvus 向量 Database
  - Milvus Database
  - Milvus 向量 Database
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - 云
  - clientIsReady()
  - javaV230
displayed_sidebar: javaSidebar

---

# clientIsReady()

此操作检查客户端到服务器的连接是否已就绪。

```java
public boolean clientIsReady()
```

**返回类型：**

*boolean*

**返回：**

如果客户端已连接并就绪，则返回 **true**，否则返回 **false**。

## 示例\{#example}

```java
boolean ready = client.clientIsReady();
System.out.println("Client ready: " + ready);
```
