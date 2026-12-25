---
title: "Gallery を探索する | Cloud"
slug: /zilliz-studio-gallery
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Studio の例を見つけ、その要件とコードを確認し、新しいノートブックを作成するか既存のノートブックに例のセルを追加するかを選択します。 | Cloud"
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

Gallery は、取り込み、キュレーション、監査、検索のワークフロー向けに実行可能なノートブック例を集めたカタログです。各例には、使用するコンポーネントと必要なコードが示されているため、独自のデータに合わせて調整する前にパターンをテストできます。

![カテゴリ別に分類された実行可能なノートブック例を備えた Gallery ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9ac1d0f989f20d8ce2105c9fc76242ddc052b71714ba26bbe555694d7e932689.png "Gallery")

ファイルの取り込み、テキストのクリーニング、ベクトルの監査、モデルの呼び出しなどのタスクで、動作する出発点が必要な場合は Gallery から始めます。コードの書き方をすでに理解している場合は、代わりに空のノートブックを作成します。Studio における Gallery の位置付けを理解するには、[Zilliz Studio とは？](./what-is-zilliz-studio) を参照してください。

## 事前準備\{#before-you-start}

以下が必要です。

- Studio リソースを作成または変更するプロジェクトとリージョンがあること。詳細は、[プロジェクトの管理](./manage-projects) および [クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。
- 組織内に個人用キーがあること。作成方法については、[API キーの管理](./manage-api-keys) を参照してください。
- 新しいノートブックを作成する場合はノートブックを作成する権限、既存のノートブックにセルを追加する場合は既存のノートブックを変更する権限があること。
- 例で使用するサービスを利用できること。一部の例は無料サンドボックスで実行されますが、データベースクラスター、Spark、Ray、モデルエンドポイント、またはボリュームが必要な例もあります。サービスの提供状況の表については、[Zilliz Studio とは？](./what-is-zilliz-studio) を参照してください。

<Admonition type="info" title="Check cost and side effects before you run">

Gallery は例を選択するための支援を行いますが、コードはご自身で確認する必要があります。一部の例では、公開データをダウンロードしたり、リソースを作成したり、ボリュームに書き込んだり、従量課金制のサービスを呼び出したりします。前提条件とウォークスルーを確認し、重要なデータで使用する前にテストプロジェクトで例を実行してください。

</Admonition>

## 例を見つける\{#find-an-example}

<Procedures>

1. Zilliz Studio で **Gallery** を開きます。

1. **Gallery** の上部にあるカテゴリタブを使用して、例を **Ingestion & Updates**、**Data Curation**、**Auditing & Evaluation**、または **Models & Serving** に絞り込みます。

1. ワークフロー、タスク、またはコンポーネントを検索するか、**workload** と **component** でフィルターします。workload フィルターは、例が対話型、オフライン分析、オンライン API、またはスケジュールされたバッチジョブのいずれであるかを示します。component フィルターは、データベースクラスター、Spark、Ray、Models、Volumes、Pipelines のいずれを使用しているかを示します。

1. 例のカードを選択します。カードには、使用されているコンポーネントと、実行可能なステップまたはユースケースの数が表示されます。

</Procedures>

## 例を確認する\{#inspect-the-example}

ノートブックを作成したりセルを挿入したりする前に、例がデータ、権限、コストの期待値に一致していることを確認してください。

例のページで、以下を確認します：

- **Use Case**: シナリオと使用する場面を確認します。
- **Architecture Flow**: 例の中でデータがどのように流れるかを確認します。
- **Notebook Walkthrough**: セル、パラメーター、出力、本番運用上の注記を確認します。
- カード上のコンポーネントバッジを確認します。例がデータベースクラスター、Spark、Ray、Models、Volumes、Pipelines などのサービスを使用しているかを示しています。

例に複数のユースケースがある場合は、目的に合ったユースケースを選択します。たとえば、1 つの例で Dedicated クラスターと Lake-Search クラスター向けに別々のバリアントが提供されている場合があります。

## 例を使用する方法を選択する\{#choose-how-to-use-the-example}

例を確認したら、次のいずれかの操作を選択します：

| 操作 | 実行内容 | 使用するタイミング |
| --- | --- | --- |
| **Create Notebook** | 例のスターターセルを含む新しいノートブックを作成し、エディターで開きます。 | 例を既存の作業から分離して保持する場合です。 |
| **Insert into Notebook** | 変更可能なノートブックの末尾に例のセルを追加し、そのノートブックを開きます。 | 既存の分析にステップを追加する場合です。 |
| **Copy Code** | 例のコードをコピーして、独自のノートブックに貼り付けられるようにします。 | 現在のプロジェクトでノートブックを作成または変更できない場合、または例の一部のみを組み合わせる場合です。 |

<Procedures>

1. **Create Notebook** または **Insert into Notebook** を選択します。

1. **Create Notebook** を選択した場合は、ノートブック名を入力し、リージョンとフォルダーを確認します。Studio がノートブックを作成し、例のセルが配置された状態で開きます。

1. **Insert into Notebook** を選択した場合は、対象のノートブックを選択し、**Insert and Open** を選択します。Studio がそのノートブックの末尾に例のセルを追加し、開きます。

1. ノートブックのコンピュートが準備完了になるまで待ち、セルを順番に実行します。セルが失敗した場合は、続行する前に停止して出力を確認します。

</Procedures>

セルを挿入すると、ノートブックの末尾に追加されますが、自動的には実行されません。実行する前に、挿入されたコードを確認し、プロジェクトに合わせて名前、パス、またはパラメーターを変更してください。

Gallery は、Zilliz が提供する例を厳選したカタログです。独自のノートブックをテンプレートとして追加することはできません。独自のワークフローを再利用するには、ノートブックをバージョンとして保存してパイプラインとして公開するか、そのセルを別のノートブックにコピーします。

## 例を実行して調整する\{#run-and-adapt-the-example}

例は、本番運用可能なジョブではなく、出発点として扱ってください。

- サンプルの入力パス、コレクション名、クラスター ID、モデル ID を、プロジェクトの値に置き換えます。
- ノートブックがファイル、コレクション、その他のリソースを作成または上書きするかどうかを確認します。初回実行にはテストプロジェクトを使用してください。
- 認証情報はノートブックのセルではなく、シークレットに保存します。個人用キーを先に作成する必要がある場合は、[API キーの管理](./manage-api-keys) を参照してください。
- ワークフローを繰り返す予定がある場合は、バージョンを保存し、後でパイプラインとして公開します。バージョン、パイプライン、スケジュール、実行の関係については、[主要概念](./zilliz-studio-key-concepts) を参照してください。

## 次のステップ\{#whats-next}

- **ガイド付きの例を実行する。** 画像カタログの完全なウォークスルーについては、[クイックスタート：Zilliz Studio の探索](./quick-start-to-zilliz-studio) に従います。
- **ストレージを設定する。** 例がファイルを読み書きする場合は、[ボリューム内のファイルを管理する](./managed-volume) 方法を参照してください。
- **ワークフローを自動化する。** ノートブックが安定したら、保存済みバージョンをパイプラインとして公開し、その実行を確認します。
