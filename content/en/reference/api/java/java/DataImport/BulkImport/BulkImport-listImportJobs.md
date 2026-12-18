---
title: "listImportJobs() | Java"
slug: /java/java/BulkImport-listImportJobs
sidebar_label: "listImportJobs()"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "Lists bulk import jobs in Milvus or Zilliz Cloud. | Java"
type: docx
token: KZc2dLt74oh6VzxS4EYc7cEsn3d
sidebar_position: 4
keywords: 
  - milvus vector db
  - Zilliz Cloud
  - what is milvus
  - milvus database
  - zilliz
  - zilliz cloud
  - cloud
  - listImportJobs()
  - javaV230
displayed_sidebar: javaSidebar

---

# listImportJobs()

This operation lists all existing import jobs regarding the specified collection.

```java
public static String listImportJobs(String url, BaseListImportJobsRequest request)
```

## Request Syntax\{#request-syntax}

```java
bulkImport.listImportJobs(
    url,
    request
)
```

**PARAMETERS:**

- **url** (*String*)

    The endpoint of the connected Milvus instance.

- **request** (*[BaseListImportRequest](./BulkImport-listImportJobs)*)

    A **BaseImportRequest** instance.

**RETURN TYPE:**

*String*

**RETURNS:**

A list of import job IDs of the specified collection.

## BaseListImportRequest\{#baselistimportrequest}

A **BaseListImportRequest** instance is implemented in **MilvusListImportRequest**.

### MilvusListImportRequest\{#milvuslistimportrequest}

```java
MilvusListImportRequest.builder()
    .collectionName(String collectionName)
    .dbName(String dbName)
    .apiKey(String apiKey)
    .build()
```

**BUILDER METHODS:**

- `collectionName(String collectionName)`

    The name of the target collection of this operation.

- `dbName(String dbName)`

    The name of the target database of this operation.

- `apiKey(String apiKey)`

    The authentication credential. Use `userName:password` for Milvus or a Zilliz Cloud API key.

**EXCEPTIONS:**

- **Exception**

    Raised when request validation, transport, or server execution fails. Inspect the exception message for the exact failure reason.

## Example\{#example}

Lists import jobs for a collection in Milvus.

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Arrays;
import java.util.Collections;
import io.milvus.bulkwriter.request.list.MilvusListImportJobsRequest;
import io.milvus.bulkwriter.restful.BulkImportUtils;

// 1. Set up a client and create a collection
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(4).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("books")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 2. List the import jobs of the collection
MilvusListImportJobsRequest request = MilvusListImportJobsRequest.builder()
    .dbName("default")
    .collectionName("books")
    .apiKey("YOUR_CLUSTER_TOKEN")
    .build();
String response = BulkImportUtils.listImportJobs("YOUR_CLUSTER_ENDPOINT", request);
```
