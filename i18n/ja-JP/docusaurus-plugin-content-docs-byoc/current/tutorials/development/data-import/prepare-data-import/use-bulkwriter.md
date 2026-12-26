---
title: "ソースデータの準備 | BYOC"
slug: /use-bulkwriter
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このページでは、コレクションへのデータの一括挿入を開始する前に検討すべき事項について説明します。 | BYOC"
type: origin
displayed_sidebar: default
token: shared-use-bulkwriter
sidebar_label: "BulkWriter の使用"
sidebar_position: 1
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/data-import/prepare-source-data.md"

---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# ソースデータの準備

このページでは、コレクションへのデータの一括挿入を開始する前に検討すべき事項について説明します。

## 事前準備\{#before-you-start}

対象のコレクションでは、ソースデータをそのスキーマにマッピングする必要があります。以下の図は、受け入れ可能なソースデータが対象コレクションのスキーマにどのようにマッピングされるかを示しています。

![データをスキーマにマッピング](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/ade810a4c612fbaaab864cf1afccd25fac565ba5a59ad061a75b2b9f9e41f6e2.png)

データを注意深く確認し、それに応じて対象コレクションのスキーマを設計してください。

上の図の JSON データを例にすると、rows リストには 2 つのエンティティがあり、各行には 6 つのフィールドがあります。コレクションスキーマには、そのうち **id**、**ベクトル**、**scalar_1**、**scalar_2** の 4 つが選択的に含まれています。

スキーマを設計する際に検討すべき点がさらに 2 つあります：

- **AutoID を有効にするかどうか**

    **id** フィールドは、コレクションの主フィールドとして機能します。主フィールドを自動でインクリメントするには、スキーマで **AutoID** を有効にします。この場合、ソースデータの各行から **id** フィールドを除外する必要があります。

- **動的フィールドを有効にするかどうか**

    スキーマで動的フィールドを有効にすると、対象のコレクションは事前定義されたスキーマに含まれないフィールドも格納できます。**&#36;meta** フィールドは、動的フィールドとその値をキーと値のペアで保持するための予約済み JSON フィールドです。上の図では、**dynamic_field_1** と **dynamic_field_2** の各フィールドとその値が、**&#36;meta** フィールドにキーと値のペアとして保存されます。

次のコードは、上の図で示したコレクションのスキーマを設定する方法を示しています。

