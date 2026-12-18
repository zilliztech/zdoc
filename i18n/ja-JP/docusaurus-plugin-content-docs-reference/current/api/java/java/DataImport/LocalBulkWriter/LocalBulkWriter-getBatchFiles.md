---
title: "getBatchFiles() | Java"
slug: /java/java/LocalBulkWriter-getBatchFiles
sidebar_label: "getBatchFiles()"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作では、現在の LocalBulkWriter インスタンスに渡されたファイルのリストを返します。 | Java"
type: docx
token: BLFEde4BuoCjTSxjYSUcZerEnOb
sidebar_position: 4
keywords: 
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - 動画の類似検索
  - ベクトル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - getBatchFiles()
  - javaV230
displayed_sidebar: javaSidebar

---

# getBatchFiles()

この操作では、現在の [LocalBulkWriter](./LocalBulkWriter-LocalBulkWriter) インスタンスに渡されたファイルのリストを返します。

```java
public List<List<String>> getBatchFiles()
```

## リクエスト構文\{#request-syntax}

```java
localBulkWriter.getBatchFiles()
```

**パラメーター:**

*なし*

**戻り値の型:**

*List\<List\<String>>*

**戻り値:**

ファイルパスのリストです。各内部リストには、1 バッチのデータに対応する列ベースのファイルパスが含まれます。

**例外:**

- **Exception**

    リクエストの検証、トランスポート、またはサーバーでの実行に失敗した場合にスローされます。正確な失敗理由については、例外メッセージを確認してください。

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
import java.util.List;

// 1. Define the collection schema and configure the writer
CreateCollectionReq.CollectionSchema schema = CreateCollectionReq.CollectionSchema.builder().build();
schema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
schema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(3).build());
LocalBulkWriterParam config = LocalBulkWriterParam.newBuilder()
        .withCollectionSchema(schema)
        .withLocalPath("/tmp/bulk_writer")
        .withFileType(BulkFileType.PARQUET)
        .build();

// 2. Create the writer, append a row, and commit
LocalBulkWriter localBulkWriter = new LocalBulkWriter(config);
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("vector", new Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f}));
localBulkWriter.appendRow(row);
localBulkWriter.commit(false);

// 3. Get the batch files
List<List<String>> batchFiles = localBulkWriter.getBatchFiles();
```
