---
title: "close() | Java"
slug: /java/java/LocalBulkWriter-close
sidebar_label: "close()"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会关闭当前的 LocalBulkWriter 实例。 | Java"
type: docx
token: OEcUdoX1yoc94axfwpjcdA2jnEf
sidebar_position: 2
keywords: 
  - 最近邻搜索
  - 智能体 RAG
  - RAG LLM 架构
  - 私有 LLM
  - Zilliz
  - Zilliz Cloud
  - 云
  - close()
  - javaV230
displayed_sidebar: javaSidebar

---

# close()

此操作会关闭当前的 [LocalBulkWriter](./LocalBulkWriter-LocalBulkWriter) 实例。

```java
public void close()
```

## 请求语法\{#request-syntax}

```java
localBulkWriter.close()
```

**参数：**

*无*

**返回类型：**

*void*

**返回：**

此操作不返回任何值。

**异常：**

- **Exception**

    当请求验证、传输或服务器执行失败时引发。请检查异常消息以获取确切的失败原因。

## 示例\{#example}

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

// 2. Create the writer and append a row
LocalBulkWriter localBulkWriter = new LocalBulkWriter(config);
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("vector", new Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f}));
localBulkWriter.appendRow(row);

// 3. Close the writer
localBulkWriter.close();
```
