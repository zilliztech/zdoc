---
title: "getBatchFiles() | Java"
slug: /java/java/VolumeBulkWriter-getBatchFiles
sidebar_label: "getBatchFiles()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作返回传递给当前 VolumeBulkWriter 实例的文件列表。 | Java"
type: docx
token: VlvQdg0fHoy8Uhxr8d6cpUnLn5y
sidebar_position: 4
keywords: 
  - 非结构化数据
  - 向量 Database
  - IVF
  - knn
  - zilliz
  - zilliz cloud
  - 云
  - getBatchFiles()
  - javaV230
displayed_sidebar: javaSidebar

---

# getBatchFiles()

此操作返回传递给当前 [VolumeBulkWriter](./VolumeBulkWriter-VolumeBulkWriter) 实例的文件列表。

```java
public List<List<String>> getBatchFiles()
```

## 请求语法\{#request-syntax}

```java
volumeBulkWriter.getBatchFiles()
```

**参数：**

*无*

**返回类型：**

*List\<List\<String>>*

**返回：**

文件路径列表。每个内部列表包含一批数据中按列组织的文件路径。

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

// 3. Append a row and commit
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("vector", new com.google.gson.Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
writer.appendRow(row);
writer.commit(false);

// 4. Get the batch files
java.util.List<java.util.List<String>> batchFiles = writer.getBatchFiles();
```
