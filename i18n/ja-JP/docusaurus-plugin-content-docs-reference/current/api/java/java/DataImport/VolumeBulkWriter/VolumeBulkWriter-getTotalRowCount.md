---
title: "getTotalRowCount() | Java"
slug: /java/java/VolumeBulkWriter-getTotalRowCount
sidebar_label: "getTotalRowCount()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、この VolumeBulkWriter インスタンスによって書き込まれた合計行数を返します。 | Java"
type: docx
token: JgY9doHQjoNBfMxVnpfcZeHongb
sidebar_position: 5
keywords: 
  - マネージド Milvus
  - Serverless ベクトルデータベース
  - Milvus オープンソース
  - Milvus の仕組み
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - getTotalRowCount()
  - javaV230
displayed_sidebar: javaSidebar

---

# getTotalRowCount()

この操作は、この [VolumeBulkWriter](./VolumeBulkWriter-VolumeBulkWriter) インスタンスによって書き込まれた合計行数を返します。

```java
public Long getTotalRowCount()
```

**戻り値の型：**

*Long*

**戻り値：**

この [VolumeBulkWriter](./VolumeBulkWriter-VolumeBulkWriter) インスタンスによって書き込まれた合計行数です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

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
