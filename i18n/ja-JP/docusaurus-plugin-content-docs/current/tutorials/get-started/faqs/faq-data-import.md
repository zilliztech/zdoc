---
title: "FAQ: データのインポート | Cloud"
slug: /faq-data-import
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このトピックでは、Zilliz Cloud でデータをインポートするときに発生する可能性がある問題と、それに対応する解決策を一覧で示します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-faq-data-import
sidebar_label: "FAQ: データのインポート"
sidebar_position: 10
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-data-import/source.md"

---

# FAQ: データのインポート

このトピックでは、Zilliz Cloud でデータをインポートするときに発生する可能性がある問題と、それに対応する解決策を一覧で示します。

## 目次\{#contents}

- [オブジェクトストレージサービスからデータをインポートするときに、短期間の認証情報を使用できますか？](#can-i-use-short-term-credentials-when-importing-data-from-an-object-storage-service)
- [Zilliz Cloud のベクトルデータベースにデータを一括挿入できますか？](#can-i-bulk-insert-data-into-the-zilliz-cloud-vector-databases)
- [Node.js SDK を使用して Zilliz Cloud クラスターにデータをインポートするとき、またはクエリを実行するときに `ECONNRESET` エラーが発生した場合はどうすればよいですか？](#what-can-i-do-if-i-receive-econnreset-errors-when-importing-data-to-or-querying-zilliz-cloud-clusters-with-nodejs-sdk)

## よくある質問\{#faqs}

### オブジェクトストレージサービスからデータをインポートするときに、短期間の認証情報を使用できますか？\{#can-i-use-short-term-credentials-when-importing-data-from-an-object-storage-service}

はい。データセキュリティの要件に応じて、オブジェクトストレージサービスからデータをインポートするときにセッショントークンを使用できます。

1. セッショントークンを生成します。

    - Amazon S3: [AWS リソースで一時的な認証情報を使用する](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_temp_use-resources.html)。

    - Google Cloud Storage: [サービスアカウントの短期間有効な認証情報を作成する](https://cloud.google.com/iam/docs/create-short-lived-credentials-direct)。

    - Azure Blog Storage: [ストレージコンテナ用の SAS トークンを作成する](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/create-sas-tokens?view=doc-intel-4.0.0)。

1. データのインポート時に、以下のセッショントークン情報を入力します。

    - Amazon S3: `accessKeyId`、`secretAccessKey`、`sessionToken`

    - Google Cloud Storage: `accessToken`

    - Azure Blog Storage: `sasToken`

### Zilliz Cloud のベクトルデータベースにデータを一括挿入できますか？\{#can-i-bulk-insert-data-into-the-zilliz-cloud-vector-databases}


はい。詳細については、[Import](/docs/zilliz-import-prompts) を参照してください。



### Node.js SDK を使用して Zilliz Cloud クラスターにデータをインポートするとき、またはクエリを実行するときに `ECONNRESET` エラーが発生した場合はどうすればよいですか？\{#what-can-i-do-if-i-receive-econnreset-errors-when-importing-data-to-or-querying-zilliz-cloud-clusters-with-nodejs-sdk}

この問題を解決するには、以下の手順に従ってください。

1. **channelOptions** をサポートする最新バージョンの Milvus NodeJS SDK にアップグレードします。

1. channelOptions を手動で追加します。

    ```javascript
    const channelOptions = {
      // Send keepalive pings every 10 seconds, default is 2 hours.
      'grpc.keepalive_time_ms': 10 * 1000,
      // Keepalive ping timeout after 5 seconds, default is 20 seconds.
      'grpc.keepalive_timeout_ms': 5 * 1000,
      // Allow keepalive pings when there are no gRPC calls.
      'grpc.keepalive_permit_without_calls': 1,
    };
    ```

1. channelOptions を使用してクライアントを初期化します。

    ```javascript
    new MilvusClient({
      address: 'your-zilliz-cloud-address',
      ssl: true,
      username: 'username',
      password: 'your-pass',
      channelOptions: channelOptions
    });
    ```
