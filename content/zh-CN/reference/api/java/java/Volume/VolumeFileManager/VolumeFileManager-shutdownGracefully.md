---
title: "shutdownGracefully() | Java"
slug: /java/java/VolumeFileManager-shutdownGracefully
sidebar_label: "shutdownGracefully()"
beta: false
added_since: FALSE
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会关闭当前 Volume 存储会话并释放其资源。 | Java"
type: docx
token: F1GvdNp0rosDfCxonr7cJpzcn9w
sidebar_position: 3
keywords: 
  - Zilliz 向量 Database
  - Zilliz Database
  - 非结构化数据
  - 向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - shutdownGracefully()
  - javaV230
displayed_sidebar: javaSidebar

---

# shutdownGracefully()

此操作会关闭当前 Volume 存储会话并释放其资源。

```java
public void shutdownGracefully()
```

在释放会话之前，请等待所有异步上传完成。

## 示例\{#example}

```java
volumeFileManager.shutdownGracefully();
```
