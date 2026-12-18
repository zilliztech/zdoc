---
title: "getServerVersion() | Java"
slug: /java/java/Management-getServerVersion
sidebar_label: "getServerVersion()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "This operation returns the version string of the connected . | Java"
type: docx
token: FuDHdadxHoX9qSxe4aac4wzNnRh
sidebar_position: 26
keywords: 
  - hnsw algorithm
  - vector similarity search
  - approximate nearest neighbor search
  - DiskANN
  - zilliz
  - zilliz cloud
  - cloud
  - getServerVersion()
  - javaV230
displayed_sidebar: javaSidebar

---

# getServerVersion()

This operation returns the version string of the connected Milvus server or Zilliz Cloud cluster.

```java
public String getServerVersion()
```

**RETURN TYPE:**

*String*

**RETURNS:**

The version string of the server (e.g., `"2.6.13"`).

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```java
String version = client.getServerVersion();
System.out.println(version); // "2.6.13"
```
