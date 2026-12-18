---
title: "VolumeBulkWriter | Java"
slug: /java/java/VolumeBulkWriter-VolumeBulkWriter
sidebar_label: "VolumeBulkWriter"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "VolumeBulkWriter インスタンスは、データを Zilliz Cloud ボリュームに書き込むために使用するコレクションスキーマ、出力パス、ボリューム接続を保持します。 | Java"
type: docx
token: NtxedWgOpof2Qtx8BU2ckktunWc
sidebar_position: 7
keywords: 
  - ベクトル検索
  - knn アルゴリズム
  - HNSW
  - 非構造化データとは
  - zilliz
  - zilliz cloud
  - クラウド
  - VolumeBulkWriter
  - javaV230
displayed_sidebar: javaSidebar

---

import Admonition from '@theme/Admonition';

# VolumeBulkWriter

コレクションスキーマ、出力パス、ボリューム接続を含めて VolumeBulkWriter を構成します。

```java
public class VolumeBulkWriter
```

<Admonition type="info" icon="📘" title="Notes">

**VolumeBulkWriter** オブジェクトは、生データを Milvus が理解できる形式で Zilliz Cloud ボリュームに書き換えることを目的としています。

</Admonition>

**ビルダーメソッド：**

- `withCollectionSchema(CollectionSchemaParam collectionSchema)`

    `CollectionSchemaParam` で定義される対象コレクションのスキーマです。ビルダーは内部的にこのスキーマを v2 コレクションスキーマに変換します。

- `withCollectionSchema(CreateCollectionReq.CollectionSchema collectionSchema)`

    [CollectionSchema](./CollectionSchema-CollectionSchema) で定義される対象コレクションのスキーマです。

- `withRemotePath(String remotePath)`

    書き換えられたデータファイルが保存される、対象ボリューム内のパスです。

- `withChunkSize(long chunkSize)`

    生成される各ファイルセグメントの最大サイズ（バイト単位）です。デフォルト値は **134,217,728** バイト（**128 MB**）です。

- `withFileType(BulkFileType fileType)`

    出力ファイル形式です。使用可能な値については、[`BulkFileType`](./DataImport-BulkFileType) を参照してください。

- `withConfig(String key, Object value)`

    出力ファイル処理に使用する省略可能なキーと値の設定です。`CSV` 出力では、`sep` を使用して区切り文字を設定し、`nullkey` を使用して null 値を表す文字列を設定します。

- `withCloudEndpoint(String cloudEndpoint)`

    Zilliz Cloud のパブリック API エンドポイントです。この値には `https://api.cloud.zilliz.com` を設定します。

- `withApiKey(String apiKey)`

    リクエストの認証に使用する Zilliz Cloud API キーです。

- `withVolumeName(String volumeName)`

    対象の Zilliz Cloud ボリュームの名前です。

- `withConnectType(ConnectType connectType)`

    ボリュームへのアクセスに使用する接続戦略です。デフォルト値は `ConnectType.AUTO` です。指定可能な値は次のとおりです：

    - **AUTO**

        内部接続とパブリック接続のいずれかを自動的に選択します。

    - **INTERNAL**

        内部接続を使用します。通常は、サービスと同じプライベートネットワーク内で使用されます。

    - **PUBLIC**

        インターネット経由のパブリック接続を使用します。

## 例\{#example}

コレクションスキーマ、出力パス、ボリューム接続を含めて VolumeBulkWriter を構成します。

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

```
