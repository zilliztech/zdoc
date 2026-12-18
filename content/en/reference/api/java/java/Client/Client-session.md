---
title: "session() | Java"
slug: /java/java/Client-session
sidebar_label: "session()"
beta: false
added_since: v3.0.2
last_modified: FALSE
deprecate_since: false
notebook: false
description: "Creates a read-only session for a specific cluster in a global cluster. | Java"
type: docx
token: Ay5BdddEboorRGxq3XacHXYHnwf
sidebar_position: 8
keywords: 
  - llm-as-a-judge
  - hybrid vector search
  - Video deduplication
  - Video similarity search
  - zilliz
  - zilliz cloud
  - cloud
  - session()
  - javaV230
displayed_sidebar: javaSidebar

---

# session()

Creates a read-only session for a specific cluster in a global cluster.

```java
public MilvusClientV2Session session(String clusterId)
```

**PARAMETERS:**

- `clusterId` (*String*, required) — The ID of the cluster that should serve the reads. A null or empty ID raises `MilvusClientException`.

**RETURNS:**

A `MilvusClientV2Session` that routes queries, searches, and reads by ID to the selected cluster. Use `getClusterId()` to check the binding. Close the session when you finish reading.

## Example\{#example}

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
