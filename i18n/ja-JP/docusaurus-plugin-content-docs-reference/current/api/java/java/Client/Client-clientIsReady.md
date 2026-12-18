---
title: "clientIsReady() | Java"
slug: /java/java/Client-clientIsReady
sidebar_label: "clientIsReady()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作は、サーバーへのクライアント接続の準備ができているかを確認します。 | Java"
type: docx
token: I1sMd0t6qoNuIWx3mjecEfjwnyc
sidebar_position: 3
keywords: 
  - milvus ベクトルデータベース
  - milvus データベース
  - milvus ベクトルデータベース
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - クラウド
  - clientIsReady()
  - javaV230
displayed_sidebar: javaSidebar

---

# clientIsReady()

この操作は、サーバーへのクライアント接続の準備ができているかを確認します。

```java
public boolean clientIsReady()
```

**戻り値の型：**

*boolean*

**戻り値：**

クライアントが接続され、準備ができている場合は **true** を返し、それ以外の場合は **false** を返します。

## 例\{#example}

```java
boolean ready = client.clientIsReady();
System.out.println("Client ready: " + ready);
```
