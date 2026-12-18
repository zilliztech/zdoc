---
title: "getTotalRowCount() | Java"
slug: /java/java/VolumeBulkWriter-getTotalRowCount
sidebar_label: "getTotalRowCount()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作返回该 VolumeBulkWriter 实例写入的总行数。 | Java"
type: docx
token: JgY9doHQjoNBfMxVnpfcZeHongb
sidebar_position: 5
keywords: 
  - 托管 Milvus
  - Serverless 向量 Database
  - 开源 Milvus
  - Milvus 如何工作
  - Zilliz
  - Zilliz Cloud
  - 云
  - getTotalRowCount()
  - javaV230
displayed_sidebar: javaSidebar

---

# getTotalRowCount()

此操作返回此 [VolumeBulkWriter](./VolumeBulkWriter-VolumeBulkWriter) 实例写入的总行数。

```java
public Long getTotalRowCount()
```

**返回类型：**

*Long*

**返回：**

此 [VolumeBulkWriter](./VolumeBulkWriter-VolumeBulkWriter) 实例写入的总行数。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作过程中发生任何错误时，将抛出此异常。

## 示例\{#example}

```java
import com.google.gson.JsonObject;
import io.milvus.bulkwriter.VolumeBulkWriter;
import io.milvus.bulkwriter.VolumeBulkWriterParam;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// 1. Define the collection schema
CreateCollectionReq.CollectionSchema collectionSchema = CreateCollectionReq.CollectionSchema.builder().build();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(4).build());

// 2. Configure the VolumeBulkWriter (requires a Zilliz Cloud volume)
VolumeBulkWriterParam config = VolumeBulkWriterParam.newBuilder()
    .withCollectionSchema(collectionSchema)
    .withRemotePath("imports/books")
    .withCloudEndpoint("https://api.cloud.zilliz.com")
    .withApiKey("your-api-key")
    .withVolumeName("bulk-data")
    .build();

VolumeBulkWriter writer = new VolumeBulkWriter(config);

// 3. Append rows
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("vector", new com.google.gson.Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
writer.appendRow(row);

// 4. Get the total row count
Long totalRows = writer.getTotalRowCount();
System.out.println("Total rows written: " + totalRows);
```
