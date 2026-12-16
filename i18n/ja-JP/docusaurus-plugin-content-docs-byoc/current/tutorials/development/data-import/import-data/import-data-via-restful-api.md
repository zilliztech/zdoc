---
title: "データのインポート（RESTful API） | BYOC"
slug: /import-data-via-restful-api
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このページでは、準備したデータを Zilliz Cloud RESTful API を使用してインポートする方法について説明します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-import-data-via-restful-api
sidebar_label: "RESTful API"
sidebar_position: 65
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/import-data-via-restful-api/source.md"

---

import Admonition from '@theme/Admonition';

# データのインポート（RESTful API）

このページでは、準備したデータを Zilliz Cloud RESTful API を使用してインポートする方法について説明します。

## 事前準備\{#before-you-start}

以下の条件を満たしていることを確認してください。

- クラスターの API キーを取得していること。詳細については、[API キー](./manage-api-keys) を参照してください。

- サポートされているいずれかの形式でデータを準備していること。

    データの準備方法の詳細については、[Storage Options](./data-import-storage-options) と [Format Options](./data-import-format-options) を参照してください。エンドツーエンドのノートブック [Data Import Hands-On](./data-import-zero-to-hero) を参照して詳細を確認することもできます。

- 例のデータセットに一致するスキーマを持つコレクションを作成していること。

     コレクションの作成方法の詳細については、[Manage コレクション (Console)](./manage-collections-console) を参照してください。

- 対象のコレクションに StructArray フィールドがある場合は、ソースファイルにサポートされている形式でそれらのフィールドが含まれていることを確認してください。形式ごとの構造とインポートルールについては、[StructArray fields in source files](/docs/import-data-via-sdks#structarray-fields-in-source-files) を参照してください。バックアップの復元などの Binlog インポート、およびスナップショットソースのインポートは、要素が null 許容のサブフィールドまたはスカラー配列のサブフィールドを持つコレクションでは拒否されます。スキーマ側の制限については、[StructArray Limits](/docs/struct-array-limits) を参照してください。

<Admonition type="info" title="Notes">

Zilliz Cloud では現在、クラスターをホストしているクラウドプロバイダーに関係なく、任意のオブジェクトストレージサービスから任意の Zilliz Cloud クラスターにデータをインポートできます。たとえば、AWS S3 バケットから GCP にデプロイされた Zilliz Cloud クラスターにデータをインポートできます。

低レイテンシーで安定した体験を確保するには、ターゲットクラスターと同じプロバイダーおよび同じリージョンにあるバケットまたは BLOB コンテナーを使用することをお勧めします。

</Admonition>



## データのインポート\{#import-data}

外部ストレージ経由でファイルからデータをインポートするには、まずファイルをオブジェクトストレージのバケットにアップロードする必要があります。アップロードしたら、Zilliz Cloud がバケットからデータを取得できるように、リモートバケット内のファイルのパスとバケットの認証情報を取得します。サポートされているオブジェクトパスの詳細については、[Storage Options](./data-import-storage-options) を参照してください。


データセキュリティ要件に基づいて、データのインポート中に長期認証情報または短期認証情報のいずれかを使用できます。

認証情報の取得方法の詳細については、以下を参照してください。

- Amazon S3: [長期認証情報を使用した認証](https://docs.aws.amazon.com/sdkref/latest/guide/access-iam-users.html)

- Google Cloud Storage: [サービスアカウントの HMAC キーを管理する](https://cloud.google.com/storage/docs/authentication/managing-hmackeys)

- Azure Blob Storage: [アカウントのアクセスキーを表示する](https://learn.microsoft.com/en-us/azure/storage/common/storage-account-keys-manage?tabs=azure-portal#view-account-access-keys)

セッショントークンの使用の詳細については、[この FAQ](/docs/faq-data-import#can-i-use-short-term-credentials-when-importing-data-from-an-object-storage-service) を参照してください。

<Admonition type="info" title="Notes">

データのインポートを成功させるには、対象のコレクションで実行中または保留中のインポートジョブが 10,000 件未満であることを確認してください。

</Admonition>

オブジェクトパスとバケットの認証情報を取得したら、次のように API を呼び出します。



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


特定のパーティションにデータをインポートするには、リクエストに `partitionName` を含める必要があります。

Zilliz Cloud が上記のリクエストを処理すると、ジョブ ID を受け取ります。このジョブ ID を使用して、次のコマンドでインポートの進行状況を監視します。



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


詳細については、[Import](/reference/restful/create-import-jobs-v2) および [Get Import Progress](/reference/restful/get-import-job-progress-v2) を参照してください。

## 結果の確認\{#verify-the-result}

コマンドの出力が次のようになっていれば、インポートジョブは正常に送信されています。

```json
{
    "code": 0,
    "data": {
        "jobId": "job-xxxxxxxxxxxxxxxxxxxxx"
    }
}
```



また、RESTful API を呼び出して、[get the progress of the current import job](/reference/restful/get-import-job-progress-v2) や [list all import jobs](/reference/restful/list-import-jobs-v2) を実行し、より詳細な情報を取得することもできます。別の方法として、Zilliz Cloud コンソールの [job center](/docs/byoc/job-center) に移動して、結果とジョブの詳細を確認することもできます。

