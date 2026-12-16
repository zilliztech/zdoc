---
title: "Slow Logs を設定する | BYOC"
slug: /configure-slow-logs
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "予想以上に時間がかかる Search、HybridSearch、Query リクエストを調査するには、スローログを使用します。実行時間のしきい値を設定し、該当するリクエストをオブジェクトストレージまたは HTTPS サービスに転送して分析します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-configure-slow-logs
sidebar_label: "Slow Logs を設定する"
sidebar_position: 12
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/configure-slow-logs/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# Slow Logs を設定する

予想以上に時間がかかる Search、HybridSearch、Query リクエストを調査するには、スローログを使用します。実行時間のしきい値を設定し、該当するリクエストをオブジェクトストレージまたは HTTPS サービスに転送して分析します。

## 事前準備\{#before-you-start}

- Enterprise プラン以上で稼働中の Dedicated クラスターを使用すること。

- クラスターへのアクセス権を持つ **Organization Owner**、**Project Admin**、または **クラスター Admin** としてサインインしていること。

- **クラスターと同じプロジェクト**で、送信先の統合を準備すること：

    - **バケットまたはコンテナーにログを保存する場合：** クラスターのリージョンに合わせて、[Amazon S3](./integrate-with-aws-s3)、[Google Cloud Storage](./integrate-with-gcp)、または [Azure Blob Storage](./integrate-with-azure-blob-storage) の統合を設定すること。



    - **ログをログ管理システムに送信する場合：** HTTPS 経由でログを受信するサービスを準備し、その URL と認証設定を使用して [HTTPS Endpoint 統合](/docs/byoc/integrate-with-https-endpoint) を設定すること。



スローログは、監査ログおよびアクセスログとは独立して設定します。スローログを設定するために、いずれも無効にする必要はありません。統合を作成すると送信先が準備されます。以下の手順では、クラスターからの転送を有効にします。

## スローログ転送を有効にする\{#enable-slow-log-forwarding}

<Supademo id="cmwa5r4vs07nwqmfqs04zwdz3" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) でプロジェクトを開き、対象のクラスターを選択します。

1. **Logs** タブを開きます。**Slow Logs** カードで **Configure** をクリックします。

1. **Slow Logs Settings** で、ログの送信先を選択します：

    - **Send To:** このプロジェクトで準備した統合を選択します。

    - **Format:** 受信側システムで処理できる形式（**JSON**、**ECS**、または **OTel**（OpenTelemetry））を選択します。

    - **オブジェクトストレージの場合：** 送信先ディレクトリを指定し、パスのプレビューを確認します。HTTPS の送信先ではディレクトリを使用しません。

1. **Slow Log Threshold (ms)** に、リクエストを調査する実行時間のしきい値を設定します。デフォルトは **150 ms** です。たとえば、しきい値が 150 ms の場合、200 ms かかるリクエストはスローログの対象になります。しきい値を低くするとより多くのリクエストが記録され、高くすると実行時間の長いリクエストに絞り込まれます。

1. 送信先としきい値を確認し、**Start Forwarding** をクリックします。**Slow Logs** カードでステータスを確認し、該当するログが送信先に届いていることを確認します。

</Procedures>

## ログの到着を確認する\{#verify-that-logs-arrive}

<Procedures>

1. 転送が有効になったら、実行時間が設定したしきい値を超える **Search**、**HybridSearch**、または **Query** リクエストを特定します。操作時刻と対象のコレクションを記録します。しきい値を下回るリクエストでは、スローログは生成されません。

1. 送信先で該当するレコードを探します：

    - **オブジェクトストレージ：** 設定したバケットまたはコンテナーとディレクトリを開き、新しく配信されたログオブジェクトを確認します。

    - **HTTPS エンドポイント：** 受信サービスの取り込み記録または保存済みログを確認します。

1. 記録された操作と実行時間を、調査対象のリクエストと比較します。フィールドの定義については、スローログ リファレンスを参照してください。

</Procedures>

統合テストが成功しても、実際のスローログが配信されたことは確認できません。しきい値を超えるリクエストがない場合、スローログが存在しないことだけでは、転送の失敗を示すものではありません。

## よくある質問\{#faq}

- **Configure を使用できないのはなぜですか？**

    クラスターが稼働していること、およびロール、プラン、クラスタータイプがスローログをサポートしていることを確認してください。スローログは、監査ログおよびアクセスログとは別に設定します。

- **送信先の統合が見つからないのはなぜですか？**

    統合は、クラスターと同じプロジェクトに属している必要があります。プロジェクトの **Integrations** ページを確認し、必要に応じてそこで統合を作成してください。

- **スローログが到着しないのはなぜですか？**

    コンソールで転送ステータスとエラーを確認してから、リクエストと送信先を確認してください：

    - リクエストが転送の開始後に発生し、サポート対象の操作であり、設定したしきい値を超えていることを確認してください。

    - オブジェクトストレージの場合は、書き込み権限を確認し、設定したディレクトリを確認してください。

    - HTTPS の場合は、受信側の可用性、認証設定、取り込みエラーを確認してください。

- **スローログ機能は無料ですか？**

    はい、この機能は無料です。
