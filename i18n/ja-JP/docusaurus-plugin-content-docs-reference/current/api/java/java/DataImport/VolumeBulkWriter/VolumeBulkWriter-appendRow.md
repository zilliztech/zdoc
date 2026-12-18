---
title: "appendRow() | Java"
slug: /java/java/VolumeBulkWriter-appendRow
sidebar_label: "appendRow()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、1 行を検証してライターに追加します。バッファーされたデータが設定された `chunkSize` を超えると、ライターは現在のファイルを自動的にコミットします。 | Java"
type: docx
token: IBAFdWOAKogmCIxHzVIc4NaDn4g
sidebar_position: 1
keywords: 
  - ベクトルインデックス
  - オープンソースのベクトルデータベース
  - オープンソースのベクトルデータベース
  - ベクトルデータベースの例
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - appendRow()
  - javaV230
displayed_sidebar: javaSidebar

---

# appendRow()

1 行を検証してライターに追加します。バッファーされたデータが設定された `chunkSize` を超えると、ライターは現在のファイルを自動的にコミットします。

[`StructFieldSchema`](./StructFieldSchema-StructFieldSchema) のフィールドには、バイナリ、float16、bfloat16、int8 のベクトル値を含めることができます。

```java
public void appendRow(JsonObject rowData)
```

**戻り値：**

*void*

この操作は値を返しません。

**例外：**

- **Exception**

    リクエストの検証、トランスポート、またはサーバーの実行に失敗した場合に発生します。例外メッセージで正確な失敗理由を確認してください。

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
```