- **Python**: 詳細については、SDK リファレンスの [`create_schema()`](https://milvus.io/api-reference/pymilvus/v2.4.x/MilvusClient/Collections/create_schema.md) および [`add_field()`](https://milvus.io/api-reference/pymilvus/v2.4.x/MilvusClient/CollectionSchema/add_field.md) を参照してください。
- **Java**: 詳細については、SDK リファレンスの [`CollectionSchema`](https://milvus.io/api-reference/java/v2.4.x/v2/CollectionSchema/CollectionSchema.md) を参照してください。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>
<TabItem value='python'>

```python
from pymilvus import MilvusClient, DataType

# You need to work out a collection schema out of your dataset.
schema = MilvusClient.create_schema(
    auto_id=False,
    enable_dynamic_field=True
)

DIM = 512

schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True),
schema.add_field(field_name="bool", datatype=DataType.BOOL),
schema.add_field(field_name="int8", datatype=DataType.INT8),
schema.add_field(field_name="int16", datatype=DataType.INT16),
schema.add_field(field_name="int32", datatype=DataType.INT32),
schema.add_field(field_name="int64", datatype=DataType.INT64),
schema.add_field(field_name="float", datatype=DataType.FLOAT),
schema.add_field(field_name="double", datatype=DataType.DOUBLE),
schema.add_field(field_name="varchar", datatype=DataType.VARCHAR, max_length=512),
schema.add_field(field_name="json", datatype=DataType.JSON),
schema.add_field(field_name="array_str", datatype=DataType.ARRAY, max_capacity=100, element_type=DataType.VARCHAR, max_length=128)
schema.add_field(field_name="array_int", datatype=DataType.ARRAY, max_capacity=100, element_type=DataType.INT64)
schema.add_field(field_name="float_vector", datatype=DataType.FLOAT_VECTOR, dim=DIM),
schema.add_field(field_name="binary_vector", datatype=DataType.BINARY_VECTOR, dim=DIM),
schema.add_field(field_name="float16_vector", datatype=DataType.FLOAT16_VECTOR, dim=DIM),
# schema.add_field(field_name="bfloat16_vector", datatype=DataType.BFLOAT16_VECTOR, dim=DIM),
schema.add_field(field_name="sparse_vector", datatype=DataType.SPARSE_FLOAT_VECTOR)

schema.verify()

print(schema)
```

</TabItem>

<TabItem value='java'>

```java
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import io.milvus.bulkwriter.BulkImport;
import io.milvus.bulkwriter.RemoteBulkWriter;
import io.milvus.bulkwriter.RemoteBulkWriterParam;
import io.milvus.bulkwriter.common.clientenum.BulkFileType;
import io.milvus.bulkwriter.common.clientenum.CloudStorage;
import io.milvus.bulkwriter.connect.S3ConnectParam;
import io.milvus.bulkwriter.connect.StorageConnectParam;
import io.milvus.bulkwriter.request.describe.MilvusDescribeImportRequest;
import io.milvus.bulkwriter.request.import_.MilvusImportRequest;
import io.milvus.bulkwriter.request.list.MilvusListImportJobsRequest;
import io.milvus.common.utils.Float16Utils;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.*;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.util.*;
import java.util.concurrent.TimeUnit;

private static final String STORAGE_ENDPOINT = "s3.us-east-1.amazonaws.com";
private static final String BUCKET_NAME = "YOUR_BUCKET_NAME";
private static final String ACCESS_KEY = "YOUR_ACCESS_KEY";
private static final String SECRET_KEY = "YOUR_SECRET_KEY";

private static final Integer DIM = 512;
private static final Gson GSON_INSTANCE = new Gson();

private static CreateCollectionReq.CollectionSchema createSchema() {
    CreateCollectionReq.CollectionSchema schema = CreateCollectionReq.CollectionSchema.builder()
        .enableDynamicField(true)
        .build();
    schema.addField(AddFieldReq.builder()
            .fieldName("id")
            .dataType(io.milvus.v2.common.DataType.Int64)
            .isPrimaryKey(Boolean.TRUE)
            .autoID(false)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("bool")
            .dataType(DataType.Bool)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("int8")
            .dataType(DataType.Int8)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("int16")
            .dataType(DataType.Int16)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("int32")
            .dataType(DataType.Int32)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("int64")
            .dataType(DataType.Int64)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("float")
            .dataType(DataType.Float)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("double")
            .dataType(DataType.Double)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("varchar")
            .dataType(DataType.VarChar)
            .maxLength(512)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("json")
            .dataType(io.milvus.v2.common.DataType.JSON)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("array_int")
            .dataType(io.milvus.v2.common.DataType.Array)
            .maxCapacity(100)
            .elementType(io.milvus.v2.common.DataType.Int64)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("array_str")
            .dataType(io.milvus.v2.common.DataType.Array)
            .maxCapacity(100)
            .elementType(io.milvus.v2.common.DataType.VarChar)
            .maxLength(128)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("float_vector")
            .dataType(io.milvus.v2.common.DataType.FloatVector)
            .dimension(DIM)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("binary_vector")
            .dataType(io.milvus.v2.common.DataType.BinaryVector)
            .dimension(DIM)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("float16_vector")
            .dataType(io.milvus.v2.common.DataType.Float16Vector)
            .dimension(DIM)
            .build());
    schema.addField(AddFieldReq.builder()
            .fieldName("sparse_vector")
            .dataType(io.milvus.v2.common.DataType.SparseFloatVector)
            .build());

    return schema;
}
```

</TabItem>

</Tabs>

## ソースファイル内の StructArray フィールド\{#structarray-fields-in-source-files}

[StructArray](./use-array-of-structs) フィールドの表現方法は、ソースファイル形式ごとに異なります。インポートリーダーは、次のいずれかの形式を想定しています：

| 形式 | StructArray フィールドの形式 |
| --- | --- |
| JSON、JSONL | フィールド値はオブジェクトのリストで、Struct 要素ごとに 1 つあり、サブフィールド名をキーとします：`"chunks": [{"text": "...", "section": "index", "emb": [0.1, 0.2]}, ...]`。 |
| CSV | セルには、JSON 形式と同じ JSON テキストが格納されます。インポートジョブに設定された `nullkey` または JSON の `null` は、null の StructArray 値を示します。 |
| Parquet | StructArray フィールドごとに `list<struct<...>>` 型の列が 1 つあり、サブフィールドごとに struct の子が 1 つあります。スカラーのサブフィールドはスカラーの子、ベクトルのサブフィールドはその要素型のリスト（`list<float32>` など）で、配列のサブフィールド（Zilliz Cloud 3.0.6 以降）は `list<T>` の子です。 |
| NumPy | サポートされていません。NumPy ファイルはトップレベルのフィールドごとに 1 ファイルを保持し、StructArray フィールドを表す方法はありません。StructArray フィールドを含むコレクションには、JSON、CSV、または Parquet ファイルを使用してください。 |

以下のルールは、サポートされるすべての形式の StructArray 値に適用されます：

<NextChannel action="exclude">

- 各 Struct 要素内では、`chunks[text]` のようなパスではなく、サブフィールド名を使用します。`chunks[text]` という名前のフラットな列またはキーは拒否されます。

- Struct 要素自体を null にすることはできません（`[null, {...}]` など）。StructArray 値全体を null にできるのは、StructArray フィールドが null 許容の場合だけです。Zilliz Cloud 3.0.6 より前は、すべての Struct 要素ですべてのサブフィールドを指定する必要がありました。

- コレクションのサブフィールドではないキーまたは Parquet の子（削除されたサブフィールドを含む）は無視されます。

- Zilliz Cloud 3.0.6 以降、要素レベルで null 許容のサブフィールドについてキーが欠落している場合、または値が `null` の場合は、その Struct 要素の null 値としてインポートされるため、サブフィールドが追加される前に書き込まれたファイルもそのサブフィールドなしでインポートできます。それ以外の場所に `null` があるとインポートは失敗します。配列のサブフィールドでは、`null` は null の内部配列であり、内部配列内の `null` は、サブフィールドが許容する場合の null の内部値です。

- Zilliz Cloud 3.0.6 以降、バックアップの復元などの binlog インポート、およびスナップショットソースのインポートは、要素レベルで null 許容のサブフィールドまたはスカラー配列のサブフィールドを持つコレクションでは拒否されます。

</NextChannel>

<NextChannel action="include">

- 各 Struct 要素内では、`chunks[text]` のようなパスではなく、サブフィールド名を使用します。`chunks[text]` という名前のフラットな列またはキーは拒否されます。

- Struct 要素自体を null にすることはできません（`[null, {...}]` など）。StructArray 値全体を null にできるのは、StructArray フィールドが null 許容の場合だけです。Zilliz Cloud 3.0.6 より前は、すべての Struct 要素ですべてのサブフィールドを指定する必要がありました。

- コレクションのサブフィールドではないキーまたは Parquet の子（削除されたサブフィールドを含む）は無視されます。

- Zilliz Cloud 3.0.6 以降、要素レベルで null 許容のサブフィールドについてキーが欠落している場合、または値が `null` の場合は、その Struct 要素の null 値としてインポートされるため、サブフィールドが追加される前に書き込まれたファイルもそのサブフィールドなしでインポートできます。それ以外の場所に `null` があるとインポートは失敗します。配列のサブフィールドでは、`null` は null の内部配列であり、内部配列内の `null` は、サブフィールドが許容する場合の null の内部値です。

- Zilliz Cloud 3.0.8 以降、binlog インポート（バックアップからの復元）では、要素レベルで null 許容のサブフィールド、スカラー配列のサブフィールド、および追加または削除されたサブフィールドを持つコレクションを受け入れます。詳細については、[バックアップの復元ソース](#backup-restore-sources) を参照してください。

</NextChannel>

pymilvus の [BulkWriter](#set-up-bulkwriter) は、要素レベルで null 許容のサブフィールドや null 許容の StructArray 値を含め、サポートされるすべての形式で上記の StructArray 形式をサポートします。ライターの `add_row()` 呼び出しでも同じ行形式を使用してください。

<NextChannel action="include">

### バックアップの復元ソース\{#backup-restore-sources}

binlog インポートは、行ファイルを読み取るのではなく、保存済みのセグメントからデータをコピーするため、上記のファイル形式とは異なるルールに従います。Zilliz Cloud 3.0.8 以降、binlog インポートは、要素レベルで null 許容のサブフィールド、スカラー配列のサブフィールド、および追加または削除されたサブフィールドを持つコレクションを受け入れます。

| ソース | 要素レベルで null 許容のサブフィールドおよびスカラー配列のサブフィールド | 追加または削除されたサブフィールド | ソースデータ内の削除 |
| --- | --- | --- | --- |
| Storage V1 セグメントの binlog 復元 | 3.0.8 以降でサポートされています。V1 セグメントはこれらのサブフィールドを格納できませんが、これらのサブフィールドを持つターゲットコレクションに従来の V1 バックアップを復元できます。 | 3.0.8 以降、以下の条件の下でサポートされています。 | バックアップ時に記録された削除は、復元後に反映されます。 |
| Storage V2 セグメントの binlog 復元 | 3.0.8 以降でサポートされています。 | 3.0.8 以降、以下の条件の下でサポートされています。 | バックアップ時に記録された削除は、復元後に反映されます。 |

このようなコレクションを復元する場合、以下の条件が適用されます：

- **追加されたサブフィールドが null で埋められることを想定してください。** サブフィールドが追加される前に書き込まれたセグメントには、そのサブフィールドの列が格納されていません。欠落しているサブフィールドが要素レベルで null 許容の場合は、インポートは、保存されている兄弟サブフィールドの要素数を使用して各 Struct 要素を再構築し、その数だけ null 値（ネストされた配列のサブフィールドの場合は、その数だけ null の内部配列）を埋めます。サブフィールドがすべてセグメントに存在しない null 許容の StructArray フィールドは、null 値として復元されます。

- **インポートが拒否される条件を把握してください。** 必須列にソースデータがない場合、インポートは失敗します。具体的には、null 許容ではなく、デフォルト値がなく、動的フィールドでもないターゲットフィールド（復元中は関数が再実行されないため、関数の出力フィールドも含まれます）、null 許容でも要素レベルで null 許容でもないベクトル列、または保存データに要素レベルで null 許容ではないサブフィールドが欠落している StructArray フィールドが対象です。サブフィールドがまったく格納されていない StructArray フィールドは、そのフィールドが null 許容でない場合に拒否されます。

</NextChannel>

スキーマ側の制限については、[StructArray Limits](./struct-array-limits#import-and-storage-limits) を参照してください。

## BulkWriter のセットアップ\{#set-up-bulkwriter}

**BulkWriter** は、生のデータセットを RESTful Import API でインポートするのに適した形式に変換するためのツールです。2 種類のライターがあります：

- **LocalBulkWriter**: 指定されたデータセットを読み取り、扱いやすい形式に変換します。
- **RemoteBulkWriter**: LocalBulkWriter と同じ処理を実行し、さらに変換されたデータファイルを指定されたリモートオブジェクトストレージバケットに転送します。

**RemoteBulkWriter** が **LocalBulkWriter** と異なる点は、**RemoteBulkWriter** が変換されたデータファイルを対象のオブジェクトストレージバケットに転送することです。

### LocalBulkWriter のセットアップ\{#set-up-localbulkwriter}

**LocalBulkWriter** は、ソースデータセットから行を追加し、指定された形式のローカルファイルにコミットします。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>
<TabItem value='python'>

```python
from pymilvus.bulk_writer import LocalBulkWriter, BulkFileType
# Use `from pymilvus import LocalBulkWriter, BulkFileType`
# when you use pymilvus earlier than 2.4.2

writer = LocalBulkWriter(
    schema=schema,
    local_path='.',
    segment_size=512 * 1024 * 1024, # Default value
    file_type=BulkFileType.PARQUET
)
```

</TabItem>

<TabItem value='java'>

```java
import io.milvus.bulkwriter.LocalBulkWriter;
import io.milvus.bulkwriter.LocalBulkWriterParam;
import io.milvus.bulkwriter.common.clientenum.BulkFileType;

LocalBulkWriterParam localBulkWriterParam = LocalBulkWriterParam.newBuilder()
    .withCollectionSchema(schema)
    .withLocalPath(".")
    .withChunkSize(512 * 1024 * 1024)
    .withFileType(BulkFileType.PARQUET)
    .build();

LocalBulkWriter localBulkWriter = new LocalBulkWriter(localBulkWriterParam);
```

</TabItem>

</Tabs>

**LocalBulkWriter** を作成する際は、次のパラメーターを設定します：

- **Python**: 作成したスキーマを `schema` で参照し、`local_path` を出力ディレクトリに設定し、`file_type` を出力ファイル形式に設定し、必要に応じて `segment_size` を設定して大きなデータセットを分割します。詳細については、SDK リファレンスの [LocalBulkWriter](https://milvus.io/api-reference/pymilvus/v2.4.x/DataImport/LocalBulkWriter/LocalBulkWriter.md) を参照してください。
- **Java**: 作成したスキーマを `CollectionSchema()` で参照し、`withLocalPath()` で出力ディレクトリを設定し、`withFileType()` で出力ファイル形式を設定し、必要に応じて `withChunkSize()` を設定して大きなデータセットを分割します。

### RemoteBulkWriter のセットアップ\{#set-up-remotebulkwriter}

`RemoteBulkWriter` は、処理済みのデータをリモートオブジェクトストレージバケット（AWS S3、Google Cloud Storage、Azure Blob Storage、Alibaba Cloud OSS など）に直接書き込み、そのデータを Zilliz Cloud にインポートできるようにします。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>
<TabItem value='python'>

```python
from pymilvus.bulk_writer import RemoteBulkWriter, BulkFileType

# Object storage credentials and bucket settings
ACCESS_KEY = "YOUR_ACCESS_KEY"
SECRET_KEY = "YOUR_SECRET_KEY"
BUCKET_NAME = "YOUR_BUCKET_NAME"

# Connection parameters for your remote object storage bucket (for example, AWS S3)
conn = RemoteBulkWriter.S3ConnectParam(
    endpoint="s3.us-east-1.amazonaws.com",
    access_key=ACCESS_KEY,
    secret_key=SECRET_KEY,
    bucket_name=BUCKET_NAME,
    secure=True,
)

writer = RemoteBulkWriter(
    schema=schema,
    remote_path="/",
    connect_param=conn,
    file_type=BulkFileType.PARQUET,
)

print("bulk writer created.")
```

</TabItem>

<TabItem value='java'>

```java
private static RemoteBulkWriter createRemoteBulkWriter(CreateCollectionReq.CollectionSchema collectionSchema) throws IOException {
    StorageConnectParam connectParam = S3ConnectParam.newBuilder()
            .withEndpoint(STORAGE_ENDPOINT)
            .withBucketName(BUCKET_NAME)
            .withAccessKey(ACCESS_KEY)
            .withSecretKey(SECRET_KEY)
            .build();

    RemoteBulkWriterParam bulkWriterParam = RemoteBulkWriterParam.newBuilder()
            .withCollectionSchema(collectionSchema)
            .withRemotePath("bulk_data")
            .withFileType(BulkFileType.PARQUET)
            .withChunkSize(128 * 1024 * 1024)
            .withConnectParam(connectParam)
            .build();

    return new RemoteBulkWriter(bulkWriterParam);
}
```

</TabItem>

</Tabs>

## 動的スキーマのサポート\{#dynamic-schema-support}

スキーマで動的フィールドを有効にしている場合（`enable_dynamic_field=True`）、`BulkWriter` を通じて追加する各行に未定義のスカラーフィールドを含めることができます。未定義のフィールドはすべて、予約済みの `$meta` JSON フィールドに自動的に格納されます。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>
<TabItem value='python'>

```python
for i in range(10000):
    writer.append_row({
        "id": i,
        "vector": [random.uniform(-1, 1) for _ in range(768)],
        "dynamic_field_1": random.choice([True, False]),
        "dynamic_field_2": random.randint(0, 100),
    })

writer.commit()
```

</TabItem>

<TabItem value='java'>

```java
for (int i = 0; i < 10000; i++) {
    JsonObject row = new JsonObject();
    row.addProperty("id", Long.valueOf(i));
    row.add("vector", GSON_INSTANCE.toJsonTree(generateFloatVectors(768)));
    row.addProperty("dynamic_field_1", new Random().nextBoolean());
    row.addProperty("dynamic_field_2", new Random().nextInt(100));
    writer.appendRow(row);
}

writer.commit(false);
```

</TabItem>

</Tabs>

## 書き込みの開始\{#start-writing}

- **Python**: **BulkWriter** は、`append_row()` でソースデータセットから行を追加し、`commit()` で追加した行をローカルファイルまたはリモートバケットにコミットします。
- **Java**: **BulkWriter** は、`appendRow()` でソースデータセットから行を追加し、`commit()` で追加した行をローカルファイルまたはリモートバケットにコミットします。

デモンストレーションのため、次のコードはランダムに生成されたデータを追加します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>
<TabItem value='python'>

```python
import random, string, json
import numpy as np
import tensorflow as tf

def generate_random_str(length=5):
    letters = string.ascii_uppercase
    digits = string.digits

    return ''.join(random.choices(letters + digits, k=length))

# optional input for binary vector:
# 1. list of int such as [1, 0, 1, 1, 0, 0, 1, 0]
# 2. numpy array of uint8
def gen_binary_vector(to_numpy_arr):
    raw_vector = [random.randint(0, 1) for i in range(DIM)]
    if to_numpy_arr:
        return np.packbits(raw_vector, axis=-1)
    return raw_vector

# optional input for float vector:
# 1. list of float such as [0.56, 1.859, 6.55, 9.45]
# 2. numpy array of float32
def gen_float_vector(to_numpy_arr):
    raw_vector = [random.random() for _ in range(DIM)]
    if to_numpy_arr:
        return np.array(raw_vector, dtype="float32")
    return raw_vector

# # optional input for bfloat16 vector:
# # 1. list of float such as [0.56, 1.859, 6.55, 9.45]
# # 2. numpy array of bfloat16
# def gen_bf16_vector(to_numpy_arr):
#     raw_vector = [random.random() for _ in range(DIM)]
#     if to_numpy_arr:
#         return tf.cast(raw_vector, dtype=tf.bfloat16).numpy()
#     return raw_vector

# optional input for float16 vector:
# 1. list of float such as [0.56, 1.859, 6.55, 9.45]
# 2. numpy array of float16
def gen_fp16_vector(to_numpy_arr):
    raw_vector = [random.random() for _ in range(DIM)]
    if to_numpy_arr:
        return np.array(raw_vector, dtype=np.float16)
    return raw_vector

# optional input for sparse vector:
# only accepts dict like {2: 13.23, 45: 0.54} or {"indices": [1, 2], "values": [0.1, 0.2]}
# note: no need to sort the keys
def gen_sparse_vector(pair_dict: bool):
    raw_vector = {}
    dim = random.randint(2, 20)
    if pair_dict:
        raw_vector["indices"] = [i for i in range(dim)]
        raw_vector["values"] = [random.random() for _ in range(dim)]
    else:
        for i in range(dim):
            raw_vector[i] = random.random()
    return raw_vector

for i in range(10000):
    writer.append_row({
        "id": np.int64(i),
        "bool": True if i % 3 == 0 else False,
        "int8": np.int8(i%128),
        "int16": np.int16(i%1000),
        "int32": np.int32(i%100000),
        "int64": np.int64(i),
        "float": np.float32(i/3),
        "double": np.float64(i/7),
        "varchar": f"varchar_{i}",
        "json": json.dumps({"dummy": i, "ok": f"name_{i}"}),
        "array_str": np.array([f"str_{k}" for k in range(5)], np.dtype("str")),
        "array_int": np.array([k for k in range(10)], np.dtype("int64")),
        "float_vector": gen_float_vector(True),
        "binary_vector": gen_binary_vector(True),
        "float16_vector": gen_fp16_vector(True),
        # "bfloat16_vector": gen_bf16_vector(True),
        "sparse_vector": gen_sparse_vector(True),
        f"dynamic_{i}": i,
    })
    if (i+1)%1000 == 0:
        writer.commit()
        print('committed')

print(writer.batch_files)
```

</TabItem>

<TabItem value='java'>

```java
private static byte[] genBinaryVector() {
    Random ran = new Random();
    int byteCount = DIM / 8;
    ByteBuffer vector = ByteBuffer.allocate(byteCount);
    for (int i = 0; i < byteCount; ++i) {
        vector.put((byte) ran.nextInt(Byte.MAX_VALUE));
    }
    return vector.array();
}

private static List<Float> genFloatVector() {
    Random ran = new Random();
    List<Float> vector = new ArrayList<>();
    for (int i = 0; i < DIM; ++i) {
        vector.add(ran.nextFloat());
    }
    return vector;
}

private static byte[] genFloat16Vector() {
    List<Float> originalVector = genFloatVector();
    return Float16Utils.f32VectorToFp16Buffer(originalVector).array();
}

private static SortedMap<Long, Float> genSparseVector() {
    Random ran = new Random();
    SortedMap<Long, Float> sparse = new TreeMap<>();
    int dim = ran.nextInt(18) + 2; // [2, 20)
    for (int i = 0; i < dim; ++i) {
        sparse.put((long)ran.nextInt(1000000), ran.nextFloat());
    }
    return sparse;
}

private static List<String> genStringArray(int length) {
    List<String> arr = new ArrayList<>();
    for (int i = 0; i < length; i++) {
        arr.add("str_" + i);
    }
    return arr;
}

private static List<Long> genIntArray(int length) {
    List<Long> arr = new ArrayList<>();
    for (long i = 0; i < length; i++) {
        arr.add(i);
    }
    return arr;
}

private static RemoteBulkWriter createRemoteBulkWriter(CreateCollectionReq.CollectionSchema collectionSchema) throws IOException {
    StorageConnectParam connectParam = S3ConnectParam.newBuilder()
            .withEndpoint(MINIO_ENDPOINT)
            .withBucketName(BUCKET_NAME)
            .withAccessKey(ACCESS_KEY)
            .withSecretKey(SECRET_KEY)
            .build();
    RemoteBulkWriterParam bulkWriterParam = RemoteBulkWriterParam.newBuilder()
            .withCollectionSchema(collectionSchema)
            .withRemotePath("/")
            .withConnectParam(connectParam)
            .withFileType(BulkFileType.PARQUET)
            .build();
    return new RemoteBulkWriter(bulkWriterParam);
}

private static List<List<String>> uploadData() throws Exception {
    CreateCollectionReq.CollectionSchema collectionSchema = createSchema();
    try (RemoteBulkWriter remoteBulkWriter = createRemoteBulkWriter(collectionSchema)) {
        for (int i = 0; i < 10000; ++i) {
            JsonObject rowObject = new JsonObject();

            rowObject.addProperty("id", i);
            rowObject.addProperty("bool", i % 3 == 0);
            rowObject.addProperty("int8", i % 128);
            rowObject.addProperty("int16", i % 1000);
            rowObject.addProperty("int32", i % 100000);
            rowObject.addProperty("int64", i);
            rowObject.addProperty("float", i / 3);
            rowObject.addProperty("double", i / 7);
            rowObject.addProperty("varchar", "varchar_" + i);
            rowObject.addProperty("json", String.format("{\"dummy\": %s, \"ok\": \"name_%s\"}", i, i));
            rowObject.add("array_str", GSON_INSTANCE.toJsonTree(genStringArray(5)));
            rowObject.add("array_int", GSON_INSTANCE.toJsonTree(genIntArray(10)));
            rowObject.add("float_vector", GSON_INSTANCE.toJsonTree(genFloatVector()));
            rowObject.add("binary_vector", GSON_INSTANCE.toJsonTree(genBinaryVector()));
            rowObject.add("float16_vector", GSON_INSTANCE.toJsonTree(genFloat16Vector()));
            rowObject.add("sparse_vector", GSON_INSTANCE.toJsonTree(genSparseVector()));
            rowObject.addProperty("dynamic", "dynamic_" + i);

            remoteBulkWriter.appendRow(rowObject);

            if ((i+1)%1000 == 0) {
                remoteBulkWriter.commit(false);
            }
        }

        List<List<String>> batchFiles = remoteBulkWriter.getBatchFiles();
        System.out.println(batchFiles);
        return batchFiles;
    } catch (Exception e) {
        throw e;
    }
}

public static void main(String[] args) throws Exception {
    List<List<String>> batchFiles = uploadData();
}
```

</TabItem>

</Tabs>

## 結果の確認\{#verify-the-result}

- **Python**: ライターの `batch_files` プロパティを出力して、実際の出力パスを取得します。
- **Java**: ライターの `getBatchFiles()` メソッドを呼び出して、実際の出力パスを取得します。

<Tabs groupId="code" defaultValue='python' values={[{"label":"Python","value":"python"},{"label":"Java","value":"java"}]}>
<TabItem value='python'>

```python
print(writer.batch_files)

# [['d4220a9e-45be-4ccb-8cb5-bf09304b9f23/1.parquet'],
#  ['d4220a9e-45be-4ccb-8cb5-bf09304b9f23/2.parquet']]
```

</TabItem>

<TabItem value='java'>

```java
// localBulkWriter.getBatchFiles();
remoteBulkWriter.getBatchFiles();

//

// Close the BulkWriter
try {
    localBulkWriter.close();
    remoteBulkWriter.close();
} catch (Exception e) {
    // TODO: handle exception
    e.printStackTrace();
}
```

</TabItem>

</Tabs>

**BulkWriter** は UUID を生成し、指定された出力ディレクトリ内にその UUID を使用してサブフォルダーを作成し、生成されたすべてのファイルをそのサブフォルダーに配置します。準備済みのサンプルデータをダウンロードするには、[ここをクリック](https://assets.zilliz.com/bulk_writer.zip) してください。

考えられるフォルダー構造は次のとおりです。

```
# JSON
├── folder
│   └── 45ae1139-1d87-4aff-85f5-0039111f9e6b
│       └── 1.json

# Parquet
├── folder
│   └── 45ae1139-1d87-4aff-85f5-0039111f9e6b
│       └── 1.parquet
```
