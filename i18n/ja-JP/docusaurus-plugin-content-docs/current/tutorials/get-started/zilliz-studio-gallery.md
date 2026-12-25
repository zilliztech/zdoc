---
title: "Gallery を探索する | Cloud"
slug: /zilliz-studio-gallery
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Studio のサンプルを検索し、その要件とコードを確認して、新しいノートブックを作成するか、既存のノートブックにサンプルのセルを追加するかを選択します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-zilliz-studio-gallery
sidebar_label: "Gallery を探索する"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-studio-gallery/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Gallery を探索する

Gallery は、取り込み、キュレーション、監査、検索のワークフロー向けの実行可能なノートブックサンプルのカタログです。各サンプルには、使用するコンポーネントと必要なコードが示されているため、独自のデータに適用する前にパターンをテストできます。

![カテゴリ別に分類された実行可能なノートブックサンプルを備えた Gallery ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9ac1d0f989f20d8ce2105c9fc76242ddc052b71714ba26bbe555694d7e932689.png "Gallery")

ファイルの取り込み、テキストのクレンジング、ベクトルの監査、モデルの呼び出しなどのタスクについて、動作する出発点が必要な場合は、Gallery から始めます。コードの書き方をすでに理解している場合は、代わりに空のノートブックを作成します。Studio における Gallery の位置付けを理解するには、[Zilliz Studio とは？](./what-is-zilliz-studio) を参照してください。

## 事前準備\{#before-you-start}

以下が必要です。

