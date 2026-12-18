---
title: "close() | Java"
slug: /java/java/Client-close
sidebar_label: "close()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "Closes the client, cancels pending retries, and releases the gRPC channel. | Java"
type: docx
token: TX2vdOOxtomTrQxK4EbcjxPCn1g
sidebar_position: 4
keywords: 
  - hnsw algorithm
  - vector similarity search
  - approximate nearest neighbor search
  - DiskANN
  - zilliz
  - zilliz cloud
  - cloud
  - close()
  - javaV230
displayed_sidebar: javaSidebar

---

# close()

Closes the client, cancels pending retries, and releases the gRPC channel.

```java
public void close()
public void close(long maxWaitSeconds) throws InterruptedException
```

The no-argument overload waits up to 60 seconds for channel termination. It logs an interruption internally. Use the second overload to specify the timeout in seconds and handle an interruption yourself.

## Example\{#example}

Close the client when you finish using it.

```java
client.close();
```
