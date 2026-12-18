---
title: "getTelemetry() | Java"
slug: /java/java/Client-getTelemetry
sidebar_label: "getTelemetry()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation returns the telemetry manager for the connected client. | Java"
type: docx
token: OykrdeI7zobXOuxXsxBcId4pn8c
sidebar_position: 7
keywords: 
  - cosine distance
  - what is a vector database
  - vectordb
  - multimodal vector database retrieval
  - zilliz
  - zilliz cloud
  - cloud
  - getTelemetry()
  - javaV230
displayed_sidebar: javaSidebar

---

# getTelemetry()

This operation returns the telemetry manager for the connected client.

```java
public ClientTelemetryManager getTelemetry()
```

**RETURNS:**

*ClientTelemetryManager*

The telemetry manager for the connected client, or `null` when telemetry is not available.

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```java
import io.milvus.grpc.CommandReply;
import io.milvus.telemetry.ClientTelemetryManager;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;

MilvusClientV2 client = new MilvusClientV2(ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build());

ClientTelemetryManager telemetry = client.getTelemetry();
if (telemetry != null && telemetry.isSupported()) {
    telemetry.registerCommandHandler("custom_command", command -> {
        // Handle a server-pushed telemetry command.
        return CommandReply.newBuilder().setSuccess(true).build();
    });
}
```

{/* category: Client; action: CREATE; addedSince: v3.0.x */}
