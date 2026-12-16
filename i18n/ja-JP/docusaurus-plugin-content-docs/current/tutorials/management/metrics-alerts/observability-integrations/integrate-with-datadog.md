---
title: "Datadog との連携 | Cloud"
slug: /integrate-with-datadog
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Datadog は、アプリケーションのパフォーマンス、インフラストラクチャ、およびログ管理に関するリアルタイムのインサイトを提供するクラウド監視・分析プラットフォームです。Zilliz Cloud と Datadog を統合すると、Zilliz Cloud クラスターに関するメトリクスデータを Datadog ダッシュボードに送信できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-integrate-with-datadog
sidebar_label: "Datadog"
sidebar_position: 52
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/integrate-with-datadog/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Datadog との連携

[Datadog](https://www.datadoghq.com/) は、アプリケーションのパフォーマンス、インフラストラクチャ、およびログ管理に関するリアルタイムのインサイトを提供するクラウド監視・分析プラットフォームです。Zilliz Cloud と Datadog を統合すると、Zilliz Cloud クラスターに関するメトリクスデータを Datadog ダッシュボードに送信できます。

<Admonition type="info" title="Notes">

この機能は、**Enterprise** プロジェクトの **Dedicated** クラスターでのみ利用できます。

</Admonition>

## 事前準備\{#before-you-start}

- Datadog と連携するには、プロジェクトに対する **Organization Owner** または **Project Admin** のアクセス権を持っていること。必要な権限がない場合は、Zilliz Cloud 管理者にお問い合わせください。

- Datadog アカウントと Datadog API キーを持っていること。API キーへのアクセス方法については、[API and Application Keys](https://docs.datadoghq.com/account_management/api-app-keys/#application-keys) を参照してください。

## 手順\{#procedure}

![integrate-with-datadog-1](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-datadog-1.png "integrate-with-datadog-1")

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインします。

1. プロジェクトページの左側ナビゲーションペインで、**Integrations** をクリックします。

1. **Datadog** セクションを見つけ、その横にある **+ Configuration** をクリックします。

1. 表示されたダイアログボックスで、Datadog をプロジェクトにリンクし、メトリクスデータを収集するクラスターを割り当てます。

    1. **Configure Datadog Integration** ステップで、Datadog の設定を構成します。

        1. **Configuration Name** に、連携の名前（例：`DG_configuration`）を入力します。

        1. **Datadog API Key** に、Datadog API キーを入力します。

        1. **Datadog Site** で、Datadog サイトを選択します。Zilliz Cloud は、以下の Datadog サイトをサポートしています：

            | サイト | サイト URL | サイトパラメーター | 地域 |
            | --- | --- | --- | --- |
            | `US1` | `https://app.datadoghq.com` | `datadoghq.com` | 米国 |
            | `US3` | `https://us3.datadoghq.com` | `us3.datadoghq.com` | 米国 |
            | `US5` | `https://us5.datadoghq.com` | `us5.datadoghq.com` | 米国 |
            | `EU1` | `https://app.datadoghq.eu` | `datadoghq.eu` | EU（ドイツ） |
            | `AP1` | `https://ap1.datadoghq.com` | `ap1.datadoghq.com` | 日本 |

            Datadog サイトの詳細については、[Access Datadog Sites](https://docs.datadoghq.com/getting_started/site/#access-the-datadog-site) を参照してください。

        1. **Test Integration** をクリックして、Zilliz Cloud と Datadog の間の接続を検証します。テストに成功したら、クラスターの割り当てに進みます。

    1. **Assign Configuration to Zilliz Cloud クラスター(s)** ステップで、メトリクスデータを Datadog にプッシュする 1つ以上のクラスターを選択します。

        <Admonition type="info" title="Notes">

        選択できるのは、**Dedicated-Enterprise** プランティアのクラスターのみです。

        </Admonition>

    1. **Create** をクリックします。

</Procedures>

## 連携の進行状況を監視する\{#monitor-integration-progress}

設定後、**Integrations** ページに戻り、Datadog 連携が指定した設定の詳細とともに一覧表示されていることを確認します。ステータスが **Active** に変わると、連携は成功です。Zilliz Cloud は 1 分単位の頻度で Datadog にデータをプッシュするため、ほぼリアルタイムの更新を保証します。

連携の横にある外部リンクアイコンをクリックすると、関連付けられた Datadog ダッシュボードが開き、選択した Zilliz Cloud クラスターからプッシュされたクラスターメトリクスを表示できます。

![integrate-with-datadog-2](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-datadog-2.png "integrate-with-datadog-2")

## 連携を管理する\{#manage-integrations}

Datadog 連携を管理するには、**Actions** 列を使用します：

- **Edit**: 必要に応じて、監視対象のクラスターを更新するか、連携設定を変更します。

- **Remove**: 連携が不要になった場合は、連携を削除します。

![integrate-with-datadog-3](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-datadog-3.png "integrate-with-datadog-3")

## Datadog で利用可能なパフォーマンスメトリクス\{#performance-metrics-available-to-datadog}

[Datadog](https://www.datadoghq.com/) は、Zilliz Cloud クラスターの以下のメトリクスデータを追跡します。括弧内のメトリクス名は、Datadog UI で使用される名前です。

### リソース\{#resource}

| メトリクス名 | メトリクス種別 | 説明 |
| --- | --- | --- |
| CU Computation<br/>(`zilliz.cluster.cu.computation.current`) | Gauge | CU の総容量に対する使用済み容量の割合です。範囲は 0～1 です。 |
| CU Capacity<br/>(`zilliz.cluster.cu.capacity.current`) | Gauge | CU の総計算能力に対する使用済み計算能力の割合です。範囲は 0～1 です。 |
| Storage<br/>(`zilliz.cluster.storage.bytes.current`) | Gauge | データとインデックスによって消費される永続ストレージの総量です。 |

### パフォーマンス\{#performance}

| メトリクス名 | メトリクス種別 | 説明 |
| --- | --- | --- |
| クラスター Write Performance Capacity<br/>(`zilliz.cluster.write.performance.capacity.current`) | Gauge | 書き込みレート制限に対する現在の書き込み操作レートの割合です。範囲は 0～1 です。 |
| Slow Query Count<br/>(`zilliz.request.slow.queries.total`) | Count | スロークエリリクエストの総数です。 |
| QPS, Request Failure Rate, Number of Flush Operations<br/>(`zilliz.requests.total`) | Count | 処理されたリクエストの総数です。 |
| VPS<br/>(`zilliz.request.vectors.total`) | Count | すべてのリクエストで操作されたベクトルの総数です。 |
| Latency<br/>(`zilliz.request.latency.milliseconds.average`, `zilliz.request.latency.milliseconds.p99`) | Gauge | 処理されたリクエストの平均/P99 レイテンシです。 |

### データ\{#data}

| メトリクス名 | メトリクス種別 | 説明 |
| --- | --- | --- |
| Entity Count<br/>(`zilliz.entities.current`) | Gauge | エンティティの数です。 |
| Loaded Entities<br/>(`zilliz.loaded.entities.current`) | Gauge | ロード済みエンティティの数です。 |
| コレクション Count<br/>(`zilliz.collections.current`) | Gauge | コレクションの数です。 |
| Number of Unloaded コレクション<br/>(`zilliz.unloaded.collections.current`) | Gauge | アンロード済みコレクションの数です。 |

## Datadog で利用可能なタグ\{#tags-available-to-datadog}

Datadog は、リソースをよりよく理解、整理、識別できるようにするため、特定のメトリクスに以下のタグを送信します。

| タグ名 | 説明 |
| --- | --- |
| `org_id` | メトリクスに関連付けられた Zilliz Cloud 組織の ID です。 |
| `project_id` | メトリクスに関連付けられた Zilliz Cloud プロジェクトの ID です。 |
| `cluster_id` | メトリクスに関連付けられた Zilliz Cloud クラスターの ID です。 |
| `request_type` | 監視対象の操作の種類です。指定可能な値は `insert`、`upsert`、`delete`、`bulk_insert`、`flush`、`search`、`query` です。 |
| `status` | 操作の結果です。指定可能な値は `success`、`fail` です。 |
