---
title: "データのインポート（コンソール） | Cloud"
slug: /import-data-on-web-ui
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このページでは、Zilliz Cloud コンソールで準備済みのデータをインポートする方法を紹介します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-import-data-on-web-ui
sidebar_label: "コンソール"
sidebar_position: 23
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/import-data-on-web-ui/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# データのインポート（コンソール）

このページでは、Zilliz Cloud コンソールで準備済みのデータをインポートする方法を紹介します。

## Web UI でデータをインポートする\{#import-data-on-the-web-ui}


データファイルの準備ができたら、ローカルドライブから直接インポートするか、AWS S3、Google Cloud GCS、Azure Blob Storage などのオブジェクトストレージバケットにアップロードしてデータをインポートできます。



<Admonition type="info" title="Notes">

- 1 つのコレクションで、実行中または保留中のインポートジョブを最大 10,000 個作成できます。

- Web コンソールでは、最大 1 GB のローカル JSON ファイルまたは Parquet ファイルをアップロードできます。より大きなファイルの場合は、代わりに [オブジェクトストレージからアップロード](./import-data-on-web-ui#remote-files-from-an-object-storage-bucket) することをお勧めします。データのインポートで問題が発生した場合は、[サポートチケットを作成](https://support.zilliz.com/hc/en-us) してください。

</Admonition>


### ローカルファイル\{#local-file}

Zilliz Cloud は、ローカル JSON ファイルまたは Parquet ファイルからのデータインポートをサポートしています。データが NumPy 形式で準備されている場合は、[オブジェクトストレージバケット](./import-data-on-web-ui#remote-files-from-an-object-storage-bucket) からインポートしてください。

ローカルファイルからデータをインポートするには、以下のデモに従ってください。

<Supademo id="cme7x3fgv388ch3pyymi6ek0q" title=""  />

<Procedures>

1. データをインポートする対象のコレクションに移動します。

1. **Data** タブに切り替えます。

1. **Import Data** をクリックします。

1. データインポートの設定を行います。

    - パーティションを選択します。

    - **Data Location** として **Local File** を選択します。

    - データ形式を選択します。サポートされているデータ形式については、[フォーマットオプション](./data-import-format-options) を参照してください。

    - ローカルファイルを **Select File** エリアにドラッグまたはドロップします。

1. **Import** をクリックします。

</Procedures>


### オブジェクトストレージバケットからのリモートファイル\{#remote-files-from-an-object-storage-bucket}

リモートファイルをインポートするには、まずそれらをリモートバケットにアップロードする必要があります。生データをサポートされている形式に簡単に変換し、[BulkWriter ツールを使用して](./use-bulkwriter) 結果ファイルをアップロードできます。

準備したファイルをリモートバケットにアップロードしたら、オブジェクトストレージサービスを選択し、Zilliz Cloud がバケットからデータを取得できるように、リモートバケット内のファイルのパスとバケットの認証情報を入力します。

データのセキュリティ要件に応じて、データのインポート中に長期的な認証情報または短期トークンのいずれかを使用できます。

認証情報の取得について詳しくは、以下を参照してください。

- Amazon S3: [長期的な認証情報を使用した認証](https://docs.aws.amazon.com/sdkref/latest/guide/access-iam-users.html)

- Google Cloud Storage: [サービスアカウントの HMAC キーを管理する](https://cloud.google.com/storage/docs/authentication/managing-hmackeys)

- Azure Blob Storage: [アカウントアクセスキーを表示する](https://learn.microsoft.com/en-us/azure/storage/common/storage-account-keys-manage?tabs=azure-portal#view-account-access-keys)

短期トークンの使用について詳しくは、[こちらの FAQ](/docs/faq-data-import#can-i-use-short-term-credentials-when-importing-data-from-an-object-storage-service) を参照してください。

<Admonition type="info" title="Notes">

Zilliz Cloud では、クラスターをホストしているクラウドプロバイダーに関係なく、任意のオブジェクトストレージサービスから任意の Zilliz Cloud クラスターにデータをインポートできるようになりました。たとえば、AWS S3 バケットから GCP にデプロイされた Zilliz Cloud クラスターにデータをインポートできます。

低レイテンシで安定したエクスペリエンスを確保するには、ターゲットクラスターと同じプロバイダーかつ同じリージョンにあるバケットまたは BLOB コンテナを使用することをお勧めします。

</Admonition>

<Supademo id="cme7xfbw40096xf0irz21196r" title=""  />

<Procedures>

1. データをインポートする対象のコレクションに移動します。

1. **Data** タブに切り替えます。

1. **Import Data** をクリックします。

1. データインポートの設定を行います。

    - パーティションを選択します。

    - **Data Location** として **Object Storage Service** を選択します。

    - データ形式を選択します。サポートされているデータ形式については、[フォーマットオプション](./data-import-format-options) を参照してください。

    - オブジェクトストレージサービスの認証情報を入力します。

1. **Import** をクリックします。

</Procedures>


### ボリュームから\{#from-a-volume}

- **マネージドボリューム**: ローカルファイルが非常に大きい場合（1 GB を超える場合）は、まず[ファイルをマネージドボリュームにアップロード](./managed-volume)してから、そのボリュームからインポートできます。準備したファイルをボリュームにアップロードしたら、ファイルパスをコピーし、続けてそのファイルをコレクションにインポートします。

- **外部ボリューム**: データファイルがクラウドオブジェクトストレージバケットにある場合は、そのバケットにマッピングする[外部ボリューム](./external-volume)を作成できます。その後、毎回認証情報を提供することなく、外部ボリュームからデータを直接インポートできます。

以下のデモでは、マネージドボリュームからデータをインポートする方法を示します。

<Supademo id="cmidzr662adilb7b4d7l45rnf" title=""  />

<Procedures>

1. 対象のボリュームに移動し、**Files** タブに切り替えます。

1. **Actions** 列で **...** をクリックし、**Copy Path** を選択します。

1. データをインポートする対象のコレクションに移動します。

1. **Data** タブに切り替えます。

1. **Import Data** をクリックします。

1. データインポートの設定を行います。

    - パーティションを選択します。

    - **Data Location** として **Volume** を選択します。

    - データ形式を選択します。サポートされているデータ形式については、[フォーマットオプション](./data-import-format-options) を参照してください。

    - 手順 2 でコピーしたファイルまたはフォルダーのパスを貼り付けます。

1. **Import** をクリックします。

</Procedures>


## 結果を確認する\{#verify-results}


インポートジョブの進行状況とステータスは、[Jobs](/docs/job-center) ページで確認できます。



## サポートされるオブジェクトパス\{#supported-object-paths}

該当するオブジェクトパスについては、[ストレージオプション](./data-import-storage-options) および [フォーマットオプション](./data-import-format-options) を参照してください。


## FAQ\{#faq}

**外部ボリュームと外部ストレージから直接インポートする方法の違いは何ですか？**

どちらも、独自の S3 バケットまたは GCS バケットからデータをインポートできます。主な違いは次のとおりです。

- 外部ボリュームでは、認証情報管理のために [AWS S3 バケット](./integrate-with-aws-s3)、[Google Cloud Storage バケット](./integrate-with-gcp)、または [Microsoft Azure BLOB ストレージコンテナ](./integrate-with-azure-blob-storage) を Zilliz Cloud と統合する必要があります。認証情報は一度設定すると、複数のボリュームおよび操作で再利用されます。データエンジニアはクラウドストレージキーに直接アクセスする必要はありません。

- 直接 [外部ストレージからインポート](./import-data-on-web-ui#remote-files-from-an-object-storage-bucket) する場合は、インポートリクエストごとに認証情報（アクセスキーとシークレットキー）を提供する必要があります。これは 1 回限りのインポートには簡単ですが、認証情報の分離や再利用はできません。


## 関連トピック\{#related-topics}

- [ストレージオプション](./data-import-storage-options)

- [フォーマットオプション](./data-import-format-options)

- [RESTful API によるデータのインポート](./import-data-via-restful-api)

- [SDK によるデータのインポート](./import-data-via-sdks)

- [データインポートのハンズオン](./data-import-zero-to-hero)
