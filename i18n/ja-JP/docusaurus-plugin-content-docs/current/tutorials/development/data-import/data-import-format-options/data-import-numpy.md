---
title: "NumPy ファイルからインポート | Cloud"
slug: /data-import-numpy
beta: NEAR DEPRECATE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "`.npy` 形式は、単一の配列を保存するための NumPy の標準バイナリ形式](https//numpy.org/devdocs/reference/generated/numpy.lib.format.html) であり、形状と dtype 情報を含み、異なるマシンでも正しく再構築できることを保証します。[BulkWriter ツールを使用して生データを Parquet ファイルとして準備することをお勧めします。次の図は、生データを一連の `.npy` ファイルにマッピングできることを示しています。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-data-import-numpy
sidebar_label: "NumPy"
sidebar_position: 85
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/data-import-numpy/source.md"

---

import Admonition from '@theme/Admonition';

# NumPy ファイルからインポート

`.npy` 形式は、単一の配列を保存するための [NumPy の標準バイナリ形式](https://numpy.org/devdocs/reference/generated/numpy.lib.format.html) であり、形状と dtype 情報を含み、異なるマシンでも正しく再構築できることを保証します。生データを Parquet ファイルとして準備するには、[BulkWriter ツール](./use-bulkwriter) を使用することをお勧めします。次の図は、生データを一連の `.npy` ファイルにマッピングできることを示しています。

<Admonition type="warning" title="Caution">

この機能は非推奨です。本番環境での使用は推奨されません。

</Admonition>

![NumPy ファイルの構造](https://zdoc-images.s3.us-west-2.amazonaws.com/numpyfilestructure.png "numpy_file_structure")

<Admonition type="info" title="Notes">

- **AutoID を有効にするかどうか**

    **id** フィールドは、コレクションのプライマリフィールドとして機能します。プライマリフィールドを自動インクリメントするには、スキーマで **AutoID** を有効にします。この場合、ソースデータの各行から **id** フィールドを除外してください。

- **動的フィールドを有効にするかどうか**

    対象のコレクションで動的フィールドが有効になっている場合、事前定義されたスキーマに含まれていないフィールドを保存する必要があるときは、書き込み操作中に **&#36;meta** 列を指定し、対応するキーと値のデータを指定します。

- **大文字と小文字の区別**

    ディクショナリのキーとコレクションのフィールド名は、大文字と小文字を区別します。データ内のディクショナリキーが、対象コレクションのフィールド名と完全に一致することを確認してください。対象コレクションに **id** というフィールドがある場合、各エンティティのディクショナリには **id** というキーが必要です。**ID** または **Id** を使用するとエラーが発生します。

</Admonition>

## ディレクトリ構造\{#directory-structure}

NumPy ファイルとしてデータを準備するには、同じサブセットのすべてのファイルをフォルダーに配置し、次のツリー図に示すように、これらのフォルダーをソースフォルダー内にグループ化します。

```bash
├── numpy-folders
│       ├── 1
│       │   ├── id.npy
│       │   ├── vector.npy
│       │   ├── scalar_1.npy
│       │   ├── scalar_2.npy
│       │   └── $meta.npy
│       └── 2
│           ├── id.npy
│           ├── vector.npy
│           ├── scalar_1.npy
│           ├── scalar_2.npy
│           └── $meta.npy
```

## データをインポートする\{#import-data}

データの準備ができたら、次のいずれかの方法を使用して、Zilliz Cloud コレクションにインポートできます。

- [NumPy ファイルフォルダーのリストからファイルをインポートする（推奨）](./data-import-numpy#import-files-from-a-list-of-numpy-file-folders-recommended)

- [NumPy ファイルフォルダーからファイルをインポートする](./data-import-numpy#import-files-from-a-numpy-file-folder)

<Admonition type="info" title="Notes">

ファイルのサイズが比較的小さい場合は、フォルダーまたは複数パス方式を使用して一度にすべてインポートすることをお勧めします。この方法では、インポートプロセス中に内部最適化が行われるため、後でリソース消費を抑えるのに役立ちます。

</Admonition>

Zilliz Cloud コンソールで Milvus SDK を使用してデータをインポートすることもできます。詳細については、[データのインポート（コンソール）](./import-data-on-web-ui) および [データのインポート（SDK）](./import-data-via-sdks) を参照してください。

### NumPy ファイルフォルダーのリストからファイルをインポートする（推奨）\{#import-files-from-a-list-of-numpy-file-folders-recommended}

複数のパスからファイルをインポートする場合は、各 NumPy ファイルフォルダーのパスを個別のリストに含め、次のコード例のように、すべてのリストを上位レベルのリストにグループ化します。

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
            ["s3://bucket-name/numpy-folder-1/1/"],
            ["s3://bucket-name/numpy-folder-2/1/"],
            ["s3://bucket-name/numpy-folder-3/1/"]
         ],
        "accessKey": "YOUR_ACCESS_KEY",
        "secretKey": "YOUR_SECRET_KEY"
    }'
```

### NumPy ファイルフォルダーからファイルをインポートする\{#import-files-from-a-numpy-file-folder}

ソースフォルダーにインポートする NumPy ファイルフォルダーのみが含まれている場合は、次のようにソースフォルダーをリクエストに含めるだけで済みます。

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
            ["s3://bucket-name/numpy-folder/1/"]
         ],
        "accessKey": "YOUR_ACCESS_KEY",
        "secretKey": "YOUR_SECRET_KEY"
    }'
```

<Admonition type="info" title="Notes">

フォルダーに複数の形式のファイルが含まれている場合、リクエストは失敗します。

</Admonition>

## ストレージパス\{#storage-paths}

Zilliz Cloud は、クラウドストレージからのデータインポートをサポートしています。次の表に、データファイルに使用できるストレージパスを示します。

| **クラウド** | **クイック例** |
| --- | --- |
| **AWS S3** | s3://*bucket-name*/*numpy-folder*/ |
| **Google Cloud Storage** | gs://*bucket-name*/*numpy-folder*/ |
| **Azure Bolb** | *https:*//*myaccount*.blob.core.windows.net/*bucket-name*/*numpy-folder*/ |

## 制限\{#limits}

クラウドストレージから NumPy ファイルでデータをインポートする際には、次のようないくつかの制限に従う必要があります。

<Admonition type="info" title="Notes">

有効な NumPy ファイル群は、対象コレクションのスキーマ内のフィールド名で命名し、含まれるデータが対応するフィールド定義と一致している必要があります。

</Admonition>


<table>
   <tr>
     <th><p><strong>インポート方法</strong></p></th>
     <th><p><strong>クラスタータイプ</strong></p></th>
     <th><p><strong>インポートあたりの最大サブディレクトリ数</strong></p></th>
     <th><p><strong>サブディレクトリあたりの最大サイズ</strong></p></th>
     <th><p><strong>最大合計インポートサイズ</strong></p></th>
   </tr>
   <tr>
     <td><p>ローカルファイルから</p></td>
     <td colspan="4"><p>サポートされていません</p></td>
   </tr>
   <tr>
     <td rowspan="2"><p>オブジェクトストレージから</p></td>
     <td><p>Free</p></td>
     <td><p>1,000 サブディレクトリ</p></td>
     <td><p>1 GB</p></td>
     <td><p>1 GB</p></td>
   </tr>
   <tr>
     <td><p>Serverless & Dedicated</p></td>
     <td><p>1,000 サブディレクトリ</p></td>
     <td><p>10 GB</p></td>
     <td><p>1 TB</p></td>
   </tr>
</table>



データを独自に再構築するには、[データファイルの準備](https://milvus.io/docs/bulk_insert.md#Prepare-the-data-file) を参照するか、[BulkWriter ツール](./use-bulkwriter) を使用してソースデータファイルを生成できます。[上の図のスキーマに基づいて準備されたサンプルデータをダウンロードするには、ここをクリックしてください](https://assets.zilliz.com/prepared_numpy_data.zip)。