- Studio リソースを作成または変更するプロジェクトとリージョンがあること。詳細は、[プロジェクトの管理](./manage-projects) および [クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。
- 組織内に個人用キーがあること。作成方法については、[API キーの管理](./manage-api-keys) を参照してください。
- 新しいノートブックが必要な場合はノートブックを作成する権限、既存のノートブックにセルを追加する場合はノートブックを変更する権限があること。
- サンプルで使用するサービスを利用できること。一部のサンプルは無料サンドボックスで実行されますが、その他のサンプルではデータベースクラスター、Spark、Ray、モデルエンドポイント、またはボリュームが必要です。サービスの利用可否の表については、[Zilliz Studio とは？](./what-is-zilliz-studio) を参照してください。

<Admonition type="info" title="Check cost and side effects before you run">

Gallery はサンプルの選択に役立ちますが、コードを確認する必要があります。一部のサンプルは、公開データのダウンロード、リソースの作成、ボリュームへの書き込み、または従量課金サービスの呼び出しを行います。事前準備とウォークスルーを読み、重要なデータで使用する前にテストプロジェクトでサンプルを実行してください。

</Admonition>

## サンプルを探す\{#find-an-example}

<Procedures>

1. Zilliz Studio で **Gallery** を開きます。

1. **Gallery** の上部にあるカテゴリタブを使用して、サンプルを **Ingestion & Updates**、**Data Curation**、**Auditing & Evaluation**、または **Models & Serving** に絞り込みます。

1. ワークフロー、タスク、コンポーネントを検索するか、**workload** と **component** でフィルターします。ワークロードフィルターでは、サンプルが対話型、オフライン分析、オンライン API、スケジュールされたバッチジョブのいずれに該当するかを示します。コンポーネントフィルターでは、サンプルがデータベースクラスター、Spark、Ray、Models、Volumes、Pipelines のどれを使用するかを示します。

1. サンプルのカードを選択します。カードには、使用されるコンポーネントと、実行可能なステップまたはユースケースの数が表示されます。

</Procedures>

## サンプルを確認する\{#inspect-the-example}

ノートブックを作成したりセルを挿入したりする前に、サンプルがデータ、権限、コストの想定と一致することを確認してください。

サンプルのページで、以下を確認します。

- **Use Case** では、シナリオと使用する場面を確認します。
- **Architecture Flow** では、サンプルを通じてデータがどのように流れるかを確認します。
- **Notebook Walkthrough** では、セル、パラメーター、出力、本番環境に関する注記を確認します。
- カード上のコンポーネントバッジでは、サンプルがデータベースクラスター、Spark、Ray、Models、Volumes、Pipelines などのサービスを使用しているかどうかを確認します。

サンプルに複数のユースケースがある場合は、目的に合うユースケースを選択します。たとえば、1 つのサンプルに Dedicated クラスターと Lake-Search クラスター用の個別のバリアントが用意されている場合があります。

## サンプルの使用方法を選択する\{#choose-how-to-use-the-example}

サンプルを確認した後、次のいずれかの操作を選択します。

| 操作 | 実行内容 | 使用する場合 |
| --- | --- | --- |
| **Create Notebook** | サンプルのスターターセルを含む新しいノートブックを作成し、エディターで開きます。 | サンプルを既存の作業とは別に保持する場合です。 |
| **Insert into Notebook** | 変更可能なノートブックの末尾にサンプルのセルを追加し、そのノートブックを開きます。 | 既存の分析にステップを追加する場合です。 |
| **Copy Code** | 独自のノートブックに貼り付けられるように、サンプルのコードをコピーします。 | 現在のプロジェクトでノートブックを作成または変更できない場合、またはサンプルの一部のみを組み合わせる場合です。 |

<Procedures>

1. **Create Notebook** または **Insert into Notebook** を選択します。

1. **Create Notebook** を選択した場合は、ノートブック名を入力し、リージョンとフォルダーを確認します。Studio はノートブックを作成し、サンプルのセルが配置された状態で開きます。

1. **Insert into Notebook** を選択した場合は、対象のノートブックを選択し、**Insert and Open** をクリックします。Studio はそのノートブックの末尾にサンプルのセルを追加し、開きます。

1. ノートブックのコンピュートが準備完了になるまで待ち、セルを順番に実行します。セルが失敗した場合は、続行する前に実行を停止して出力を確認します。

</Procedures>

セルを挿入すると、ノートブックの末尾に追加されますが、自動的には実行されません。実行する前に、挿入したコードを確認し、プロジェクトに合わせて名前、パス、パラメーターを変更してください。

Gallery は、Zilliz が提供する厳選されたサンプルのカタログです。独自のノートブックをテンプレートとして追加することはできません。独自のワークフローを再利用するには、ノートブックをバージョンとして保存してパイプラインとして公開するか、そのセルを別のノートブックにコピーします。

## サンプルを実行して調整する\{#run-and-adapt-the-example}

サンプルは、本番環境対応のジョブではなく、出発点として扱ってください。

- サンプルの入力パス、コレクション名、クラスター ID、モデル ID をプロジェクトの値に置き換えます。
- ノートブックがファイル、コレクション、その他のリソースを作成または上書きするかどうかを確認します。初回実行にはテストプロジェクトを使用することをお勧めします。
- 認証情報は、ノートブックのセルではなくシークレットに保存します。先に個人用キーを作成する必要がある場合は、[API キーの管理](./manage-api-keys) を参照してください。
- ワークフローを繰り返す予定の場合は、バージョンを保存し、後でパイプラインとして公開します。[主要概念](./zilliz-studio-key-concepts) で、バージョン、パイプライン、スケジュール、実行がどのように関連するかを確認してください。

## 次のステップ\{#whats-next}

- **ガイド付きサンプルを実行します。** 画像カタログの完全なウォークスルーについては、[クイックスタート：Zilliz Studio の探索](./quick-start-to-zilliz-studio) に従ってください。
- **ストレージを設定します。** サンプルがファイルを読み取りまたは書き込む場合は、[ボリューム内のファイルを管理](./managed-volume)する方法を確認してください。
- **ワークフローを自動化します。** ノートブックが安定したら、保存済みバージョンをパイプラインとして公開し、その実行を確認します。
