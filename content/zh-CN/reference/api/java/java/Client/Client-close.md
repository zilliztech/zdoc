---
title: "close() | Java"
slug: /java/java/Client-close
sidebar_label: "close()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "关闭客户端、取消待处理的重试并释放 gRPC 通道。 | Java"
type: docx
token: TX2vdOOxtomTrQxK4EbcjxPCn1g
sidebar_position: 4
keywords: 
  - hnsw 算法
  - 向量相似度搜索
  - 近似最近邻搜索
  - DiskANN
  - zilliz
  - zilliz cloud
  - 云
  - close()
  - javaV230
displayed_sidebar: javaSidebar

---

# close()

关闭客户端、取消待处理的重试并释放 gRPC 通道。

```java
public void close()
public void close(long maxWaitSeconds) throws InterruptedException
```

无参数重载最多等待 60 秒以使通道终止。该重载会在内部记录中断。请使用第二个重载指定以秒为单位的超时时间，并自行处理中断。

## 示例\{#example}

使用完客户端后，请将其关闭。

```java
client.close();
```
