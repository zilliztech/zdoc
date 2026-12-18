---
title: "LocalBulkWriter | Java"
slug: /java/java/LocalBulkWriter-LocalBulkWriter
sidebar_label: "LocalBulkWriter"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "LocalBulkWriter インスタンスは、生データを Milvus が理解できる形式でローカルに書き換えます。 | Java"
type: docx
token: N9dldTSNMopDzfxXCTmcKSGynvd
sidebar_position: 5
keywords: 
  - ベクトルデータベースとは
  - vectordb
  - マルチモーダルベクトルデータベース検索
  - 検索拡張生成
  - zilliz
  - zilliz cloud
  - クラウド
  - LocalBulkWriter
  - javaV230
displayed_sidebar: javaSidebar

---

import Admonition from '@theme/Admonition';

# LocalBulkWriter

**LocalBulkWriter** インスタンスは、生データを Milvus が理解できる形式でローカルに書き換えます。

```java
io.milvus.bulkwriter.LocalBulkWriter
```

## コンストラクター\{#constructor}

スキーマ、出力パス、セグメントサイズ、ファイルタイプを指定して **LocalBulkWriter** インスタンスを構築します。

<Admonition type="info" icon="📘" title="Notes">

**LocalBulkWriter** オブジェクトは、生データを Milvus が理解できる形式でローカルに書き換えることを目的としています。

</Admonition>

```java
LocalBulkWriter(LocalBulkWriterParam bulkWriterParam)
```

**パラメーター：**

- **bulkWriterParam** (*LocalBulkWriterParam*)

    [LocalBulkWriterParam](./LocalBulkWriter-LocalBulkWriter) インスタンスです。

## LocalBulkWriterParam\{#localbulkwriterparam}

**LocalBulkWriterParam** を使用すると、**LocalBulkWriter** インスタンスのプロパティを 1 か所で設定できるため、**LocalBulkWriter** クラスをインスタンス化できます。

```java
LocalBulkWriterParam.newBuilder()
    .withCollectionSchema(CreateCollectionReq.CollectionSchema collectionSchema)
    .withLocalPath(String localPath)
    .withChunkSize(long chunkSize)
    .withFileType(BulkFileType fileType)
    .withConfig(String key, Object val)
    .build()
```

**ビルダーメソッド：**

- `withCollectionSchema(CreateCollectionReq.CollectionSchema collectionSchema)`

    [CollectionSchema](./CollectionSchema-CollectionSchema) をインスタンス化して定義される対象コレクションのスキーマです。

- `withLocalPath(String localPath)`

    書き換えられたデータを格納するディレクトリへのパスです。

- `withChunkSize(long chunkSize)`

    ファイルセグメントの最大サイズです。生データを書き換える際、Milvus は生データをセグメントに分割します。

    デフォルト値は **536,870,912** バイトで、**512 MB** です。

    <Admonition type="info" icon="📘" title="Notes">

    BulkWriter がデータをセグメント化する方法は、対象のファイルタイプによって異なります。

    生成されたファイルが指定されたセグメントサイズを超える場合、BulkWriter は複数のファイルを作成し、それぞれがセグメントサイズを超えないように連番で名前を付けます。

    </Admonition>

- `withFileType(BulkFileType fileType)`

    出力ファイルのタイプです。指定可能なオプションは、[BulkFileType](./DataImport-BulkFileType) に記載されています。

- `withConfig(String key, Object val)`

    CSV ファイルを処理するためのオプション設定を指定する辞書です。このパラメーターは、`withFileType()` で `fileType` を `CSV` に設定した場合にのみ適用されます。辞書には、次のゲッターが含まれます：

    - **sep** (*string*)

        CSV ファイルの区切り文字です。値は長さ 1 の文字列である必要があり、デフォルトは `","` です。次の文字列は使用できません：`"\0"`、`"\n"`、`"\r"`、`"""`。

    - **nullkey** (*string*)

        null 値を表す特別な文字列です。デフォルト値は空の文字列 `""` です。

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

// 1. Define the collection schema
CreateCollectionReq.CollectionSchema collectionSchema = CreateCollectionReq.CollectionSchema.builder().build();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(4).build());

// 2. Configure the LocalBulkWriter
LocalBulkWriterParam bulkWriterParam = LocalBulkWriterParam.newBuilder()
        .withCollectionSchema(collectionSchema)
        .withLocalPath("/tmp/bulk_writer")
        .withFileType(BulkFileType.PARQUET)
        .withChunkSize(128 * 1024 * 1024)
        .build();

try (LocalBulkWriter localBulkWriter = new LocalBulkWriter(bulkWriterParam)) {
    // 3. Append rows
    Gson GSON_INSTANCE = new Gson();
    for (int i = 0; i < 100; i++) {
        JsonObject row = new JsonObject();
        row.addProperty("id", (long) i);
        row.add("vector", GSON_INSTANCE.toJsonTree(new float[]{i * 0.1f, i * 0.2f, i * 0.3f, i * 0.4f}));

        localBulkWriter.appendRow(row);
    }

    // 4. Commit and collect the batch files
    localBulkWriter.commit(false);
    List<List<String>> batchFiles = localBulkWriter.getBatchFiles();
    System.out.printf("Local writer done! output local files: %s%n", batchFiles);
} catch (Exception e) {
    System.out.println("Local writer catch exception: " + e);
    throw e;
}
```
