---
title: "getVolumeUploadResult() | Java"
slug: /java/java/VolumeBulkWriter-getVolumeUploadResult
sidebar_label: "getVolumeUploadResult()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作检索对指定存储卷的更新结果。 | Java"
type: docx
token: GoMYdKZRforUT0x23CDcyDKgnFf
sidebar_position: 6
keywords: 
  - 视频去重
  - 视频相似度搜索
  - 向量检索
  - 音频相似度搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - getVolumeUploadResult()
  - javaV230
displayed_sidebar: javaSidebar

---

# getVolumeUploadResult()

此操作检索对指定存储卷的更新结果。

```java
public UploadFilesResult getVolumeUploadResult()
```

**参数：**

*无*

**返回类型：**

*UploadFilesResult*

**返回：**

一个具有以下方法的 UploadFilesResult 实例：

- `getVolumeName()`

    返回目标存储卷的名称。

- `setVolumeName()`

    设置目标存储卷的名称。

- `getPath()`

    返回上传到目标存储卷的文件路径。

- `setPath()`

    设置上传到目标存储卷的文件路径。

- `toString()`

    将 UploadFilesResult 实例转换为字符串。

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

// 3. Append rows and commit
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("vector", new com.google.gson.Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
writer.appendRow(row);
writer.commit(false);

// 4. Get the volume upload result
io.milvus.bulkwriter.model.UploadFilesResult result = writer.getVolumeUploadResult();
System.out.println("Target volume: " + result.getVolumeName());
System.out.println("Target paths: " + result.getPath());
```
