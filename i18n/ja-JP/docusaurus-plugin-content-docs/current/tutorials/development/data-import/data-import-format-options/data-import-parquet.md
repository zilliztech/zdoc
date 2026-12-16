---
title: "Parquet ファイルからインポート | Cloud"
slug: /data-import-parquet
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Apache Parquet は、効率的なデータの保存と取得を目的として設計されたオープンソースの列指向データファイル形式です。高性能な圧縮方式とエンコーディング方式を備え、大量の複雑なデータを管理できます。また、さまざまなプログラミング言語と分析ツールでサポートされています。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-data-import-parquet
sidebar_label: "Parquet（推奨）"
sidebar_position: 24
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/data-import-parquet/source.md"

---

import Admonition from '@theme/Admonition';

# Parquet ファイルからインポート

[Apache Parquet](https://parquet.apache.org/docs/overview/) は、効率的なデータの保存と取得を目的として設計されたオープンソースの列指向データファイル形式です。高性能な圧縮方式とエンコーディング方式を備え、大量の複雑なデータを管理できます。また、さまざまなプログラミング言語と分析ツールでサポートされています。

生データを Parquet ファイルとして準備するには、[BulkWriter ツール](./use-bulkwriter) の使用をおすすめします。以下の図は、生データを Parquet ファイルにマッピングする方法を示しています。

![parquet_file_structure_en](https://zdoc-images.s3.us-west-2.amazonaws.com/parquetfilestructureen.png "parquet_file_structure_en")

<Admonition type="info" title="Notes">

- **AutoID を有効にするか**

    **id** フィールドはコレクションのプライマリフィールドとして機能します。プライマリフィールドを自動的にインクリメントするには、スキーマで **AutoID** を有効にします。この場合、ソースデータの各行から **id** フィールドを除外してください。

- **動的フィールドを有効にするか**

    ターゲットコレクションで動的フィールドを有効にしている場合、事前定義されたスキーマに含まれないフィールドを保存する必要があるときは、書き込み操作時に **&#36;meta** 列を指定して、対応するキーと値のデータを渡します。

- **大文字と小文字の区別**

    辞書のキーとコレクションのフィールド名では、大文字と小文字が区別されます。データ内の辞書のキーがターゲットコレクションのフィールド名と完全に一致することを確認してください。ターゲットコレクションに **id** という名前のフィールドがある場合、各エンティティの辞書には **id.** という名前のキーが必要です。**ID** または **Id** を使用するとエラーになります。

</Admonition>

## ディレクトリ構造\{#directory-structure}

データを Parquet ファイルとして準備する場合は、以下のツリーダイアグラムに示すように、すべての Parquet ファイルをソースデータフォルダーに直接配置してください。

```plaintext
├── parquet-folder
│       ├── 1.parquet
│       └── 2.parquet
```

## データのインポート\{#import-data}

データの準備ができたら、次のいずれかの方法で Zilliz Cloud コレクションにインポートできます。

- [複数のパスからファイルをインポートする（推奨）](./data-import-parquet#import-files-from-multiple-paths-recommended)

- [ソースフォルダーからファイルをインポートする](./data-import-parquet#import-files-from-a-folder)

- [単一ファイルをインポートする](./data-import-parquet#import-a-single-file)

<Admonition type="info" title="Notes">

ファイルのサイズが比較的小さい場合は、フォルダー方式または複数パス方式を使用して、すべてを一度にインポートすることをおすすめします。この方法では、インポート処理中に内部最適化が行われるため、後で消費するリソースを削減できます。

</Admonition>

Zilliz Cloud コンソールでは、Milvus SDK を使用してデータをインポートすることもできます。詳細は、[Import Data (Console)](./import-data-on-web-ui) および [Import Data (SDK)](./import-data-via-sdks) を参照してください。

### 複数のパスからファイルをインポートする（推奨）\{#import-files-from-multiple-paths-recommended}

複数のパスからファイルをインポートする場合は、各 Parquet ファイルのパスを個別のリストに含め、次のコード例のように、すべてのリストを上位レベルのリストにまとめます。

```bash
export TOKEN="YOUR_API_KEY"

curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/create" \
     --header "Authorization: Bearer ${TOKEN}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     -d '{
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "collectionName": "medium_articles",
        "partitionName": "",
        "objectUrls": [
            ["s3://bucket-name/parquet-folder-1/1.parquet"],
            ["s3://bucket-name/parquet-folder-2/1.parquet"],
            ["s3://bucket-name/parquet-folder-3/"]
         ],
        "accessKey": "",
        "secretKey": ""
    }'
```

### フォルダーからファイルをインポートする\{#import-files-from-a-folder}

ソースフォルダーにインポート対象の Parquet ファイルのみが含まれている場合は、次のようにリクエストにソースフォルダーを含めるだけで済みます。

```bash
export TOKEN="YOUR_API_KEY"

curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/create" \
     --header "Authorization: Bearer ${TOKEN}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     -d '{
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "collectionName": "medium_articles",
        "partitionName": "",
        "objectUrls": [
            ["s3://bucket-name/parquet-folder/"]
         ],
        "accessKey": "",
        "secretKey": ""
    }'
```

<Admonition type="info" title="Notes">

フォルダーに複数の形式のファイルが含まれている場合、リクエストは失敗します。

</Admonition>

### 単一ファイルをインポートする\{#import-a-single-file}

準備したデータファイルが単一の Parquet ファイルである場合は、次のコード例のようにインポートします。

```bash
export TOKEN="YOUR_API_KEY"

curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/create" \
     --header "Authorization: Bearer ${TOKEN}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     -d '{
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "collectionName": "medium_articles",
        "partitionName": "",
        "objectUrls": [
            ["s3://bucket-name/parquet-folder/1.parquet"]
         ],
        "accessKey": "",
        "secretKey": ""
    }'
```

## ストレージパス\{#storage-paths}

Zilliz Cloud は、クラウドストレージからのデータインポートをサポートしています。以下の表に、データファイルに使用できるストレージパスを示します。

| **クラウド** | **クイック例** |
| --- | --- |
| **AWS S3** | s3://*bucket-name*/*parquet-folder*/<br/>s3://*bucket-name*/*parquet-folder*/*data.parquet* |
| **Google Cloud Storage** | gs://*bucket-name*/*parquet-folder*/<br/>gs://*bucket-name*/*parquet-folder*/*data.parquet* |
| **Azure Bolb** | *https:*//*myaccount*.blob.core.windows.net/*bucket-name*/*parquet-folder*/<br/>*https:*//myaccount.blob.core.windows.net/*bucket-name*/*parquet-folder*/*data.parquet* |

## 制限\{#limits}

ローカルの Parquet ファイルまたはクラウドストレージから Parquet ファイルをインポートする際には、守る必要があるいくつかの制限があります。


<table>
   <tr>
     <th><p><strong>インポート方法</strong></p></th>
     <th><p><strong>クラスタープラン</strong></p></th>
     <th><p><strong>インポートあたりの最大ファイル数</strong></p></th>
     <th><p><strong>最大ファイルサイズ</strong></p></th>
     <th><p><strong>最大合計インポートサイズ</strong></p></th>
   </tr>
   <tr>
     <td><p>ローカルファイルから</p></td>
     <td><p>すべてのプラン</p></td>
     <td><p>1 ファイル</p></td>
     <td><p>1 GB</p></td>
     <td><p>1 GB</p></td>
   </tr>
   <tr>
     <td rowspan="2"><p>オブジェクトストレージから</p></td>
     <td><p>Free</p></td>
     <td><p>1,000 ファイル</p></td>
     <td><p>1 GB</p></td>
     <td><p>1 GB</p></td>
   </tr>
   <tr>
     <td><p>Serverless & Dedicated</p></td>
     <td><p>1,000 ファイル</p></td>
     <td><p>10 GB</p></td>
     <td><p>1 TB</p></td>
   </tr>
</table>



生データを parquet ファイルとして準備するには、[BulkWriter ツール](./use-bulkwriter) の使用をおすすめします。[上の図のスキーマに基づいて準備されたサンプルデータはこちらからダウンロードできます](https://assets.zilliz.com/prepared_parquet_data.parquet)。
