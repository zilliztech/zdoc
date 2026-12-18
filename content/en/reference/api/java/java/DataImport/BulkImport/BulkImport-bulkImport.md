---
title: "bulkImport() | Java"
slug: /java/java/BulkImport-bulkImport
sidebar_label: "bulkImport()"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "Creates a bulk import job from prepared data files in Milvus or Zilliz Cloud. | Java"
type: docx
token: HlcKdFOnpouIUjxL5hLcUU1GnFb
sidebar_position: 2
keywords: 
  - information retrieval
  - dimension reduction
  - hnsw algorithm
  - vector similarity search
  - zilliz
  - zilliz cloud
  - cloud
  - bulkImport()
  - javaV230
displayed_sidebar: javaSidebar

---

# bulkImport()

This operation imports the prepared data files to Milvus. To learn how to prepare your data files, read [Prepare Source Data](https://milvus.io/docs/prepare-source-data.md).

```java
public static String bulkImport(String url, BaseImportRequest request)
```

## Request Syntax\{#request-syntax}

```java
bulkImport.bulkImport(
    url,
    request
)
```

**PARAMETERS:**

- **url** (*String*)

    The endpoint of the connected Milvus instance.

- **request** (*[BaseImportRequest](./BulkImport-bulkImport)*)

    A **BaseImportRequest** instance.

**RETURN TYPE:**

*String*

**RETURNS:**

The ID of the created import job.

## BaseImportRequest\{#baseimportrequest}

A **BaseImportRequest** instance is implemented in **MilvusImportRequest**.

### MilvusImportRequest\{#milvusimportrequest}

```java
MilvusImportRequest.builder()
    .dbName(String dbName)
    .collectionName(String collectionName)
    .partitionName(String partitionName)
    .files(List<List<String>> files)
    .apiKey(String apiKey)
    .build()
```

**BUILDER METHODS:**

- `dbName(String dbName)`

    The name of the target database. The value of this parameter defaults to `default`.

- `collectionName(String collectionName)`

    The name of a collection in the target cluster of this operation.

- `partitionName(String partitionName)`

    The name of the partition in the target cluster of this operation. The value defaults to `default`.

- `files(List<List<String>> files)`

    The list of string lists, each string list contains a singular row-based file path or multiple column-based file paths.

- `apiKey(String apiKey)`

    The authentication credential. Use `userName:password` for Milvus or a Zilliz Cloud API key.

- `options(Map<String, Object> options)`

    Additional options for the import request.

- `rlsPrincipal(String rlsPrincipal)`

    The name of the RLS principal the import runs as.

- `skipRls(Boolean skipRls)`

    Whether the import explicitly bypasses row-level security.

**EXCEPTIONS:**

- **Exception**

    Raised when request validation, transport, or server execution fails. Inspect the exception message for the exact failure reason.

## Example\{#example}

Creates an import job for files accessible to Milvus.

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Arrays;
import java.util.Collections;
import io.milvus.bulkwriter.request.import_.MilvusImportRequest;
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

// 2. Import data files into the collection
MilvusImportRequest request = MilvusImportRequest.builder()
    .collectionName("books")
    .files(Arrays.asList(Arrays.asList("bulk_data/books.parquet")))
    .apiKey("YOUR_CLUSTER_TOKEN")
    .build();
String response = BulkImportUtils.bulkImport("YOUR_CLUSTER_ENDPOINT", request);
```
