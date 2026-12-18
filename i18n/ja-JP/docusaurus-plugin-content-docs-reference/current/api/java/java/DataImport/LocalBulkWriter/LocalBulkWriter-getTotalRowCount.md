---
title: "getTotalRowCount() | Java"
slug: /java/java/LocalBulkWriter-getTotalRowCount
sidebar_label: "getTotalRowCount()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作は、この LocalBulkWriter インスタンスによって書き込まれた行の総数を返します。 | Java"
type: docx
token: AUQvd5EdFomWEWx3DrwcffYHnmb
sidebar_position: 7
keywords: 
  - OpenAI ベクトルデータベース
  - 自然言語処理データベース
  - 安価なベクトルデータベース
  - マネージドベクトルデータベース
  - zilliz
  - Zilliz Cloud
  - クラウド
  - getTotalRowCount()
  - javaV230
displayed_sidebar: javaSidebar

---

# getTotalRowCount()

この操作は、この [LocalBulkWriter](./LocalBulkWriter-LocalBulkWriter) インスタンスによって書き込まれた行の総数を返します。

```java
public Long getTotalRowCount()
```

**戻り値の型：**

*Long*

**戻り値：**

この [LocalBulkWriter](./LocalBulkWriter-LocalBulkWriter) インスタンスによって書き込まれた行の総数です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

```java
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import io.milvus.bulkwriter.LocalBulkWriter;
import io.milvus.bulkwriter.LocalBulkWriterParam;
import io.milvus.bulkwriter.common.clientenum.BulkFileType;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// 1. Define the collection schema and configure the writer
CreateCollectionReq.CollectionSchema schema = CreateCollectionReq.CollectionSchema.builder().build();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
schema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(3).build());
LocalBulkWriterParam config = LocalBulkWriterParam.newBuilder()
        .withCollectionSchema(schema)
        .withLocalPath("/tmp/bulk_writer")
        .withFileType(BulkFileType.PARQUET)
        .build();

// 2. Create the writer and append rows
LocalBulkWriter writer = new LocalBulkWriter(config);
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("vector", new Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f}));
writer.appendRow(row);

// 3. Get the total row count
Long totalRows = writer.getTotalRowCount();
System.out.println("Total rows written: " + totalRows);
```
