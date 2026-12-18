---
title: "checkHealth() | Java"
slug: /java/java/Management-checkHealth
sidebar_label: "checkHealth()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation checks the health status of the current Milvus instance. | Java"
type: docx
token: TSuFdRAGiopuefxPbEVczwlCnRg
sidebar_position: 19
keywords: 
  - What is unstructured data
  - Vector embeddings
  - Vector store
  - open source vector database
  - zilliz
  - zilliz cloud
  - cloud
  - checkHealth()
  - javaV230
displayed_sidebar: javaSidebar

---

# checkHealth()

This operation checks the health condition of the current Milvus instance.

```java
public CheckHealthResp checkHealth()
```

## Request Syntax\{#request-syntax}

```java
CheckHealthResp()
```

**BUILDER METHODS:**

None

**RETURN TYPE:**

*CheckHealthResp*

**RETURN TYPE:**

*CheckHealthResp*

**RETURNS:**

A **CheckHealthResp** object that contains detailed information about the current Milvus instance.

- `getIsHealthy()` (*Boolean*)

    Whether the current Milvus instance is in a healthy state.

- `getReasons()` (*List&lt;String&gt;*)

    Return the unhealthy reasons if the server is in an unhealthy state.

- `getQuotaStates()` (*List&lt;String&gt;*)

    The names of unhealthy states. The following names could be in the list: "*ReadLimited*", "*WriteLimited*", "*DenyToRead*", "*DenyToWrite*", "*DenyToDDL*".

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.response.CheckHealthResp;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Check healthy
CheckHealthResp healthyResp = client.checkHealth();
```
