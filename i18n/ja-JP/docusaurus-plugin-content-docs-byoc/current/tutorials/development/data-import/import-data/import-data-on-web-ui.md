---
title: "データのインポート（コンソール） | BYOC"
slug: /import-data-on-web-ui
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このページでは、Zilliz Cloud コンソールで準備済みのデータをインポートする方法を説明します。 | BYOC"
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

このページでは、Zilliz Cloud コンソールで準備済みのデータをインポートする方法を説明します。

## Web UI でのデータのインポート\{#import-data-on-the-web-ui}



データファイルの準備ができたら、データをインポートするために、それらをオブジェクトストレージバケットにアップロードできます。


<Admonition type="info" title="Notes">

- コレクションごとに、実行中または保留中のインポートジョブを最大 10,000 件保持できます。

- Web コンソールでは、最大 1 GB のローカル JSON または Parquet ファイルをアップロードできます。より大きなファイルの場合は、代わりに [オブジェクトストレージからアップロード](./import-data-on-web-ui#remote-files-from-an-object-storage-bucket) することをお勧めします。データのインポートで問題が発生した場合は、[サポートチケットを作成](https://support.zilliz.com/hc/en-us)してください。

</Admonition>


### オブジェクトストレージバケットからのリモートファイル\{#remote-files-from-an-object-storage-bucket}

リモートファイルをインポートするには、まずそれらをリモートバケットにアップロードする必要があります。生データをサポートされている形式に簡単に変換し、結果ファイルを [BulkWriter ツールを使用して](./use-bulkwriter) アップロードできます。

準備したファイルをリモートバケットにアップロードしたら、オブジェクトストレージサービスを選択し、リモートバケット内のファイルのパスと、Zilliz Cloud がバケットからデータを取得するためのバケット認証情報を入力します。

データのセキュリティ要件に応じて、データのインポート中に長期認証情報または短期トークンのいずれかを使用できます。

認証情報の取得方法の詳細については、以下を参照してください。

- Amazon S3: [長期認証情報を使用して認証する](https://docs.aws.amazon.com/sdkref/latest/guide/access-iam-users.html)

- Google Cloud Storage: [サービスアカウントの HMAC キーを管理する](https://cloud.google.com/storage/docs/authentication/managing-hmackeys)

- Azure Blob Storage: [アカウントアクセスキーを表示する](https://learn.microsoft.com/en-us/azure/storage/common/storage-account-keys-manage?tabs=azure-portal#view-account-access-keys)

短期トークンの使用方法の詳細については、[この FAQ](/docs/faq-data-import#can-i-use-short-term-credentials-when-importing-data-from-an-object-storage-service) を参照してください。

<Admonition type="info" title="Notes">

Zilliz Cloud では現在、クラスターをホストするクラウドプロバイダーに関係なく、任意のオブジェクトストレージサービスから任意の Zilliz Cloud クラスターにデータをインポートできます。たとえば、AWS S3 バケットから GCP にデプロイされた Zilliz Cloud クラスターにデータをインポートできます。

低レイテンシで安定したエクスペリエンスを確保するには、ターゲットクラスターと同じプロバイダーおよび同じリージョンにあるバケットまたは BLOB コンテナを使用することをお勧めします。

</Admonition>

<Supademo id="cme7xfbw40096xf0irz21196r" title=""  />

<Procedures>

1. データをインポートするターゲットコレクションに移動します。

1. **Data** タブに切り替えます。

1. **Import Data** をクリックします。

1. データインポートの設定を行います。

    - パーティションを選択します。

    - **Data Location** として **Object Storage Service** を選択します。

    - データ形式を選択します。サポートされているデータ形式については、[形式オプション](./data-import-format-options) を参照してください。

    - オブジェクトストレージサービスの認証情報を入力します。

1. **Import** をクリックします。

</Procedures>


## 結果の確認\{#verify-results}



インポートジョブの進捗とステータスは、[Jobs](/docs/byoc/job-center) ページで確認できます。


## サポートされているオブジェクトパス\{#supported-object-paths}

対象となるオブジェクトパスについては、[ストレージオプション](./data-import-storage-options) および [形式オプション](./data-import-format-options) を参照してください。


## 関連トピック\{#related-topics}

- [ストレージオプション](./data-import-storage-options)

- [形式オプション](./data-import-format-options)

- [RESTful API によるデータのインポート](./import-data-via-restful-api)

- [SDK によるデータのインポート](./import-data-via-sdks)

- [データインポートの実践](./data-import-zero-to-hero)
