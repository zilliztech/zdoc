---
title: "BulkFileType | Java"
slug: /java/java/DataImport-BulkFileType
sidebar_label: "BulkFileType"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "A BulkFileType instance holds one of the bulk data file types supported by the Milvus BulkWriter, together with its numeric code and file name suffix. | Java"
type: docx
token: FGZadH85KoLEhRxkbLxcc1zbn4c
sidebar_position: 1
keywords: 
  - milvus benchmark
  - managed milvus
  - Serverless vector database
  - milvus open source
  - zilliz
  - zilliz cloud
  - cloud
  - BulkFileType
  - javaV230
displayed_sidebar: javaSidebar

---

# BulkFileType

This is an enumeration that provides the following constants.
```java
public enum BulkFileType
```


**Constants:**

- **PARQUET**

    Sets the file type to [Parquet](https://parquet.apache.org/) (*.parquet*).

- **JSON**

    Sets the file type to JSON (*.json*).

- **CSV**

    Sets the file type to CSV (*.csv*)

## Example\{#example}

```java
import io.milvus.bulkwriter.LocalBulkWriterParam;
import io.milvus.bulkwriter.common.clientenum.BulkFileType;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

CreateCollectionReq.CollectionSchema collectionSchema = CreateCollectionReq.CollectionSchema.builder().build();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());

LocalBulkWriterParam bulkWriterParam = LocalBulkWriterParam.newBuilder()
        .withCollectionSchema(collectionSchema)
        .withLocalPath("/tmp/bulk_writer")
        .withFileType(BulkFileType.PARQUET)
        .build();
```
