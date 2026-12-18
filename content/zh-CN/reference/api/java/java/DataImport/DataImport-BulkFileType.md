---
title: "BulkFileType | Java"
slug: /java/java/DataImport-BulkFileType
sidebar_label: "BulkFileType"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "BulkFileType 实例包含 Milvus BulkWriter 支持的批量数据文件类型之一，以及其数字代码和文件名后缀。 | Java"
type: docx
token: FGZadH85KoLEhRxkbLxcc1zbn4c
sidebar_position: 1
keywords: 
  - Milvus 基准测试
  - 托管 Milvus
  - Serverless 向量 Database
  - Milvus 开源
  - Zilliz
  - Zilliz Cloud
  - 云
  - BulkFileType
  - javaV230
displayed_sidebar: javaSidebar

---

# BulkFileType

这是一个提供以下常量的枚举。
```java
public enum BulkFileType
```


**常量：**

- **PARQUET**

    将文件类型设置为 [Parquet](https://parquet.apache.org/)（*.parquet*）。

- **JSON**

    将文件类型设置为 JSON（*.json*）。

- **CSV**

    将文件类型设置为 CSV（*.csv*）。

## 示例\{#example}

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
