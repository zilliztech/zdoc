---
title: "データのインポート（コンソール） | Cloud"
slug: /import-data-on-web-ui
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このページでは、Zilliz Cloud コンソールで準備したデータをインポートする方法を紹介します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-import-data-on-web-ui
sidebar_label: "コンソール"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/import-data-on-web-ui/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# データのインポート（コンソール）

このページでは、Zilliz Cloud コンソールで準備したデータをインポートする方法を紹介します。

## Web UI でのデータのインポート\{#import-data-on-the-web-ui}


データファイルの準備ができたら、ローカルドライブから直接インポートするか、AWS S3、Google Cloud GCS、Azure Blob Storage などのオブジェクトストレージバケットにアップロードしてデータをインポートできます。



<Admonition type="info" title="Notes">

- コレクション内では、実行中または保留中のインポートジョブを最大 10,000 件まで保持できます。

- Web コンソールでは、最大 1 GB のローカル JSON または Parquet ファイルをアップロードできます。より大きなファイルの場合は、代わりに[オブジェクトストレージからアップロード](./import-data-on-web-ui#remote-files-from-an-object-storage-bucket)することをお勧めします。データのインポートで問題が発生した場合は、[サポートチケットを作成](https://support.zilliz.com/hc/en-us)してください。

</Admonition>


### ローカルファイル\{#local-file}

Zilliz Cloud では、ローカル JSON または Parquet ファイルからデータをインポートできます。データが NumPy 形式で準備されている場合は、[オブジェクトストレージバケット](./import-data-on-web-ui#remote-files-from-an-object-storage-bucket)からインポートしてください。

ローカルファイルからデータをインポートするには、以下のデモに従ってください。

<Supademo id="cme7x3fgv388ch3pyymi6ek0q" title=""  />

<Procedures>

1. データをインポートする対象のコレクションに移動します。

1. **Data** タブに切り替えます。

1. **Import Data** をクリックします。

1. データインポートの設定を行います。

    - パーティションを選択します。

    - **Data Location** として **Local File** を選択します。

    - データ形式を選択します。サポートされているデータ形式については、[データ形式のオプション](./data-import-format-options) を参照してください。

    - ローカルファイルを **Select File** 領域にドラッグまたはドロップします。

1. **Import** をクリックします。

</Procedures>


### オブジェクトストレージバケットからのリモートファイル\{#remote-files-from-an-object-storage-bucket}

リモートファイルをインポートするには、まずリモートバケットにアップロードする必要があります。生データをサポートされている形式に簡単に変換し、結果ファイルを [BulkWriter ツールを使用して](./use-bulkwriter) アップロードできます。

準備したファイルをリモートバケットにアップロードしたら、オブジェクトストレージサービスを選択し、Zilliz Cloud がバケットからデータを取得できるように、リモートバケット内のファイルのパスとバケットの認証情報を入力します。

データのセキュリティ要件に応じて、データのインポート時に長期的な認証情報または短期トークンのいずれかを使用できます。

認証情報の取得に関する詳細については、以下を参照してください。

- Amazon S3: [長期的な認証情報を使用した認証](https://docs.aws.amazon.com/sdkref/latest/guide/access-iam-users.html)

- Google Cloud Storage: [サービスアカウントの HMAC キーを管理する](https://cloud.google.com/storage/docs/authentication/managing-hmackeys)

- Azure Blob Storage: [アカウントアクセスキーを表示する](https://learn.microsoft.com/en-us/azure/storage/common/storage-account-keys-manage?tabs=azure-portal#view-account-access-keys)

短期トークンの使用に関する詳細については、[この FAQ](/docs/faq-data-import#can-i-use-short-term-credentials-when-importing-data-from-an-object-storage-service) を参照してください。

<Admonition type="info" title="Notes">

Zilliz Cloud では現在、クラスターをホストしているクラウドプロバイダーに関係なく、任意のオブジェクトストレージサービスから任意の Zilliz Cloud クラスターにデータをインポートできます。たとえば、AWS S3 バケットから GCP にデプロイされた Zilliz Cloud クラスターにデータをインポートできます。

低遅延で安定したエクスペリエンスを確保するには、ターゲットクラスターと同じプロバイダーおよび同じリージョンにあるバケットまたは BLOB コンテナを使用することをお勧めします。

</Admonition>

<Supademo id="cme7xfbw40096xf0irz21196r" title=""  />

<Procedures>

1. データをインポートする対象のコレクションに移動します。

1. **Data** タブに切り替えます。

1. **Import Data** をクリックします。

1. データインポートの設定を行います。

    - パーティションを選択します。

    - **Data Location** として **Object Storage Service** を選択します。

    - データ形式を選択します。サポートされているデータ形式については、[データ形式のオプション](./data-import-format-options) を参照してください。

    - オブジェクトストレージサービスの認証情報を入力します。

1. **Import** をクリックします。

</Procedures>


### ボリュームから\{#from-a-volume}

- **マネージドボリューム**: ローカルファイルが非常に大きい場合（1 GB 超）、先に[ファイルをマネージドボリュームにアップロード](./managed-volume)してから、そのボリュームからインポートできます。準備したファイルをボリュームにアップロードしたら、ファイルパスをコピーして、コレクションへのファイルのインポートを続行します。

- **外部ボリューム**: データファイルがクラウドオブジェクトストレージバケットにある場合は、そのバケットにマッピングする[外部ボリューム](./external-volume)を作成できます。その後、毎回認証情報を提供することなく、外部ボリュームから直接データをインポートできます。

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

    - データ形式を選択します。サポートされているデータ形式については、[データ形式のオプション](./data-import-format-options) を参照してください。

    - 手順 2 でコピーしたファイルまたはフォルダーのパスを貼り付けます。

1. **Import** をクリックします。

</Procedures>


## 結果の確認\{#verify-results}


[Jobs](/docs/job-center) ページで、インポートジョブの進行状況とステータスを確認できます。



## サポートされているオブジェクトパス\{#supported-object-paths}

該当するオブジェクトパスについては、[ストレージオプション](./data-import-storage-options) および [データ形式のオプション](./data-import-format-options) を参照してください。


## よくある質問\{#faq}

**外部ボリュームと外部ストレージから直接インポートする場合の違いは何ですか？**

どちらも、独自の S3 または GCS バケットからデータをインポートできます。主な違いは次のとおりです。

- 外部ボリュームでは、認証情報の管理のために、[AWS S3 バケット](./integrate-with-aws-s3)、[Google Cloud Storage バケット](./integrate-with-gcp)、または [Microsoft Azure Blob Storage コンテナ](./integrate-with-azure-blob-storage)を Zilliz Cloud と統合する必要があります。認証情報は一度設定すれば、複数のボリュームおよび操作で再利用されます。データエンジニアは、クラウドストレージのキーに直接アクセスする必要はありません。

- 外部ストレージから直接[インポート](./import-data-on-web-ui#remote-files-from-an-object-storage-bucket)する場合は、インポートリクエストごとに認証情報（アクセスキーとシークレットキー）を提供する必要があります。1 回限りのインポートにはより簡単ですが、認証情報の分離や再利用性は提供されません。


## 関連トピック\{#related-topics}

- [ストレージオプション](./data-import-storage-options)

- [データ形式のオプション](./data-import-format-options)

- [RESTful API を使用したデータのインポート](./import-data-via-restful-api)

- [SDK を使用したデータのインポート](./import-data-via-sdks)

- [データインポートのハンズオン](./data-import-zero-to-hero)
