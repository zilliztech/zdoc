---
title: "appendRow() | Java"
slug: /java/java/RemoteBulkWriter-appendRow
sidebar_label: "appendRow()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は 1 行を検証してライターに追加します。バッファリングされたデータが設定された `chunkSize` を超えると、ライターは現在のファイルを自動的にコミットします。 | Java"
type: docx
token: ZWoqd1OFgoYwGyxWmz9ciWwsnZx
sidebar_position: 6
keywords: 
  - LLM 評価
  - スパースとデンス
  - デンスベクトル
  - 階層型ナビゲート可能スモールワールド
  - zilliz
  - zilliz cloud
  - クラウド
  - appendRow()
  - javaV230
displayed_sidebar: javaSidebar

---

# appendRow()

1 行を検証してライターに追加します。バッファリングされたデータが設定された `chunkSize` を超えると、ライターは現在のファイルを自動的にコミットします。

[`StructFieldSchema`](./StructFieldSchema-StructFieldSchema) のフィールドには、バイナリ、float16、bfloat16、int8 のベクトル値を含めることができます。

```java
public void appendRow(JsonObject rowData)
```

**戻り値：**

*void*

この操作は値を返しません。

**例外：**

- **Exception**

    リクエストの検証、トランスポート、またはサーバーでの実行に失敗した場合にスローされます。正確な失敗理由を特定するには、例外メッセージを確認してください。

## 例\{#example}

```java
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import io.milvus.bulkwriter.RemoteBulkWriter;
import io.milvus.bulkwriter.RemoteBulkWriterParam;
import io.milvus.bulkwriter.common.clientenum.BulkFileType;
import io.milvus.bulkwriter.common.clientenum.CloudStorage;
import io.milvus.bulkwriter.connect.S3ConnectParam;
import io.milvus.bulkwriter.connect.StorageConnectParam;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

// 1. Define the collection schema and configure the writer
CreateCollectionReq.CollectionSchema schema = CreateCollectionReq.CollectionSchema.builder().build();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
schema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(3).build());
StorageConnectParam connectParam = S3ConnectParam.newBuilder()
        .withEndpoint("http://localhost:9000")
        .withCloudName(CloudStorage.MINIO.getCloudName())
        .withBucketName("a-bucket")
        .withAccessKey("minioadmin")
        .withSecretKey("minioadmin")
        .withRegion("us-east-1")
        .build();
RemoteBulkWriterParam config = RemoteBulkWriterParam.newBuilder()
        .withCollectionSchema(schema)
        .withRemotePath("bulk_data")
        .withFileType(BulkFileType.PARQUET)
        .withConnectParam(connectParam)
        .build();

// 2. Append a row
RemoteBulkWriter writer = new RemoteBulkWriter(config);
Gson gson = new Gson();
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("vector", gson.toJsonTree(new float[]{0.1f, 0.2f, 0.3f}));
writer.appendRow(row);
```
