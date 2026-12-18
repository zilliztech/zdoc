---
title: "useDatabase() | Java"
slug: /java/java/Database-useDatabase
sidebar_label: "useDatabase()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation changes the database in use. | Java"
type: docx
token: I0cddYcHmorxaYxChficr214nAf
sidebar_position: 7
keywords: 
  - Similarity Search
  - multimodal RAG
  - llm hallucinations
  - hybrid search
  - zilliz
  - zilliz cloud
  - cloud
  - useDatabase()
  - javaV230
displayed_sidebar: javaSidebar

---

# useDatabase()

This operation changes the database in use.

```java
public void useDatabase(String dbName)
```

## Request Syntax\{#request-syntax}

```java
useDatabase(String dbName)
```

**PARAMETERS:**

- **dbName** (*String*)

    The name of the target database.

**RETURN TYPE:**

*void*

**RETURNS:**

This operation returns no value.

**EXCEPTIONS:**

- **InterruptedException**

    This exception will be raised when any error occurs during disconnection from Milvus.

## Example\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.database.request.CreateDatabaseReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Create a database
client.createDatabase(CreateDatabaseReq.builder().databaseName("my_database").build());

// 3. Switch the client to another database
client.useDatabase("my_database");
```
