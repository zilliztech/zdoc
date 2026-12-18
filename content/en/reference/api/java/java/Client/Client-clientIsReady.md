---
title: "clientIsReady() | Java"
slug: /java/java/Client-clientIsReady
sidebar_label: "clientIsReady()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "This operation checks whether the client connection to the server is ready. | Java"
type: docx
token: I1sMd0t6qoNuIWx3mjecEfjwnyc
sidebar_position: 3
keywords: 
  - milvus vector database
  - milvus db
  - milvus vector db
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - cloud
  - clientIsReady()
  - javaV230
displayed_sidebar: javaSidebar

---

# clientIsReady()

This operation checks whether the client connection to the server is ready.

```java
public boolean clientIsReady()
```

**RETURN TYPE:**

*boolean*

**RETURNS:**

Returns **true** if the client is connected and ready, **false** otherwise.

## Example\{#example}

```java
boolean ready = client.clientIsReady();
System.out.println("Client ready: " + ready);
```
