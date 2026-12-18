---
title: "listFileResources() | Java"
slug: /java/java/FileResources-listFileResources
sidebar_label: "listFileResources()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会列出当前 Database 中所有已上传的文件资源。 | Java"
type: docx
token: JbG0d6GAdoOpkixsVUpcE0YMnPd
sidebar_position: 2
keywords: 
  - 什么是向量 Database
  - 向量 Database 比较
  - Faiss
  - 视频搜索
  - zilliz
  - zilliz cloud
  - 云
  - listFileResources()
  - javaV230
displayed_sidebar: javaSidebar

---

# listFileResources()

此操作会列出当前 Database 中所有已上传的文件资源。

```java
public ListFileResourcesResp listFileResources(ListFileResourcesReq request)
```

## 请求语法\{#request-syntax}

```java
listFileResources(ListFileResourcesReq.builder().build());
```

此请求不接受任何参数。

**返回类型：**

*ListFileResourcesResp*

**返回：**

包含此操作结果的 **ListFileResourcesResp** 对象。

- `getResources()` (*List\<FileResourceInfo\>*)

    文件资源列表。每个 **FileResourceInfo** 都有以下 getter：

    - `getName()` (*String*)

        资源的唯一名称。

    - `getPath()` (*String*)

        上传的原始本地路径。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    在此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.request.ListFileResourcesReq;
import io.milvus.v2.service.utility.response.ListFileResourcesResp;
import io.milvus.v2.service.utility.response.FileResourceInfo;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. List the file resources
ListFileResourcesResp resp = client.listFileResources(
    ListFileResourcesReq.builder().build()
);
for (FileResourceInfo res : resp.getResources()) {
    System.out.println(res.getName() + " -> " + res.getPath());
}
```
