---
title: "getServerVersionV2() | Java"
slug: /java/java/Client-getServerVersionV2
sidebar_label: "getServerVersionV2()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation gets server version information. Use `detail(true)` when you need build time, Git commit, Go version, and deploy mode in addition to the version string. | Java"
type: docx
token: KrSgdfCaJosFp5xwHIAcV0tAnec
sidebar_position: 6
keywords: 
  - Image Search
  - LLMs
  - Machine Learning
  - RAG
  - zilliz
  - zilliz cloud
  - cloud
  - getServerVersionV2()
  - javaV230
displayed_sidebar: javaSidebar

---

# getServerVersionV2()

This operation gets server version information. Use `detail(true)` when you need build time, Git commit, Go version, and deploy mode in addition to the version string.

```java
public GetServerVersionResp getServerVersionV2(GetServerVersionReq request)
```

## Request Syntax\{#request-syntax}

```java
getServerVersionV2(GetServerVersionReq.builder()
    .detail(Boolean detail)
    .build());
```

**BUILDER METHODS:**

- `detail(Boolean detail)`

    Whether to fetch detailed server build information. Defaults to `Boolean.FALSE`.

**RETURN TYPE:**

*GetServerVersionResp*

**RETURNS:**

A **GetServerVersionResp** object that contains the version information of the connected Milvus server.

- `getVersion()` (*String*)

    The version of the Milvus server.

- `getBuildTime()` (*String*)

    The build time of the server.

- `getGitCommit()` (*String*)

    The git commit of the server build.

- `getGoVersion()` (*String*)

    The Go version used to build the server.

- `getDeployMode()` (*String*)

    The deployment mode of the server.

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when validation fails or the server returns an error for this operation.

## Example\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.utility.request.GetServerVersionReq;
import io.milvus.v2.service.utility.response.GetServerVersionResp;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

GetServerVersionResp version = client.getServerVersionV2(GetServerVersionReq.builder()
        .detail(true)
        .build());
System.out.println(version.getVersion());
System.out.println(version.getGitCommit());
```

## Related operations\{#related-operations}

- [getServerVersion()](./Management-getServerVersion)
