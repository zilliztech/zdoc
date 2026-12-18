---
title: "close() | Java"
slug: /java/java/RemoteBulkWriter-close
sidebar_label: "close()"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation closes the current LocalBulkWriter instance. | Java"
type: docx
token: ByKadzyxVodrkxxhaGuc4HtFnWh
sidebar_position: 2
keywords: 
  - milvus vector database
  - milvus db
  - milvus vector db
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - cloud
  - close()
  - javaV230
displayed_sidebar: javaSidebar

---

# close()

This operation closes the current [RemoteBulkWriter](./RemoteBulkWriter-RemoteBulkWriter) instance.

```java
public void close()
```

## Request Syntax\{#request-syntax}

```java
remoteBulkWriter.close()
```

**PARAMETERS:**

*None*

**RETURN TYPE:**

*void*

**RETURNS:**

This operation returns no value.

**EXCEPTIONS:**

- **Exception**

    Raised when request validation, transport, or server execution fails. Inspect the exception message for the exact failure reason.

## Example\{#example}

```java
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import io.milvus.bulkwriter.RemoteBulkWriter;
import io.milvus.bulkwriter.RemoteBulkWriterParam;
import io.milvus.bulkwriter.common.clientenum.BulkFileType;
import io.milvus.bulkwriter.common.clientenum.CloudStorage;
import io.milvus.bulkwriter.connect.S3ConnectParam;
import io.milvus.bulkwriter.connect.StorageConnectParam;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// 1. Define the collection schema and configure the writer
CreateCollectionReq.CollectionSchema schema = CreateCollectionReq.CollectionSchema.builder().build();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
schema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(3).build());
StorageConnectParam connectParam = S3ConnectParam.newBuilder()
        .withEndpoint("http://localhost:9000")
        .withCloudName(CloudStorage.MINIO.getCloudName())
        .withBucketName("a-bucket")
        .withAccessKey("minioadmin")
        .withSecretKey("minioadmin")
        .withRegion("us-east-1")
        .build();
RemoteBulkWriterParam config = RemoteBulkWriterParam.newBuilder()
        .withCollectionSchema(schema)
        .withRemotePath("bulk_data")
        .withFileType(BulkFileType.PARQUET)
        .withConnectParam(connectParam)
        .build();

// 2. Create the writer and append a row
RemoteBulkWriter remoteBulkWriter = new RemoteBulkWriter(config);
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("vector", new Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f}));
remoteBulkWriter.appendRow(row);

// 3. Close the writer
remoteBulkWriter.close();
```
