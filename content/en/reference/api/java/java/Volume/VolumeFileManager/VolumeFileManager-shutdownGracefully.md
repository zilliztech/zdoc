---
title: "shutdownGracefully() | Java"
slug: /java/java/VolumeFileManager-shutdownGracefully
sidebar_label: "shutdownGracefully()"
beta: false
added_since: FALSE
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation closes the current Volume storage session and releases its resources. | Java"
type: docx
token: F1GvdNp0rosDfCxonr7cJpzcn9w
sidebar_position: 3
keywords: 
  - Zilliz vector database
  - Zilliz database
  - Unstructured Data
  - vector database
  - zilliz
  - zilliz cloud
  - cloud
  - shutdownGracefully()
  - javaV230
displayed_sidebar: javaSidebar

---

# shutdownGracefully()

This operation closes the current Volume storage session and releases its resources.

```java
public void shutdownGracefully()
```

Wait for any asynchronous uploads to complete before releasing the session.

## Example\{#example}

```java
volumeFileManager.shutdownGracefully();
```
