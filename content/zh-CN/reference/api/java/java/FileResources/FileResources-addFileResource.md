---
title: "addFileResource() | Java"
slug: /java/java/FileResources-addFileResource
sidebar_label: "addFileResource()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作将本地文件作为命名资源上传，以便其他 Milvus 操作（例如函数、Analyzer）引用。名称在每个 Database 内唯一，重复使用某一名称会覆盖现有资源。 | Java"
type: docx
token: H0kadFay8oD1d0xserJcuL8wnhf
sidebar_position: 1
keywords: 
  - 词法搜索
  - 最近邻搜索
  - Agentic RAG
  - rag llm 架构
  - zilliz
  - zilliz cloud
  - 云
  - addFileResource()
  - javaV230
displayed_sidebar: javaSidebar

---

# addFileResource()

将本地文件作为命名资源上传，以便其他 Milvus 操作（例如函数、Analyzer）引用。名称在每个 Database 内唯一，重复使用某一名称会覆盖现有资源。

```java
public void addFileResource(AddFileResourceReq request)
```

## 请求语法\{#request-syntax}

```java
addFileResource(AddFileResourceReq.builder()
    .name(String name)
    .path(String path)
    .build()
);
```

**构建器方法：**

- `name(String name)`

    **[必需]**

    文件资源的唯一名称。

- `path(String path)`

    **[必需]**

    要上传文件的本地文件系统路径。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.request.AddFileResourceReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Add a file resource from a path on the server
client.addFileResource(AddFileResourceReq.builder()
    .name("stopwords")
    .path("/data/stopwords-en.txt")
    .build());
```
