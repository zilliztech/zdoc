---
title: "プラットフォーム監査ログ | Cloud"
slug: /view-activities
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "プラットフォーム監査ログには、クラスターの作成、再開、削除、組織ユーザーの管理、統合の構成など、Zilliz Cloud リソースと組織設定に対する管理操作が記録されます。各ログには、操作、その発生時刻、および操作を実行したユーザーまたはシステムが示されます。これらの記録を使用して、変更を調査し、管理アクティビティを確認してください。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-view-activities
sidebar_label: "プラットフォーム監査ログ"
sidebar_position: 78
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/view-activities/source.md"

---

import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# プラットフォーム監査ログ

プラットフォーム監査ログには、クラスターの作成、再開、削除、組織ユーザーの管理、統合の構成など、Zilliz Cloud リソースと組織設定に対する管理操作が記録されます。各ログには、操作、その発生時刻、および操作を実行したユーザーまたはシステムが示されます。これらの記録を使用して、変更を調査し、管理アクティビティを確認してください。

このガイドでは、次の方法を説明します。

- [ログを表示](./view-activities#view-platform-audit-logs) して、操作を特定し、その操作を実行したユーザーを確認します。

- [ログをダウンロード](./view-activities#download-platform-audit-logs) して、監査のために記録を共有したり、コンソールの外部で分析したりします。

- [ログを転送](./view-activities#forward-platform-audit-logs) して、継続的なアーカイブと分析のために、独自のストレージまたは受信サービスに送信します。

## プラットフォーム監査ログを表示する\{#view-platform-audit-logs}

![C2GJw1dXnhIQ5RbnINocJfAhnhh](https://zdoc-images.s3.us-west-2.amazonaws.com/C2GJw1dXnhIQ5RbnINocJfAhnhh.png)

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインし、組織を選択して、組織のナビゲーションで **Platform Audit Logs** をクリックします。

1. 次のフィルターを使用して一覧を絞り込みます。**Reset** をクリックすると、デフォルトのフィルターに戻ります。

    | フィルター | 使用方法 |
    | --- | --- |
    | All Levels | **Info**、**Warning**、**Error** のいずれかを選択するか、すべてのレベルを維持します。 |
    | All Services | **クラスター**、**User**、**Integration** などのカテゴリを選択します。 |
    | Date range | 開始日と終了日を選択し、**Apply** をクリックします。各クエリは最大 90 × 24 時間を対象にできます。 |

1. 一致するレコードを確認します。各レコードには次のフィールドが含まれます。

    | フィールド | 説明 |
    | --- | --- |
    | Level | **Info**: 情報イベントです。**Warning**: クラスターの削除など、注意が必要なイベントです。**Error**: 報告された失敗です。 |
    | Service | イベントに関連するサービスまたはリソースのカテゴリです。 |
    | Message | 操作と、影響を受けたリソースです。 |
    | Occurred At | イベントが発生した日時です。 |
    | Actor | 操作を実行したユーザーまたはシステムです。 |

</Procedures>

## プラットフォーム監査ログをダウンロードする\{#download-platform-audit-logs}

ログをオフラインで確認したり、他のユーザーと共有したりするには、記録を CSV または JSON Lines 形式でダウンロードします。

<Procedures>

1. 組織の **Platform Audit Logs** ページで、必要なレコードのフィルターを選択します。

1. **Download** をクリックし、スプレッドシートでの確認には **CSV (.csv)** を、1 行に 1 件の JSON レコードを含むプログラムによる処理には **JSON (.jsonl)** を選択します。

</Procedures>

ダウンロードには、ページをまたいだすべての一致レコードが含まれ、最大 **100,000 件**のレコードです。結果がこの上限を超える場合は、フィルターを絞り込んでください。

## プラットフォーム監査ログを転送する\{#forward-platform-audit-logs}

管理アクティビティの継続的なコピーを独自のストレージまたはログ処理システムに保持する必要がある場合は、自動転送を有効にします。Zilliz Cloud は、組織全体のログを 1 つの宛先に送信します。宛先は 1 回構成するだけで、新しいログは利用可能になり次第転送されます。

### 事前準備\{#before-you-start}

- 宛先の統合を使用する権限を持つ **Organization Owner** であること。統合には、Zilliz Cloud がログを宛先に送信するために必要な接続設定とアクセス設定が保存されます。

- 同じ組織内のプロジェクトで、次のいずれかの統合を準備しておくこと。まだ作成していない場合は、プロジェクトの **Integrations** ページを開き、宛先に応じたガイドに従ってください。

    - **オブジェクトストレージ:** アーカイブまたは後で処理するためにログファイルを保存するバケットまたはコンテナを使用します。ログの書き込みに必要なアクセス権を持つ [Amazon S3](./integrate-with-aws-s3)、[Google Cloud Storage](./integrate-with-gcp)、または [Azure Blob Storage](./integrate-with-azure-blob-storage) 統合を作成します。


    - **HTTPS エンドポイント:** 受信サービスを使用して、ログを処理システムに取り込みます。サービスの HTTPS URL と認証情報を準備し、[Integrate with an HTTPS Endpoint](/docs/integrate-with-https-endpoint) に従います。統合を作成すると、Zilliz Cloud が既存の受信側に接続されます。この操作では、そのサービスは作成されず、転送も開始されません。



### 転送を構成する\{#configure-forwarding}

次のデモでは、Amazon S3 統合を使用した構成を示します。

<Supademo id="cmw2xvh8s041yqmuzkl534a4d" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) で、組織の **Platform Audit Logs** ページに移動し、**Auto-forward** カードの **Turn On** をクリックします。

1. **Send To** で、プロジェクトの下に準備した統合を選択します。転送の対象には組織全体のプラットフォーム監査ログが含まれ、プロジェクトの選択やログ一覧のフィルターではこの範囲は制限されません。

1. オブジェクトストレージの場合は、必要に応じて **Forward Directory** を入力します（例: **platform-audit/**.）。パスはバケットまたはコンテナからの相対パスで、先頭に **/** を付けず、末尾を **/**. にする必要があります。追加のディレクトリが不要な場合は空のままにします。このフィールドは HTTPS エンドポイントには適用されません。

1. 受信システムまたは処理ツールが想定する **Format** を選択します:

    - **JSON**: アーカイブまたはカスタム処理に使用します。

    - **ECS**: Elastic Common スキーマ のフィールドを想定するパイプラインに使用します。

    - **OTel**: OpenTelemetry ログ形式を想定するパイプラインに使用します。

1. 保持されている過去のログのうち、正常に配信されていないものを含めるには、**Also send all undelivered past logs** を選択します。選択しないままにすると、新しいログのみが転送されます。ログ一覧の日付フィルターは、含まれる履歴を制限しません。

1. 設定を確認して **Start Forwarding** をクリックします。**Auto-forward** カードに宛先と配信の進行状況が表示されます。

</Procedures>

### ログの到着を確認する\{#confirm-that-logs-arrive}

<Procedures>

1. **Auto-forward** カードで配信の進行状況を確認します: **Last delivered**、**Sent today**、**Waiting to send**。

1. コンソールで最近のイベントを探し、宛先で同じメッセージと発生時刻を確認します。履歴ログを除外した場合は、転送の開始後に発生したイベントを選択します。

    - **オブジェクトストレージ:** 構成済みのバケットまたはコンテナとディレクトリを開き、配信されたファイルを確認します。

    - **HTTPS エンドポイント:** 受信システムによって保存またはインデックス化されたレコードを確認します。

1. 処理ツールが選択した形式でレコードを読み取れることを確認します。

</Procedures>

### 転送を停止する\{#stop-forwarding}

構成した宛先への組織ログの送信が不要になったら、転送を停止します。

<Procedures>

1. **Auto-forward** カードで宛先と **Waiting to send** の件数を確認します。停止する前に宛先でレコードが必要な場合は、先にその受信を確認してください。

1. 停止する準備ができたら **Turn Off** をクリックします。このボタンは停止リクエストを直ちに送信します。確認ダイアログは表示されません。

1. **Auto-forward** のステータスが **Off** に変わるまで待ちます。リクエストの処理中は、ページに **Stopping forwarding** と表示されます。

</Procedures>

コンソールでは、引き続き利用可能なプラットフォーム監査ログを表示およびダウンロードできます。

## FAQ\{#faq}

- **宛先で転送済みのログが見つからないのはなぜですか？**

    次の点を確認してください:

    - **イベントと宛先:** 構成した宛先を確認していることを確かめます。履歴ログを含めなかった場合は、転送の開始後に発生したイベントを探します。

    - **配信ステータス:** **Auto-forward** カードで、エラーまたは送信待ちのログを確認します。報告されたエラーを手がかりに確認します。

    - **宛先へのアクセス:** オブジェクトストレージの場合は、構成したディレクトリと統合の書き込み権限を確認します。HTTPS の場合は、受信側の可用性、認証、証明書、および選択した形式の処理を確認します。

- **接続テストに成功すれば、ログが配信されていることになりますか？**

    いいえ。転送を有効にした後、実際のプラットフォーム監査ログが宛先にあることを確認してください。接続テストが成功しただけでは、受信システムがそのログを保存または処理したことは確認できません。
