---
title: "close() | Java"
slug: /java/java/VolumeBulkWriter-close
sidebar_label: "close()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、現在の VolumeBulkWriter インスタンスを閉じます。 | Java"
type: docx
token: XNDudZqpgo0Fj3xnXYnckQlYn3d
sidebar_position: 2
keywords: 
  - llm-as-a-judge
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - 動画類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - close()
  - javaV230
displayed_sidebar: javaSidebar

---

# close()

この操作は、現在の [VolumeBulkWriter](./VolumeBulkWriter-VolumeBulkWriter) インスタンスを閉じます。

```java
public void close()
```

## リクエスト構文\{#request-syntax}

```java
volumeBulkWriter.close()
```

**パラメーター：**

*なし*

**戻り値の型：**

*void*

**戻り値：**

この操作は値を返しません。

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

// 3. Append a row
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("vector", new com.google.gson.Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
writer.appendRow(row);

// 4. Close the writer
writer.close();
```
