---
title: "Gallery を探索する | Cloud"
slug: /zilliz-studio-gallery
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Studio のサンプルを探して要件とコードを確認し、新しいノートブックを作成するか、サンプルのセルを既存のノートブックに追加するかを選択します。 | Cloud"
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

Gallery は、データの取り込み、キュレーション、監査、検索の各ワークフロー向けに実行可能なノートブックサンプルをまとめたカタログです。各サンプルには、使用するコンポーネントと必要なコードが示されているため、独自のデータに合わせて調整する前にパターンを試すことができます。

![カテゴリ別に分類された実行可能なノートブックサンプルを備えた Gallery ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9ac1d0f989f20d8ce2105c9fc76242ddc052b71714ba26bbe555694d7e932689.png "Gallery")

ファイルの取り込み、テキストのクリーニング、ベクトルの監査、モデルの呼び出しなどのタスクで、動作する出発点が必要な場合は、Gallery から始めてください。コードの記述方法をすでに理解している場合は、代わりに空のノートブックを作成してください。Studio 内での Gallery の位置づけを確認するには、[Zilliz Studio とは？](./what-is-zilliz-studio) を参照してください。

## 事前準備\{#before-you-start}

以下を満たしていることを確認してください。

- Studio リソースを作成または変更するプロジェクトとリージョンがあること。[プロジェクトの管理](./manage-projects) および [クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。
- 組織内に個人用キーがあること。作成方法については、[API キーの管理](./manage-api-keys) を参照してください。
- 新しいノートブックを作成する場合はノートブックの作成権限、既存のノートブックにセルを追加する場合はそのノートブックの変更権限があること。
- サンプルで使用するサービスを利用できること。無料サンドボックスで実行できるサンプルもあれば、データベースクラスター、Spark、Ray、モデルエンドポイント、またはボリュームが必要なサンプルもあります。サービスの利用可否の表については、[Zilliz Studio とは？](./what-is-zilliz-studio) を参照してください。

<Admonition type="info" title="Check cost and side effects before you run">

Gallery はサンプルの選択を支援しますが、コードを確認する必要があります。一部のサンプルは、公開データのダウンロード、リソースの作成、ボリュームへの書き込み、従量制サービスの呼び出しを行います。大切なデータに使用する前に、事前準備とウォークスルーを確認し、テストプロジェクトでサンプルを実行してください。

</Admonition>

## サンプルを探す\{#find-an-example}

<Procedures>

1. Zilliz Studio で **Gallery** を開きます。

1. **Gallery** の上部にあるカテゴリタブを使用して、**Ingestion & Updates**、**Data Curation**、**Auditing & Evaluation**、**Models & Serving** にサンプルを絞り込みます。

1. ワークフロー、タスク、またはコンポーネントを検索するか、**workload** と **component** で絞り込みます。ワークロードフィルターは、サンプルが対話型、オフライン分析、オンライン API、またはスケジュールされたバッチジョブのいずれであるかを示します。コンポーネントフィルターは、データベースクラスター、Spark、Ray、Models、Volumes、Pipelines のいずれを使用するかを示します。

1. サンプルカードを選択します。カードには、使用するコンポーネントと、実行可能なステップまたはユースケースの数が表示されます。

</Procedures>

## サンプルを確認する\{#inspect-the-example}

ノートブックを作成したりセルを挿入したりする前に、サンプルが使用するデータ、権限、およびコストの想定に適合していることを確認してください。

サンプルページで以下を確認してください。

- **Use Case** で、シナリオと使用する場面を確認します。
- **Architecture Flow** で、サンプル内をデータがどのように流れるかを確認します。
- **Notebook Walkthrough** で、セル、パラメーター、出力、本番運用に関する注記を確認します。
- カード上のコンポーネントバッジでは、サンプルがデータベースクラスター、Spark、Ray、Models、Volumes、Pipelines などのサービスを使用するかどうかを確認できます。

サンプルに複数のユースケースがある場合は、目的に合うユースケースを選択します。たとえば、1 つのサンプルで Dedicated クラスターと Lake-Search クラスター向けに別々のバリエーションが提供される場合があります。

## サンプルの使用方法を選択する\{#choose-how-to-use-the-example}

サンプルを確認したら、次のいずれかの操作を選択します。

| 操作 | 実行内容 | 使用する場面 |
| --- | --- | --- |
| **Create Notebook** | サンプルのスターターセルを含む新しいノートブックを作成し、エディターで開きます。 | 既存の作業とサンプルを分けておきたい場合です。 |
| **Insert into Notebook** | 変更可能なノートブックの末尾にサンプルのセルを追加し、そのノートブックを開きます。 | 既存の分析にステップを追加したい場合です。 |
| **Copy Code** | サンプルのコードをコピーし、独自のノートブックに貼り付けられるようにします。 | 現在のプロジェクトでノートブックを作成または変更できない場合、またはサンプルの一部のみを組み合わせたい場合です。 |

<Procedures>

1. **Create Notebook** または **Insert into Notebook** をクリックします。

1. **Create Notebook** を選択した場合は、ノートブック名を入力し、リージョンとフォルダーを確認します。Studio はノートブックを作成し、サンプルのセルを含めた状態で開きます。

1. **Insert into Notebook** を選択した場合は、対象のノートブックを選択し、**Insert and Open** をクリックします。Studio はそのノートブックの末尾にサンプルのセルを追加して開きます。

1. ノートブックのコンピュートが準備完了になるのを待ってから、セルを順番に実行します。セルが失敗した場合は、続行する前に停止して出力を確認します。

</Procedures>

セルを挿入すると、ノートブックの末尾に追加され、自動的には実行されません。実行する前に、挿入されたコードを確認し、プロジェクトに合わせて名前、パス、またはパラメーターを変更します。

Gallery は、Zilliz が提供するサンプルを厳選してまとめたカタログです。独自のノートブックをテンプレートとして追加することはできません。独自のワークフローを再利用するには、ノートブックをバージョンとして保存してパイプラインとして公開するか、そのセルを別のノートブックにコピーします。

## サンプルを実行して調整する\{#run-and-adapt-the-example}

サンプルは、本番運用可能なジョブではなく、出発点として扱ってください。

- サンプルの入力パス、コレクション名、クラスター ID、モデル ID を、プロジェクトの値に置き換えます。
- ノートブックがファイル、コレクション、その他のリソースを作成または上書きするかどうかを確認します。初回実行にはテストプロジェクトを使用することをお勧めします。
- 認証情報は、ノートブックのセルではなくシークレットに保存します。個人用キーを先に作成する必要がある場合は、[API キーの管理](./manage-api-keys) を参照してください。
- ワークフローを繰り返す予定がある場合は、後でバージョンを保存してパイプラインとして公開します。バージョン、パイプライン、スケジュール、実行が相互にどのように関連するかについては、[主要概念](./zilliz-studio-key-concepts) を参照してください。

## 次のステップ\{#whats-next}

- **ガイド付きサンプルを実行します。** 画像カタログに関する完全なウォークスルーについては、[クイックスタート：Zilliz Studio の探索](./quick-start-to-zilliz-studio) に従ってください。
- **ストレージを設定します。** サンプルがファイルを読み書きする場合は、[ボリューム内のファイルを管理](./managed-volume) する方法を確認してください。
- **ワークフローを自動化します。** ノートブックが安定したら、保存済みバージョンをパイプラインとして公開し、その実行を確認します。
