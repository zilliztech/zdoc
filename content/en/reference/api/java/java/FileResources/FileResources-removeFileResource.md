---
title: "removeFileResource() | Java"
slug: /java/java/FileResources-removeFileResource
sidebar_label: "removeFileResource()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation removes a previously uploaded file resource by name. Removing a resource that is still referenced by an active function or analyzer fails with an error. | Java"
type: docx
token: I5yTdfJXNoHDICxSwWXcNjwxnoc
sidebar_position: 3
keywords: 
  - Dense vector
  - Hierarchical Navigable Small Worlds
  - Dense embedding
  - Faiss vector database
  - zilliz
  - zilliz cloud
  - cloud
  - removeFileResource()
  - javaV230
displayed_sidebar: javaSidebar

---

# removeFileResource()

Removes a previously uploaded file resource by name. Removing a resource that is still referenced by an active function or analyzer fails with an error.

```java
public void removeFileResource(RemoveFileResourceReq request)
```

## Request Syntax\{#request-syntax}

```java
removeFileResource(RemoveFileResourceReq.builder()
    .name(String name)
    .build()
);
```

**BUILDER METHODS:**

- `name(String name)`

    **[REQUIRED]**

    The name of the file resource to remove.

**RETURNS:**

*void*

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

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
