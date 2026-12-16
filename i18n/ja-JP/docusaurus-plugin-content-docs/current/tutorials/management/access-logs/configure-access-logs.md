---
title: "アクセスログを構成する | Cloud"
slug: /configure-access-logs
beta: PUBLIC
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "アクセスログを使用すると、アプリケーションがデータをどのように検索およびクエリしているかを把握できます。記録する操作とフィールドを選択し、分析のためにログをオブジェクトストレージまたは HTTPS サービスに転送します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-configure-access-logs
sidebar_label: "アクセスログを構成する"
sidebar_position: 56
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/configure-access-logs/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# アクセスログを構成する

アクセスログを使用すると、アプリケーションがデータをどのように検索およびクエリしているかを把握できます。記録する操作とフィールドを選択し、分析のためにログをオブジェクトストレージまたは HTTPS サービスに転送します。

## 事前準備\{#before-you-start}

- Enterprise プラン以上の実行中の Dedicated クラスターを使用していること。

- クラスターにアクセスできる **Organization Owner**、**Project Admin**、または **クラスター Admin** としてサインインしていること。

- クラスターで監査ログが有効になっていないこと。監査ログとアクセスログを同時に有効にすることはできません。スローログは別途構成します。

- **クラスターと同じプロジェクト**内に転送先の統合を準備していること：


    | 目的 | 準備するもの |
    | --- | --- |
    | ログをバケットまたはコンテナーに保存する | [Amazon S3](./integrate-with-aws-s3)、[Google Cloud Storage](./integrate-with-gcp)、または [Azure Blob Storage](./integrate-with-azure-blob-storage) の統合。 |
    | ログをログ管理システムに送信する | HTTPS 経由でログを受け付けるサービスと、URL および認証設定を含む [HTTPS Endpoint 統合](/docs/integrate-with-https-endpoint)。 |



## アクセスログの転送を有効にする\{#enable-access-log-forwarding}

<Supademo id="cmwa4b8mn06pzqmfq90sv710t" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) でプロジェクトを開き、対象のクラスターを選択します。

1. **Logs** タブを開きます。**Access Logs** カードで **Configure** をクリックします。

1. **Access Logs Settings** で、ログの送信先を選択します。

    - **Send To:** このプロジェクトで準備した統合を選択します。

    - **Format:** 受信システムで処理できる形式を、使用可能なオプションから選択します。オプションは **JSON**、**ECS**、または **OTel**（OpenTelemetry）です。

    - **オブジェクトストレージの場合:** 転送先ディレクトリを構成し、パスのプレビューを確認します。HTTPS の送信先ではディレクトリを使用しません。

1. 記録するリクエストを選択します。

    - **Operations:** 分析するトラフィックに応じて、**Search**、**HybridSearch**、and/or **Query** を選択します。

    - **Sample Rate:** **0～1** の範囲の値を入力します。値が小さいほどログ量が減り、値が大きいほど選択した操作をより多く取得できます。

1. **Output Fields** で、分析に必要な情報を選択します。たとえば、リクエストの所要時間を確認するには `execution_time`、頻繁に返されるエンティティを特定するには `result_pks`、検索スコアを分析するには `result_scores` を含めます。フィールド `cluster_id`、`log_type`、`user` は常に含まれます。フィールドの定義と、操作ごとの利用可否については、[Access Log Reference](./access-log-reference) を参照してください。

1. 選択内容を確認し、**Start Forwarding** をクリックします。**Access Logs** カードでステータスを確認し、ログが転送先に到達することを確認します。

</Procedures>

## ログの到着を確認する\{#verify-that-logs-arrive}

<Procedures>

1. 転送が有効になったら、このクラスター内のコレクションに対して、**Operations** で選択した操作を実行します。操作時刻を記録します。サンプルレートが低い場合、1 回のリクエストがログに表示されないことがあります。

1. 転送先で一致するレコードを探します。

    - **オブジェクトストレージ:** 構成したバケットまたはコンテナーとディレクトリを開き、新しく配信されたログオブジェクトを確認します。

    - **HTTPS エンドポイント:** 受信サービスの取り込みレコードまたは保存済みログで、該当する操作を確認します。

</Procedures>

統合テストが成功すると、テストイベントが受け入れられたことを確認できます。実際のアクセスログレコードを確認して、クラスターの転送構成を検証してください。

## FAQ\{#faq}

- **Configure を使用できないのはなぜですか？**

    クラスターが実行中であり、ロールとプランがアクセスログをサポートしていることを確認してください。監査ログが有効になっているかどうかを確認します。監査ログとアクセスログは、クラスター上で同時に有効にすることはできません。

- **転送先の統合が見つからないのはなぜですか？**

    統合は、クラスターと同じプロジェクトに属している必要があります。プロジェクトの Integrations ページを確認し、必要に応じてそこで統合を作成してください。

- **アクセスログが到着していないのはなぜですか？**

    コンソールで転送ステータスとエラーを確認し、次に以下を検証してください。

    - リクエストが転送の開始後に発生し、その操作が **Operations** で選択されていることを確認してください。サンプルレートが低い場合、1 回のリクエストが記録されないことがあります。

    - オブジェクトストレージの場合は、書き込み権限を確認し、構成したディレクトリを調べてください。

    - HTTPS の場合は、受信側の可用性、認証設定、および取り込みエラーを確認してください。
