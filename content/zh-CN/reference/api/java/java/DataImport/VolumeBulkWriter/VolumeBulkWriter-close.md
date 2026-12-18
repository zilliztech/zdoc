---
title: "close() | Java"
slug: /java/java/VolumeBulkWriter-close
sidebar_label: "close()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会关闭当前的 VolumeBulkWriter 实例。 | Java"
type: docx
token: XNDudZqpgo0Fj3xnXYnckQlYn3d
sidebar_position: 2
keywords: 
  - LLM 作为评判者
  - 混合向量搜索
  - 视频去重
  - 视频相似度搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - close()
  - javaV230
displayed_sidebar: javaSidebar

---

# close()

此操作会关闭当前的 [VolumeBulkWriter](./VolumeBulkWriter-VolumeBulkWriter) 实例。

```java
public void close()
```

## 请求语法\{#request-syntax}

```java
volumeBulkWriter.close()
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

// 3. Append a row
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("vector", new com.google.gson.Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
writer.appendRow(row);

// 4. Close the writer
writer.close();
```
