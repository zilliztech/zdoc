---
title: "データのインポート（RESTful API） | Cloud"
slug: /import-data-via-restful-api
sidebar_label: "RESTful API"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このページでは、準備済みのデータを Zilliz Cloud RESTful API を使用してインポートする方法について説明します。 | Cloud"
type: origin
token: ZOikw2pIUiAZj9kuLYRcdhLnnoc
sidebar_position: 2
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# データのインポート（RESTful API）

このページでは、準備済みのデータを Zilliz Cloud RESTful API を使用してインポートする方法について説明します。

## 事前準備\{#before-you-start}

以下の条件を満たしていることを確認してください。

- クラスターの API キーを取得していること。詳細は、[API キー](./manage-api-keys) を参照してください。

- サポートされているいずれかの形式でデータを準備していること。

    データの準備方法の詳細は、[ストレージオプション](./data-import-storage-options) および [形式オプション](./data-import-format-options) を参照してください。さらに詳細については、エンドツーエンドのノートブック [データインポートの実践](./data-import-zero-to-hero) も参照してください。

- 例のデータセットと一致するスキーマを持つコレクションを作成していること。

     コレクションの作成方法の詳細は、[コレクションの管理（コンソール）](./manage-collections-console) を参照してください。

- 対象のコレクションに StructArray フィールドがある場合は、ソースファイルにサポートされている形式でそれらのフィールドが含まれていることを確認してください。形式ごとの形状とインポートルールの詳細は、[ソースファイル内の StructArray フィールド](/docs/import-data-via-sdks#structarray-fields-in-source-files) を参照してください。バックアップの復元などの Binlog インポートとスナップショットソースのインポートは、要素が null になり得るサブフィールドまたはスカラー配列のサブフィールドを持つコレクションでは拒否されます。スキーマ側の制限については、[StructArray の制限](/docs/struct-array-limits) を参照してください。

<Admonition type="info" title="Notes">

Zilliz Cloud では現在、クラスターをホストするクラウドプロバイダーに関係なく、任意のオブジェクトストレージサービスから任意の Zilliz Cloud クラスターにデータをインポートできます。たとえば、AWS S3 バケットから GCP にデプロイされた Zilliz Cloud クラスターにデータをインポートできます。

低レイテンシーで安定したエクスペリエンスを確保するには、対象クラスターと同じプロバイダーかつ同じリージョンのバケットまたは BLOB コンテナーを使用することをお勧めします。

</Admonition>

## ボリュームからデータをインポートする\{#import-data-from-volumes}

ボリュームからクラスターにデータをインポートするには、まず [マネージドボリュームまたは外部ボリューム](./managed-volume) を作成します。マネージドボリュームの場合は、データファイルをボリュームにアップロードします。外部ボリュームの場合は、データファイルがマッピングされたクラウドストレージバケットにあることを確認します。その後、次のようにデータをインポートします。

<Tabs groupId="create-import">

<TabItem value="serving" label="Serving Cluster">

```bash
export API_KEY="YOUR_API_KEY"

curl --request POST \
--url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/create" \
--header "Authorization: Bearer ${API_KEY}" \
--header "Content-Type: application/json" \
-d '{
    "clusterId": "inxx-xxxxxxxxxxxxxxx",
    "dbName": "default",
    "collectionName": "medium_articles",
    "partitionName": "",
    "volumeName": "my_volume",
    "dataPaths": [
        [
            "json-folder/1.json"
        ]
    ]
}'
```

</TabItem>

<TabItem value="on-demand" label="Lake-Search">

```bash
export API_KEY="YOUR_API_KEY"

curl --request POST \
--url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/create" \
--header "Authorization: Bearer ${API_KEY}" \
--header "Content-Type: application/json" \
-d '{
    "projectId": "proj-xxxxxxxxxxxxxxx",
    "regionId": "aws-us-west-2",
    "dbName": "default",
    "collectionName": "medium_articles",
    "partitionName": "",
    "volumeName": "my_volume",
    "dataPaths": [
        [
            "json-folder/1.json"
        ]
    ]
}'
```

</TabItem>

</Tabs>

特定のパーティションにデータをインポートするには、リクエストに `partitionName` を含めます。

Zilliz Cloud が上記のリクエストを処理すると、ジョブ ID が返されます。このジョブ ID を使用して、次のコマンドでインポートの進行状況を監視します。

```bash
export API_KEY="YOUR_API_KEY"

curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/get_progress" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     -d '{
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "jobId": "job-xxxxxxxxxxxxxxxxxxxxx"
    }'
```

## 外部ストレージからデータをインポートする\{#import-data-from-external-storage}

外部ストレージを介してファイルからデータをインポートするには、まず AWS S3 や Google Cloud Storage（GCS）などのオブジェクトストレージバケットにファイルをアップロードする必要があります。アップロードしたら、リモートバケット内のファイルへのパスと、Zilliz Cloud がバケットからデータを取得するためのバケット認証情報を取得します。サポートされているオブジェクトパスの詳細は、[ストレージオプション](./data-import-storage-options) を参照してください。

データのセキュリティ要件に応じて、データのインポート時には長期認証情報または短期認証情報のいずれかを使用できます。

認証情報の取得方法の詳細は、以下を参照してください。

- Amazon S3: [長期的な認証情報を使用した認証](https://docs.aws.amazon.com/sdkref/latest/guide/access-iam-users.html)

- Google Cloud Storage: [サービスアカウントの HMAC キーを管理する](https://cloud.google.com/storage/docs/authentication/managing-hmackeys)

- Azure Blob Storage: [アカウントのアクセスキーを表示する](https://learn.microsoft.com/en-us/azure/storage/common/storage-account-keys-manage?tabs=azure-portal#view-account-access-keys)

セッショントークンの使用の詳細は、[この FAQ](/docs/faq-data-import#can-i-use-short-term-credentials-when-importing-data-from-an-object-storage-service) を参照してください。

<Admonition type="info" title="Notes">

データのインポートを成功させるには、対象のコレクションで実行中または保留中のインポートジョブが 10,000 件未満であることを確認してください。

</Admonition>

オブジェクトパスとバケット認証情報を取得したら、次のように API を呼び出します。

<Tabs groupId="create-import">

<TabItem value="serving" label="Serving Cluster">

```bash
# replace url and token with your own
export API_KEY="YOUR_API_KEY"

curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/create" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     -d '{
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "collectionName": "medium_articles",
        "partitionName": "",
        "objectUrl": "https://assets.zilliz.com/docs/example-data-import.json",
        "accessKey": "",
        "secretKey": ""
    }'
```

</TabItem>

<TabItem value="on-demand" label="Lake-Search">

```bash
# replace url and token with your own
export API_KEY="YOUR_API_KEY"

curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/create" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     -d '{
        "projectId": "proj-xxxxxxxxxxxxxxx",
        "regionId": "aws-us-west-2",
        "collectionName": "medium_articles",
        "partitionName": "",
        "objectUrl": "https://assets.zilliz.com/docs/example-data-import.json",
        "accessKey": "",
        "secretKey": ""
    }'
```

</TabItem>

</Tabs>

特定のパーティションにデータをインポートするには、リクエストに `partitionName` を含める必要があります。

Zilliz Cloud が上記のリクエストを処理すると、ジョブ ID が返されます。このジョブ ID を使用して、次のコマンドでインポートの進行状況を監視します。

<Tabs groupId="create-import">

<TabItem value="serving" label="Serving Cluster">

```bash
export API_KEY="YOUR_API_KEY"

curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/get_progress" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     -d '{
        "clusterId": "inxx-xxxxxxxxxxxxxxx",
        "jobId": "job-xxxxxxxxxxxxxxxxxxxxx"
    }'
```

</TabItem>

<TabItem value="on-demand" label="Lake-Search">

```bash
export API_KEY="YOUR_API_KEY"

curl --request POST \
     --url "https://api.cloud.zilliz.com/v2/vectordb/jobs/import/get_progress" \
     --header "Authorization: Bearer ${API_KEY}" \
     --header "Accept: application/json" \
     --header "Content-Type: application/json" \
     -d '{
        "jobId": "job-xxxxxxxxxxxxxxxxxxxxx",
        "projectId": "proj-xxxxxxxxxxxxxxxxxxxxx",
        "regionId": "aws-us-west-2"
    }'
```

</TabItem>

</Tabs>

詳細は、[Import](/reference/restful/create-import-jobs-v2) および [Get Import Progress](/reference/restful/get-import-job-progress-v2) を参照してください。

## 結果を確認する\{#verify-the-result}

コマンドの出力が以下の通りである場合、インポートジョブは正常に送信されています。

```json
{
    "code": 0,
    "data": {
        "jobId": "job-xxxxxxxxxxxxxxxxxxxxx"
    }
}
```

また、RESTful API を呼び出して [get the progress of the current import job](/reference/restful/get-import-job-progress-v2) および [list all import jobs](/reference/restful/list-import-jobs-v2) を実行し、詳細を確認することもできます。または、Zilliz Cloud コンソールの [ジョブセンター](./job-center) に移動して、結果とジョブの詳細を表示することもできます。

## FAQ\{#faq}

**外部ボリュームと外部ストレージから直接インポートする場合の違いは何ですか？**

どちらも、独自の S3 または GCS バケットからデータをインポートできます。主な違いは次のとおりです。

- 外部ボリュームでは、認証情報管理のために [AWS S3 バケット](./integrate-with-aws-s3)、[Google Cloud Storage バケット](./integrate-with-gcp)、または [Microsoft Azure BLOB ストレージコンテナー](./integrate-with-azure-blob-storage) を Zilliz Cloud と統合する必要があります。認証情報は 1 回設定すると、複数のボリュームと操作で再利用されます。データエンジニアはクラウドストレージのキーに直接アクセスする必要はありません。


- 直接の [外部ストレージインポート](./import-data-on-web-ui#remote-files-from-an-object-storage-bucket) では、インポートリクエストごとに認証情報（アクセスキーとシークレットキー）を提供する必要があります。これは 1 回限りのインポートには簡単ですが、認証情報の分離や再利用はできません。
