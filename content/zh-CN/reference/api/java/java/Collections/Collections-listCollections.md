---
title: "listCollections() | Java"
slug: /java/java/Collections-listCollections
sidebar_label: "listCollections()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出所有现有 Collection。 | Java"
type: docx
token: VtCvd8vpoo1P7hxhJltcAIldnDg
sidebar_position: 18
keywords: 
  - 稠密向量
  - 分层可导航小世界
  - 稠密嵌入
  - Faiss 向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - listCollections()
  - javaV230
displayed_sidebar: javaSidebar

---

# listCollections()

此操作会列出所有现有 Collection。

```java
public ListCollectionsResp listCollections()
```

## 请求语法\{#request-syntax}

```java
listCollections()
```

**返回类型：**

*ListCollectionsResp*

**返回：**

一个包含 Collection 名称列表的 **ListCollectionsResp** 对象。如果没有任何 Collection，则会返回空列表。

- `getCollectionNames()` (*List&lt;String&gt;*)

    一个包含所有现有 Collection 名称的字符串列表。

- `getCollectionInfos()` (*List&lt;CollectionInfo&gt;*)

    一个由 **CollectionInfo** 对象组成的列表。请参见 [CollectionInfo](./Collections-CollectionInfo)。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.collection.response.ListCollectionsResp;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. List collections
ListCollectionsResp listAliasResp = client.listCollections();
```
