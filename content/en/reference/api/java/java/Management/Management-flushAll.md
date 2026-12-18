---
title: "flushAll() | Java"
slug: /java/java/Management-flushAll
sidebar_label: "flushAll()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation flushes insert buffers for all collections in a database. Use it before backup, verification, or workflows that require all recent writes to be persisted. | Java"
type: docx
token: KQqgduahOo13yOxiRMgcfXQxnxd
sidebar_position: 22
keywords: 
  - approximate nearest neighbor search
  - DiskANN
  - Sparse vector
  - Vector Dimension
  - zilliz
  - zilliz cloud
  - cloud
  - flushAll()
  - javaV230
displayed_sidebar: javaSidebar

---

# flushAll()

This operation flushes insert buffers for all collections in a database. Use it before backup, verification, or workflows that require all recent writes to be persisted.

```java
public FlushAllResp flushAll(FlushAllReq request)
```

## Request Syntax\{#request-syntax}

```java
flushAll(FlushAllReq.builder()
    .databaseName(String databaseName)
    .waitFlushedTimeoutMs(Long waitFlushedTimeoutMs)
    .build());
```

**BUILDER METHODS:**

- `databaseName(String databaseName)`

    The database whose collections should be flushed. Omit it to use the current database context.

- `waitFlushedTimeoutMs(Long waitFlushedTimeoutMs)`

    How long to wait for the flush-all operation to finish. Values greater than zero enable synchronous waiting.

**RETURN TYPE:**

*FlushAllResp*

**RETURNS:**

A **FlushAllResp** object that contains the flush-all timestamp.

- `getFlushAllTs()` (*Long*)

    The timestamp of the flush-all operation.

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when validation fails or the server returns an error for this operation.

## Example\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.request.FlushAllReq;
import io.milvus.v2.service.utility.response.FlushAllResp;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

FlushAllResp resp = client.flushAll(FlushAllReq.builder()
        .databaseName("default")
        .waitFlushedTimeoutMs(60000L)
        .build());
System.out.println(resp.getFlushAllTs());
```

## Related operations\{#related-operations}

- [getFlushAllState()](./Management-getFlushAllState)

- [flush()](./Management-flush)
