---
title: "VectorDBBench を使用したパフォーマンスベンチマーク | Cloud"
slug: /perf-benchmark-vectordb
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "VectorDBBench は、ベクトルデータベース向けに特別に設計されたオープンソースのベンチマークツールです。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-perf-benchmark-vectordb
sidebar_label: "VectorDBBench を使用したパフォーマンスベンチマーク"
sidebar_position: 5
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/perf-benchmark-vectordb/source.md"

---

import Admonition from '@theme/Admonition';
import Grid from '@site/src/components/Grid';

# VectorDBBench を使用したパフォーマンスベンチマーク

[VectorDBBench](https://github.com/zilliztech/VectorDBBench) は、ベクトルデータベース向けに特に設計されたオープンソースのベンチマークツールです。

このトピックでは、VectorDBBench を使用して Zilliz Cloud のパフォーマンステスト結果を再現する方法を紹介します。

## 概要\{#overview}

VectorDBBench は、主要なベクトルデータベースやクラウドサービスのベンチマーク結果を提供するだけでなく、究極のパフォーマンスとコスト効率を比較するためのツールでもあります。

VectorDBBench は、直感的なビジュアルインターフェースを提供します。これにより、ユーザーはベンチマークを簡単に開始できるだけでなく、比較結果レポートを表示できるため、ベンチマーク結果を手間なく再現できます。

実際の本番環境を忠実に模倣して、VectorDBBench は挿入、検索、フィルター付き検索を含む多様なテストシナリオを設定しています。信頼できる確実なデータを提供するために、VectorDBBench は、[SIFT](http://corpus-texmex.irisa.fr/)、[GIST](http://corpus-texmex.irisa.fr/)、[Cohere](https://huggingface.co/datasets/Cohere/wikipedia-22-12/tree/main/en)、および OpenAI がオープンソースの[生データセット](https://huggingface.co/datasets/allenai/c4)から生成したデータセットなど、実際の本番シナリオの公開データセットも含めています。

## ベンチマークメトリクス\{#benchmark-metrics}

| **メトリクス** | **説明** | **テストシナリオ** |
| --- | --- | --- |
| Max_load_count | ベクトルデータベースの容量です。VectorDBBench は、データベースが失敗するか、挿入リクエストを 10 回を超えて拒否するまでベクトルデータをベクトルデータベースに挿入し続け、挿入されたエンティティの最大数の記録を保持します。<br/>Max_load_count の値が大きいほど、ベクトルデータベースのパフォーマンスが優れていることを示します。 | 挿入 |
| QPS | ベクトルデータベースが 1 秒あたりに同時クエリを処理する能力です。VectorDBBench は複数回の top-100 検索を使用し、最高の QPS 値を最終結果として選択します。<br/>QPS の値が大きいほど、ベクトルデータベースのパフォーマンスが優れていることを示します。 | 検索とフィルター付き検索 |
| Recall | 検索結果を正解データと比較することによる検索精度の指標です。<br/>Recall の値が大きいほど、ベクトルデータベースのパフォーマンスが優れていることを示します。 | 検索とフィルター付き検索 |
| Load_duration | Zilliz Cloud がエンティティの挿入とインデックスの構築を完了するまでにかかる時間です。<br/>Load_duration の値が小さいほど、ベクトルデータベースのパフォーマンスが優れていることを示します。 | 検索とフィルター付き検索 |
| Serial_latancy_p99 | 99% のクエリが完了するまでにかかる時間です。VectorDBBench は各 top-100 検索の検索レイテンシを記録し、99 パーセンタイル平均を最終結果として使用します。<br/>Serial_latancy_p99 の値が小さいほど、ベクトルデータベースのパフォーマンスが優れていることを示します。 | 検索とフィルター付き検索 |

## 事前準備\{#prerequisites}

- [登録済みの Zilliz Cloud アカウント](/docs/register-with-zilliz-cloud) を持っていること。


- [少なくとも 1 つのクラスターを作成](/docs/create-cluster)していること。Zilliz Cloud では、すぐに利用を開始して Zilliz Cloud ベクトルデータベースの探索を始められるよう、[無料](./free-and-serverless-clusters)のクラスターを提供しています。



- Python 3.11 以降がインストールされていること。

## 手順\{#procedures}

### テスト環境を設定する\{#set-up-testing-environment}

1. マシンをプロビジョニングします。

    Zilliz Cloud の究極のパフォーマンスをテストするには、複数のスレッドを確保するために、8 vCPU を超えるクライアントマシンをプロビジョニングすることをお勧めします。

1. ネットワークを構成します。

    ネットワーク通信は、特にクエリテストシナリオにおいてテスト結果に影響します。ネットワークレイテンシの影響を軽減するために、次のことをお勧めします。

    - クライアントを、Zilliz Cloud クラスターと同じクラウドプロバイダーおよびリージョンにデプロイすること。


    - クライアントを、Zilliz Cloud クラスターと同じ VPC を共有するように構成すること。パブリックインターネットと比較して、VPC はレイテンシを低くできます。詳細は、[PrivateLink の設定（AWS）](./setup-a-private-link-aws) および関連ページを参照してください。


### VectorDBBench をインストールして起動する\{#install-and-start-vectordbbench}

```bash
# Install VectorDBBench
$ pip install vectordb-bench

# Start VectorDBBench
$ init_bench
```

以下は出力例です。出力にローカル URL が表示されます。これを使用して、VectorDBBench の Web ユーザーインターフェースを開きます。

```python
      👋 Welcome to Streamlit!

      If you’d like to receive helpful onboarding emails, news, offers, promotions,
      and the occasional swag, please enter your email address below. Otherwise,
      leave this field blank.

      Email:
  You can find our privacy policy at https://streamlit.io/privacy-policy

  Summary:
  - This open source library collects usage statistics.
  - We cannot see and do not store information contained inside Streamlit apps,
    such as text, charts, images, etc.
  - Telemetry data is stored in servers in the United States.
  - If you'd like to opt out, add the following to ~/.streamlit/config.toml,
    creating that file if necessary:

    [browser]
    gatherUsageStats = false

  You can now view your Streamlit app in your browser.

  Local URL: http://localhost:8501
  Network URL: http://172.16.20.46:8501
```

ホームページでは、VectorDBBench が提供する事前定義済みのテストデータセットを確認し、迅速なパフォーマンスベンチマークに使用できます。

Web ページを一番下までスクロールし、**Run Your Test >** をクリックして、独自のベンチマークテストを構成します。

![AATGbLxqwo32yexKYzPcdYVTnph](https://zdoc-images.s3.us-west-2.amazonaws.com/aatgblxqwo32yexkyzpcdyvtnph.png "AATGbLxqwo32yexKYzPcdYVTnph")

### ベンチマークテストを構成する\{#configure-your-benchmarking-test}

### ベンチマーク結果を表示する\{#view-benchmarking-results}

**Results** をクリックして、ベンチマーク結果を表示して分析します。以下に、結果の例をいくつか示します。

![LWa7bJGzOo9qKJx0ZNicjLXjnJh](https://zdoc-images.s3.us-west-2.amazonaws.com/lwa7bjgzoo9qkjx0znicjlxjnjh.png "LWa7bJGzOo9qKJx0ZNicjLXjnJh")

![DJBibk5puoOLxYxxnH3chlxcnAd](https://zdoc-images.s3.us-west-2.amazonaws.com/djbibk5puoolxyxxnh3chlxcnad.png "DJBibk5puoOLxYxxnH3chlxcnAd")

必要に応じて、左側のナビゲーションペインで **DB Filter** と **Case Filter** を設定し、事前定義済みのベクトルデータベースとケースのベンチマーク結果を比較できます。

<Admonition type="info" title="Notes">

データベースは [database_name]-[db_label] の形式で名前が付けられています。

</Admonition>

<Grid columnSize="2" widthRatios="53,46">

    <div>

        ![ZBqQb11SEoYbYyxxtAYcKzv9nSc](https://zdoc-images.s3.us-west-2.amazonaws.com/zbqqb11seoybyyxxtayckzv9nsc.png "ZBqQb11SEoYbYyxxtAYcKzv9nSc")

    </div>

    <div>

        ![Wg3eb5C1AoEcRUxqO0Vcc4hSntd](https://zdoc-images.s3.us-west-2.amazonaws.com/wg3eb5c1aoecruxqo0vcc4hsntd.png "Wg3eb5C1AoEcRUxqO0Vcc4hSntd")

    </div>

</Grid>
