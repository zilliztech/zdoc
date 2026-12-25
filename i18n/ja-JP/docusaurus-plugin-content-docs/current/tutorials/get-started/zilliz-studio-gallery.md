---
title: "Gallery の探索 | Cloud"
slug: /zilliz-studio-gallery
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Studio のサンプルを探し、その要件とコードを確認して、新しいノートブックを作成するか、既存のノートブックにサンプルのセルを追加するかを選択します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-zilliz-studio-gallery
sidebar_label: "Gallery の探索"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-studio-gallery/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Gallery の探索

Gallery は、データの取り込み、キュレーション、監査、検索のワークフロー向けに、実行可能なノートブックサンプルを集めたカタログです。各サンプルには、使用するコンポーネントと必要なコードが示されているため、独自のデータに合わせて調整する前にパターンをテストできます。

![カテゴリ別に分類された実行可能なノートブックサンプルを備えた Gallery ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9ac1d0f989f20d8ce2105c9fc76242ddc052b71714ba26bbe555694d7e932689.png "Gallery")

ファイルの取り込み、テキストのクリーンアップ、ベクトルの監査、モデルの呼び出しなどのタスクで、動作する出発点が必要な場合は、Gallery から始めてください。コードの書き方をすでに理解している場合は、代わりに空のノートブックを作成します。Studio における Gallery の位置付けについては、[Zilliz Studio とは？](./what-is-zilliz-studio) を参照してください。

## 事前準備\{#before-you-start}

以下が必要です。

- Studio リソースを作成または変更するプロジェクトとリージョンがあること。詳細については、[プロジェクトの管理](./manage-projects) および [クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。
- 組織内にパーソナルキーがあること。作成するには、[API キーの管理](./manage-api-keys) を参照してください。
- 新しいノートブックが必要な場合は作成権限、既存のノートブックにセルを追加する場合は変更権限があること。
- サンプルで使用するサービスを利用できること。一部のサンプルは無料サンドボックスで実行されますが、データベースクラスター、Spark、Ray、モデルエンドポイント、またはボリュームが必要なサンプルもあります。サービスの利用可否を示す表については、[Zilliz Studio とは？](./what-is-zilliz-studio) を参照してください。

<Admonition type="info" title="Check cost and side effects before you run">

Gallery はサンプルの選択に役立ちますが、コードを確認する必要があります。一部のサンプルでは、公開データをダウンロードしたり、リソースを作成したり、ボリュームに書き込んだり、従量課金制のサービスを呼び出したりします。前提条件とウォークスルーを確認し、大切なデータで使用する前にテストプロジェクトでサンプルを実行してください。

</Admonition>

## サンプルを探す\{#find-an-example}

<Procedures>

1. Zilliz Studio で **Gallery** を開きます。

1. **Gallery** の上部にあるカテゴリタブを使用して、サンプルを **Ingestion & Updates**、**Data Curation**、**Auditing & Evaluation**、または **Models & Serving** に絞り込みます。

1. ワークフロー、タスク、またはコンポーネントを検索するか、**workload** と **component** で絞り込みます。ワークロードフィルターは、サンプルが対話型、オフライン分析、オンライン API、スケジュールされたバッチジョブのどれであるかを示します。コンポーネントフィルターは、データベースクラスター、Spark、Ray、Models、Volumes、Pipelines のどれが使用されているかを示します。

1. サンプルカードを選択します。カードには、使用されているコンポーネントと、実行可能なステップまたはユースケースの数が表示されます。

</Procedures>

## サンプルを確認する\{#inspect-the-example}

ノートブックを作成したりセルを挿入したりする前に、サンプルがデータ、権限、コストの想定に合っていることを確認してください。

サンプルページで、以下を確認します。

- **Use Case** で、シナリオと使用する場面を確認します。
- **Architecture Flow** で、サンプル内をデータがどのように流れるかを確認します。
- **Notebook Walkthrough** で、セル、パラメーター、出力、本番環境向けの注記を確認します。
- カード上のコンポーネントバッジでは、サンプルでデータベースクラスター、Spark、Ray、Models、Volumes、Pipelines などのサービスが使用されているかを確認できます。

サンプルに複数のユースケースがある場合は、目的に合ったユースケースを選択します。たとえば、同じサンプルで Dedicated クラスターと Lake-Search クラスター向けに別々のバリエーションが提供される場合があります。

## サンプルの使用方法を選択する\{#choose-how-to-use-the-example}

サンプルを確認した後、次のいずれかの操作を選択します。

| 操作 | 実行内容 | 使用する場合 |
| --- | --- | --- |
| **Create Notebook** | サンプルのスターターセルを含む新しいノートブックを作成し、エディターで開きます。 | サンプルを既存の作業とは別に管理したい場合です。 |
| **Insert into Notebook** | 変更可能なノートブックの末尾にサンプルのセルを追加し、そのノートブックを開きます。 | 既存の分析にステップを追加したい場合です。 |
| **Copy Code** | 独自のノートブックに貼り付けられるよう、サンプルのコードをコピーします。 | 現在のプロジェクトでノートブックを作成または変更できない場合、またはサンプルの一部のみを組み合わせたい場合です。 |

<Procedures>

1. **Create Notebook** または **Insert into Notebook** を選択します。

1. **Create Notebook** を選択した場合は、ノートブック名を入力し、リージョンとフォルダーを確認します。Studio はノートブックを作成し、サンプルのセルを配置した状態で開きます。

1. **Insert into Notebook** を選択した場合は、対象のノートブックを選択し、**Insert and Open** を選択します。Studio はそのノートブックの末尾にサンプルのセルを追加して開きます。

1. ノートブックのコンピュートの準備が完了するまで待ってから、セルを順番に実行します。セルが失敗した場合は停止し、続行する前に出力を確認してください。

</Procedures>

セルを挿入すると、ノートブックの末尾に追加されますが、自動的には実行されません。挿入したコードを確認し、実行する前にプロジェクトに合わせて名前、パス、またはパラメーターを変更してください。

Gallery は、Zilliz が提供するサンプルを厳選してまとめたカタログです。独自のノートブックをテンプレートとして Gallery に追加することはできません。独自のワークフローを再利用するには、ノートブックをバージョンとして保存してパイプラインとして公開するか、そのセルを別のノートブックにコピーします。

## サンプルを実行して調整する\{#run-and-adapt-the-example}

サンプルは、本番環境に対応したジョブではなく、出発点として扱ってください。

- サンプルの入力パス、コレクション名、クラスター ID、モデル ID をプロジェクトの値に置き換えます。
- ノートブックがファイル、コレクション、その他のリソースを作成または上書きするかを確認します。初回の実行にはテストプロジェクトを使用してください。
- 認証情報はノートブックのセルではなくシークレットに保管します。最初にパーソナルキーを作成する必要がある場合は、[API キーの管理](./manage-api-keys) を参照してください。
- ワークフローを繰り返し実行する予定がある場合は、バージョンを保存し、後でパイプラインとして公開します。バージョン、パイプライン、スケジュール、実行の関係については、[主要な概念](./zilliz-studio-key-concepts) を参照してください。

## 次のステップ\{#whats-next}

- **ガイド付きサンプルを実行します。** 完全な画像カタログのウォークスルーについては、[クイックスタート：Zilliz Studio の探索](./quick-start-to-zilliz-studio) を参照してください。
- **ストレージを設定します。** サンプルがファイルを読み取りまたは書き込む場合は、[ボリューム内のファイルを管理する](./managed-volume) 方法を確認してください。
- **ワークフローを自動化します。** ノートブックが安定したら、保存したバージョンをパイプラインとして公開し、その実行を確認します。
