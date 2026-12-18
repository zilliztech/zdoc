---
title: "getVolumeUploadResult() | Java"
slug: /java/java/VolumeBulkWriter-getVolumeUploadResult
sidebar_label: "getVolumeUploadResult()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、指定されたボリュームへの更新結果を取得します。 | Java"
type: docx
token: GoMYdKZRforUT0x23CDcyDKgnFf
sidebar_position: 6
keywords: 
  - 動画の重複排除
  - 動画の類似検索
  - ベクトル検索
  - 音声の類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - getVolumeUploadResult()
  - javaV230
displayed_sidebar: javaSidebar

---

# getVolumeUploadResult()

この操作は、指定されたボリュームへの更新結果を取得します。

```java
public UploadFilesResult getVolumeUploadResult()
```

**パラメーター：**

*なし*

**戻り値の型：**

*UploadFilesResult*

**戻り値：**

次のメソッドを持つ UploadFilesResult インスタンスです。

- `getVolumeName()`

    対象ボリュームの名前を返します。

- `setVolumeName()`

    対象ボリュームの名前を設定します。

- `getPath()`

    対象ボリュームにアップロードされたファイルのパスを返します。

- `setPath()`

    対象ボリュームにアップロードされたファイルのパスを設定します。

- `toString()`

    UploadFilesResult インスタンスを文字列化します。

**例外：**

- **Exception**

    リクエストの検証、トランスポート、またはサーバーでの実行に失敗した場合に発生します。正確な失敗理由については、例外メッセージを確認してください。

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
