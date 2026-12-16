---
title: "データのインポート（RESTful API） | Cloud"
slug: /import-data-via-restful-api
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このページでは、Zilliz Cloud RESTful API を使用して準備済みのデータをインポートする方法を紹介します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-import-data-via-restful-api
sidebar_label: "RESTful API"
sidebar_position: 65
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/import-data-via-restful-api/source.md"

---

import Admonition from '@theme/Admonition';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# データのインポート（RESTful API）

このページでは、Zilliz Cloud RESTful API を使用して準備済みのデータをインポートする方法を紹介します。

## 事前準備\{#before-you-start}

以下の条件を満たしていることを確認してください。

- クラスターの API キーを取得していること。詳細については、[API キー](./manage-api-keys) を参照してください。

- サポートされているいずれかの形式でデータを準備していること。

    データの準備方法の詳細については、[ストレージオプション](./data-import-storage-options) と [形式オプション](./data-import-format-options) を参照してください。さらに、エンドツーエンドのノートブック [データインポートの実践](./data-import-zero-to-hero) も参照できます。

- サンプルデータセットに一致するスキーマを持つコレクションを作成していること。

     コレクションの作成方法の詳細については、[コレクションの管理（コンソール）](./manage-collections-console) を参照してください。

- ターゲットコレクションに StructArray フィールドがある場合は、ソースファイルでサポートされている形式のデータとして保持されていることを確認してください。形式ごとの構造とインポートルールの詳細については、[ソースファイル内の StructArray フィールド](/docs/import-data-via-sdks#structarray-fields-in-source-files) を参照してください。バックアップの復元などの Binlog インポートとスナップショットソースからのインポートは、要素が null 許容のサブフィールドまたはスカラー配列のサブフィールドを持つコレクションでは拒否されます。スキーマ側の制限については、[StructArray の制限](/docs/struct-array-limits) を参照してください。

<Admonition type="info" title="Notes">

Zilliz Cloud では、クラスターをホストするクラウドプロバイダーに関係なく、任意のオブジェクトストレージサービスから任意の Zilliz Cloud クラスターにデータをインポートできるようになりました。たとえば、AWS S3 バケットから GCP にデプロイされた Zilliz Cloud クラスターにデータをインポートできます。

低レイテンシーで安定したエクスペリエンスを確保するには、ターゲットクラスターと同じプロバイダーおよび同じリージョンにあるバケットまたは BLOB コンテナーを使用することをお勧めします。

</Admonition>


## ボリュームからデータをインポートする\{#import-data-from-volumes}

ボリュームからクラスターにデータをインポートするには、まず[マネージドボリュームまたは外部ボリューム](./managed-volume)を作成します。マネージドボリュームの場合は、データファイルをボリュームにアップロードします。外部ボリュームの場合は、データファイルがマッピングされたクラウドストレージバケットにあることを確認します。その後、次のようにデータをインポートします。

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

外部ストレージ経由でファイルからデータをインポートするには、まずファイルを AWS S3 や Google Cloud Storage（GCS）などのオブジェクトストレージバケットにアップロードする必要があります。アップロードしたら、リモートバケット内のファイルパスと、Zilliz Cloud がバケットからデータを取得するためのバケット認証情報を取得します。サポートされているオブジェクトパスの詳細については、[ストレージオプション](./data-import-storage-options) を参照してください。



データセキュリティの要件に基づいて、データのインポート中に長期認証情報または短期認証情報のいずれかを使用できます。

認証情報の取得方法の詳細については、以下を参照してください。

- Amazon S3: [長期認証情報を使用した認証](https://docs.aws.amazon.com/sdkref/latest/guide/access-iam-users.html)

- Google Cloud Storage: [サービスアカウントの HMAC キーを管理する](https://cloud.google.com/storage/docs/authentication/managing-hmackeys)

- Azure Blob Storage: [アカウントのアクセスキーを表示する](https://learn.microsoft.com/en-us/azure/storage/common/storage-account-keys-manage?tabs=azure-portal#view-account-access-keys)

セッショントークンの使用の詳細については、[この FAQ](/docs/faq-data-import#can-i-use-short-term-credentials-when-importing-data-from-an-object-storage-service) を参照してください。

<Admonition type="info" title="Notes">

データのインポートを成功させるには、ターゲットコレクションで実行中または保留中のインポートジョブが 10,000 件未満であることを確認してください。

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



詳細については、[Import](/reference/restful/create-import-jobs-v2) および [Get Import Progress](/reference/restful/get-import-job-progress-v2) を参照してください。

## 結果を確認する\{#verify-the-result}

コマンドの出力が次の例と同様であれば、インポートジョブは正常に送信されています。

```json
{
    "code": 0,
    "data": {
        "jobId": "job-xxxxxxxxxxxxxxxxxxxxx"
    }
}
```


詳細を確認するには、RESTful API を呼び出して、[get the progress of the current import job](/reference/restful/get-import-job-progress-v2) や [list all import jobs](/reference/restful/list-import-jobs-v2) を実行することもできます。また、Zilliz Cloud コンソールの[ジョブセンター](/docs/job-center)に移動して、結果とジョブの詳細を表示することもできます。

## FAQ\{#faq}

**外部ボリュームと外部ストレージから直接インポートする方法の違いは何ですか？**

どちらも、独自の S3 バケットまたは GCS バケットからデータをインポートできます。主な違いは次のとおりです。

- 外部ボリュームでは、認証情報を管理するために、[AWS S3 バケット](./integrate-with-aws-s3)、[Google Cloud Storage バケット](./integrate-with-gcp)、または [Microsoft Azure BLOB ストレージコンテナー](./integrate-with-azure-blob-storage) を Zilliz Cloud と統合する必要があります。認証情報は一度設定すると、複数のボリュームと操作で再利用されます。データエンジニアはクラウドストレージのキーに直接アクセスする必要はありません。

- 直接の[外部ストレージインポート](./import-data-on-web-ui#remote-files-from-an-object-storage-bucket)では、インポートリクエストごとに認証情報（アクセスキーとシークレットキー）を指定する必要があります。これは 1 回限りのインポートには簡単ですが、認証情報の分離や再利用はできません。


