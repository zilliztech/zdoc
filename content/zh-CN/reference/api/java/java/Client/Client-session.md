---
title: "session() | Java"
slug: /java/java/Client-session
sidebar_label: "session()"
beta: false
added_since: v3.0.2
last_modified: FALSE
deprecate_since: false
notebook: false
description: "为全局集群中的特定集群创建只读会话。 | Java"
type: docx
token: Ay5BdddEboorRGxq3XacHXYHnwf
sidebar_position: 8
keywords: 
  - LLM 作为评判器
  - 混合向量搜索
  - 视频去重
  - 视频相似性搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - session()
  - javaV230
displayed_sidebar: javaSidebar

---

# session()

为全局集群中的特定集群创建只读会话。

```java
public MilvusClientV2Session session(String clusterId)
```

**参数：**

- `clusterId` （*String*，必需） - 应负责处理读取请求的集群 ID。ID 为 null 或为空时，会引发 `MilvusClientException`。

**返回：**

一个 `MilvusClientV2Session`，可按 ID 将查询、搜索和读取操作路由到选定的集群。使用 `getClusterId()` 检查绑定关系。读取完成后，请关闭会话。

## 示例\{#example}

```java
import io.milvus.v2.client.MilvusClientV2Session;
import io.milvus.v2.service.vector.request.QueryReq;
import io.milvus.v2.service.vector.response.QueryResp;
import java.util.Arrays;

MilvusClientV2Session session = client.session("cluster-a");
try {
    QueryResp resp = session.query(QueryReq.builder()
        .collectionName("book_catalog")
        .filter("category == \"database\"")
        .outputFields(Arrays.asList("id", "title"))
        .limit(10)
        .build());
    System.out.println(resp.getQueryResults().size());
} finally {
    session.close();
}
```
