---
title: "getServerVersion() | Java"
slug: /java/java/Management-getServerVersion
sidebar_label: "getServerVersion()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作は、接続先のバージョン文字列を返します。 | Java"
type: docx
token: FuDHdadxHoX9qSxe4aac4wzNnRh
sidebar_position: 26
keywords: 
  - HNSW アルゴリズム
  - ベクトル類似検索
  - 近似最近傍検索
  - DiskANN
  - zilliz
  - zilliz cloud
  - クラウド
  - getServerVersion()
  - javaV230
displayed_sidebar: javaSidebar

---

# getServerVersion()

この操作は、接続先の Milvus サーバーまたは Zilliz Cloud クラスターのバージョン文字列を返します。

```java
public String getServerVersion()
```

**戻り値の型：**

*String*

**戻り値：**

サーバーのバージョン文字列です（例：`"2.6.13"`）。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
String version = client.getServerVersion();
System.out.println(version); // "2.6.13"
```
