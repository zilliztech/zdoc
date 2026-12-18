---
title: "removeFileResource() | Java"
slug: /java/java/FileResources-removeFileResource
sidebar_label: "removeFileResource()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会按名称删除先前上传的文件资源。删除仍被活跃函数或 Analyzer 引用的资源时会失败并报错。 | Java"
type: docx
token: I5yTdfJXNoHDICxSwWXcNjwxnoc
sidebar_position: 3
keywords: 
  - 稠密向量
  - 分层可导航小世界
  - 稠密嵌入
  - Faiss 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - removeFileResource()
  - javaV230
displayed_sidebar: javaSidebar

---

# removeFileResource()

此操作会按名称删除先前上传的文件资源。删除仍被活跃函数或 Analyzer 引用的资源时会失败并报错。

```java
public void removeFileResource(RemoveFileResourceReq request)
```

## 请求语法\{#request-syntax}

```java
removeFileResource(RemoveFileResourceReq.builder()
    .name(String name)
    .build()
);
```

**构建器方法：**

- `name(String name)`

    **[必需]**

    要删除的文件资源的名称。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    在此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.request.RemoveFileResourceReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Remove a file resource
client.removeFileResource(RemoveFileResourceReq.builder()
    .name("stopwords")
    .build());
```
