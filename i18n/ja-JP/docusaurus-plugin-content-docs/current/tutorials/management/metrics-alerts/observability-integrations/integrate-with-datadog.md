---
title: "Datadog と統合する | Cloud"
slug: /integrate-with-datadog
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Datadog は、アプリケーションのパフォーマンス、インフラストラクチャ、およびログ管理に関するリアルタイムのインサイトを提供するクラウド監視および分析プラットフォームです。Zilliz Cloud を Datadog と統合することで、Zilliz Cloud クラスターに関するメトリクスデータを Datadog ダッシュボードに送信できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-integrate-with-datadog
sidebar_label: "Datadog"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/integrate-with-datadog/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Datadog と統合する

[Datadog](https://www.datadoghq.com/) は、アプリケーションのパフォーマンス、インフラストラクチャ、およびログ管理に関するリアルタイムのインサイトを提供するクラウド監視および分析プラットフォームです。Zilliz Cloud を Datadog と統合することで、Zilliz Cloud クラスターに関するメトリクスデータを Datadog ダッシュボードに送信できます。

<Admonition type="info" title="Notes">

この機能は、**Enterprise** プロジェクト内の **Dedicated** クラスターでのみ利用できます。

</Admonition>

## 事前準備\{#before-you-start}

- Datadog と統合するには、プロジェクトに対する **Organization Owner** または **Project Admin** のアクセス権が必要です。必要な権限がない場合は、Zilliz Cloud 管理者に連絡してください。

- Datadog アカウントと Datadog API キーが必要です。API キーへのアクセス方法については、[API and Application Keys](https://docs.datadoghq.com/account_management/api-app-keys/#application-keys) を参照してください。

## 手順\{#procedure}

![integrate-with-datadog-1](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-datadog-1.png "integrate-with-datadog-1")

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインします。

1. プロジェクトページの左側ナビゲーションペインで、**Integrations** をクリックします。

1. **Datadog** セクションを見つけ、その横にある **+ Configuration** をクリックします。

1. 表示されるダイアログボックスで、Datadog をプロジェクトにリンクし、メトリクスデータを収集するクラスターを割り当てます。

    1. **Configure Datadog Integration** ステップで、Datadog の設定を構成します。

        1. **Configuration Name** に、統合の名前を入力します（例: `DG_configuration`）。

        1. **Datadog API Key** に、Datadog API キーを入力します。

        1. **Datadog Site** で、Datadog サイトを選択します。Zilliz Cloud は以下の Datadog サイトをサポートしています。

            | サイト | サイト URL | サイトパラメーター | 場所 |
            | --- | --- | --- | --- |
            | `US1` | `https://app.datadoghq.com` | `datadoghq.com` | US |
            | `US3` | `https://us3.datadoghq.com` | `us3.datadoghq.com` | US |
            | `US5` | `https://us5.datadoghq.com` | `us5.datadoghq.com` | US |
            | `EU1` | `https://app.datadoghq.eu` | `datadoghq.eu` | EU (Germany) |
            | `AP1` | `https://ap1.datadoghq.com` | `ap1.datadoghq.com` | Japan |

            Datadog サイトの詳細については、[Access Datadog Sites](https://docs.datadoghq.com/getting_started/site/#access-the-datadog-site) を参照してください。

        1. **Test Integration** をクリックして、Zilliz Cloud と Datadog 間の接続を確認します。テストが成功したら、クラスターの割り当てに進みます。

    1. **Assign Configuration to Zilliz Cloud クラスター(s)** ステップで、Datadog にメトリクスデータがプッシュされる 1 つ以上のクラスターを選択します。

        <Admonition type="info" title="Notes">

        **Dedicated-Enterprise** プラン階層のクラスターのみ選択できます。

        </Admonition>

    1. **Create** をクリックします。

</Procedures>

## 統合の進行状況を監視する\{#monitor-integration-progress}

設定後、**Integrations** ページに戻り、Datadog 統合が指定した設定の詳細とともに一覧表示されていることを確認します。ステータスが **Active** に変われば、統合は成功です。Zilliz Cloud は Datadog に対して 1 分単位の頻度でデータをプッシュし、ほぼリアルタイムの更新を実現します。

統合の横にある外部リンクアイコンをクリックすると、関連付けられた Datadog ダッシュボードを開き、選択した Zilliz Cloud クラスターからプッシュされたクラスターメトリクスを確認できます。

![integrate-with-datadog-2](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-datadog-2.png "integrate-with-datadog-2")

## 統合を管理する\{#manage-integrations}

Datadog 統合を管理するには、**Actions** 列を使用します。

- **Edit**: 監視対象のクラスターを更新したり、必要に応じて統合設定を変更したりします。

- **Remove**: 不要になった場合は統合を削除します。

![integrate-with-datadog-3](https://zdoc-images.s3.us-west-2.amazonaws.com/integrate-with-datadog-3.png "integrate-with-datadog-3")

## Datadog で利用できるパフォーマンスメトリクス\{#performance-metrics-available-to-datadog}

[Datadog](https://www.datadoghq.com/) は、Zilliz Cloud クラスターに対して以下のメトリクスデータを追跡します。括弧内のメトリクス名は、Datadog UI で使用される名前です。

### Resource\{#resource}

| メトリクス名 | メトリクスタイプ | 説明 |
| --- | --- | --- |
| CU Computation<br/>(`zilliz.cluster.cu.computation.current`) | Gauge | 使用中の容量を CU の総容量に対する比率で表した指標です。範囲は 0 から 1 です。 |
| CU Capacity<br/>(`zilliz.cluster.cu.capacity.current`) | Gauge | 使用されている計算能力を CU の総計算容量に対する比率で表した指標です。範囲は 0 から 1 です。 |
| Storage<br/>(`zilliz.cluster.storage.bytes.current`) | Gauge | データおよびインデックスによって消費される永続ストレージの総量です。 |

### Performance\{#performance}

| メトリクス名 | メトリクスタイプ | 説明 |
| --- | --- | --- |
| クラスター Write Performance Capacity<br/>(`zilliz.cluster.write.performance.capacity.current`) | Gauge | 現在の書き込み操作レートを、書き込みレート制限に対する比率で表した指標です。範囲は 0 から 1 です。 |
| Slow Query Count<br/>(`zilliz.request.slow.queries.total`) | Count | 低速なクエリリクエストの総数です。 |
| QPS, Request Failure Rate, Number of Flush Operations<br/>(`zilliz.requests.total`) | Count | 処理されたリクエストの総数です。 |
| VPS<br/>(`zilliz.request.vectors.total`) | Count | すべてのリクエストにわたって操作されたベクトルの総数です。 |
| Latency<br/>(`zilliz.request.latency.milliseconds.average`, `zilliz.request.latency.milliseconds.p99`) | Gauge | 処理されたリクエストの平均/P99 レイテンシです。 |

### Data\{#data}

| メトリクス名 | メトリクスタイプ | 説明 |
| --- | --- | --- |
| Entity Count<br/>(`zilliz.entities.current`) | Gauge | エンティティの数です。 |
| Loaded Entities<br/>(`zilliz.loaded.entities.current`) | Gauge | ロード済みエンティティの数です。 |
| コレクション Count<br/>(`zilliz.collections.current`) | Gauge | コレクションの数です。 |
| Number of Unloaded コレクション<br/>(`zilliz.unloaded.collections.current`) | Gauge | 未ロードのコレクションの数です。 |

## Datadog で利用できるタグ\{#tags-available-to-datadog}

Datadog は、一部のメトリクスに以下のタグを送信し、リソースの理解、整理、および識別をしやすくします。

| タグ名 | 説明 |
| --- | --- |
| `org_id` | メトリクスに関連付けられた Zilliz Cloud 組織の ID。 |
| `project_id` | メトリクスに関連付けられた Zilliz Cloud プロジェクトの ID。 |
| `cluster_id` | メトリクスに関連付けられた Zilliz Cloud クラスターの ID。 |
| `request_type` | 監視対象の操作の種類。可能な値: `insert`, `upsert`, `delete`, `bulk_insert`, `flush`, `search`, `query` |
| `status` | 操作の結果。可能な値: `success`, `fail` |
