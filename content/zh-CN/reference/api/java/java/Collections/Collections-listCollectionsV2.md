---
title: "listCollectionsV2() | Java"
slug: /java/java/Collections-listCollectionsV2
sidebar_label: "listCollectionsV2()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出指定 Database 中的所有现有 Collection。 | Java"
type: docx
token: Ot93dm25goTTYOxcXsWcbjq0nsb
sidebar_position: 26
keywords: 
  - 句子转换器
  - 推荐系统
  - 信息检索
  - 降维
  - zilliz
  - zilliz cloud
  - 云
  - ListCollectionsV2()
  - javaV230
displayed_sidebar: javaSidebar

---

# listCollectionsV2()

此操作会列出指定 Database 中的所有现有 Collection。

```java
public ListCollectionsResp listCollectionsV2(ListCollectionsReq request)
```

## 请求语法\{#request-syntax}

```java
listCollectionsV2(ListCollectionsReq.builder()
    .databaseName(String databaseName)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    目标 Database 的名称。指定后，此操作会返回该指定 Database 中的所有 Collection。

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
import io.milvus.v2.service.collection.request.ListCollectionsReq;
import io.milvus.v2.service.collection.response.ListCollectionsResp;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. List collections
ListCollectionsReq listCollectionReq = ListCollectionsReq.builder()
    .databaseName("default")
    .build();

ListCollectionsResp listAliasResp = client.listCollectionsV2(listCollectionReq);
```
