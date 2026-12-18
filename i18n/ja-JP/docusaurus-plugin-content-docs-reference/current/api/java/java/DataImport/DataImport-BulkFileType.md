---
title: "BulkFileType | Java"
slug: /java/java/DataImport-BulkFileType
sidebar_label: "BulkFileType"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "BulkFileType インスタンスは、Milvus BulkWriter がサポートする一括データファイルタイプの 1 つを、その数値コードおよびファイル名のサフィックスとともに保持します。 | Java"
type: docx
token: FGZadH85KoLEhRxkbLxcc1zbn4c
sidebar_position: 1
keywords: 
  - Milvus ベンチマーク
  - マネージド Milvus
  - Serverless ベクトルデータベース
  - Milvus オープンソース
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - BulkFileType
  - javaV230
displayed_sidebar: javaSidebar

---

# BulkFileType

これは、以下の定数を提供する列挙型です。
```java
public enum BulkFileType
```


**定数：**

- **PARQUET**

    ファイルタイプを [Parquet](https://parquet.apache.org/)（*.parquet*）に設定します。

- **JSON**

    ファイルタイプを JSON（*.json*）に設定します。

- **CSV**

    ファイルタイプを CSV（*.csv*）に設定します。

## 例\{#example}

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
