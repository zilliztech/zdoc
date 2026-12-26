---
title: "ギャラリーを探索する | Cloud"
slug: /zilliz-studio-gallery
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Studio の例を検索し、要件とコードを確認して、新しいノートブックを作成するか、既存のノートブックに例のセルを追加するかを選択します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-zilliz-studio-gallery
sidebar_label: "ギャラリーを探索する"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/zilliz-studio-gallery/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# ギャラリーを探索する

ギャラリーは、取り込み、キュレーション、監査、取得のワークフロー向けに実行可能なノートブック例を集めたカタログです。各例には、使用するコンポーネントと必要なコードが示されているため、独自のデータに適応させる前にパターンをテストできます。

![カテゴリ別にグループ化された実行可能なノートブック例を表示するギャラリーページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9ac1d0f989f20d8ce2105c9fc76242ddc052b71714ba26bbe555694d7e932689.png "Gallery")

ファイルの取り込み、テキストのクリーニング、ベクトルの監査、モデルの呼び出しなどのタスクで動作する出発点が必要な場合は、ギャラリーから始めます。すでにコードの書き方を理解している場合は、代わりに空のノートブックを作成してください。ギャラリーが Studio でどのような位置付けにあるかを理解するには、[Zilliz Studio とは](./what-is-zilliz-studio) を参照してください。

## 事前準備\{#before-you-start}

以下が必要です。

- Studio リソースを作成または変更するプロジェクトとリージョンがあること。[プロジェクトの管理](./manage-projects) および [クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。
- 組織にパーソナルキーがあること。作成方法については、[API キーの管理](./manage-api-keys) を参照してください。
- 新しいノートブックを作成する場合はノートブックを作成する権限が、既存のノートブックにセルを追加する場合は既存のノートブックを変更する権限があること。
- 例で使用するサービスを利用できること。一部の例は無料の Sandbox で実行されますが、その他の例ではデータベースクラスター、Spark、Ray、モデルエンドポイント、またはボリュームが必要です。サービス利用可否表については、[Zilliz Studio とは](./what-is-zilliz-studio) を参照してください。

<Admonition type="info" title="Check cost and side effects before you run">

ギャラリーは例を選択するのに役立ちますが、コードを確認する必要があります。一部の例では、公開データをダウンロードしたり、リソースを作成したり、ボリュームに書き込んだり、従量制のサービスを呼び出したりします。事前準備とウォークスルーを確認し、大切なデータに使用する前にテストプロジェクトで例を実行してください。

</Admonition>

## 例を探す\{#find-an-example}

<Procedures>

1. Zilliz Studio で **Gallery** を開きます。

1. **Gallery** の上部にあるカテゴリタブを使用し、例を **Ingestion & Updates**、**Data Curation**、**Auditing & Evaluation**、**Models & Serving** に絞り込みます。

1. ワークフロー、タスク、またはコンポーネントを検索するか、**workload** と **component** でフィルタリングします。workload フィルターは、例がインタラクティブ、オフライン分析、オンライン API、またはスケジュールされたバッチジョブのどれであるかを示します。component フィルターは、データベースクラスター、Spark、Ray、Models、Volumes、または Pipelines を使用するかどうかを示します。

1. 例のカードを選択します。カードには、使用するコンポーネントと、実行可能なステップ数またはユースケース数が表示されます。

</Procedures>

## 例を確認する\{#inspect-the-example}

ノートブックを作成したりセルを挿入したりする前に、例がデータ、権限、コストの想定と一致していることを確認してください。

例のページで以下を確認します。

- **Use Case** で、シナリオと使用する場面を確認します。
- **Architecture Flow** で、データが例内でどのように流れるかを確認します。
- **Notebook Walkthrough** で、セル、パラメーター、出力、本番運用のメモを確認します。
- カード上のコンポーネントバッジは、例がデータベースクラスター、Spark、Ray、Models、Volumes、Pipelines などのサービスを使用するかどうかを示します。

例に複数のユースケースがある場合は、目的に一致するユースケースを選択します。たとえば、ある例では、Dedicated クラスターと Lake-Search クラスター向けに別々のバリアントが提供されている場合があります。

## 例の使用方法を選択する\{#choose-how-to-use-the-example}

例を確認したら、次の操作のいずれかを選択します。

| 操作 | 実行内容 | 使用する場面 |
| --- | --- | --- |
| **Create Notebook** | 例のスターターセルを含む新しいノートブックを作成し、エディターで開きます。 | 例を既存の作業から分離して保持する場合です。 |
| **Insert into Notebook** | 変更可能なノートブックの末尾に例のセルを追加し、そのノートブックを開きます。 | 既存の分析にステップを追加する場合です。 |
| **Copy Code** | 例のコードをコピーし、独自のノートブックに貼り付けられるようにします。 | 現在のプロジェクトでノートブックを作成または変更できない場合、または例の一部のみを組み合わせる場合です。 |

<Procedures>

1. **Create Notebook** または **Insert into Notebook** を選択します。

1. **Create Notebook** を選択した場合は、ノートブック名を入力し、リージョンとフォルダーを確認します。Studio がノートブックを作成し、例のセルが配置された状態で開きます。

1. **Insert into Notebook** を選択した場合は、対象のノートブックを選択し、**Insert and Open** を選択します。Studio は例のセルをそのノートブックの末尾に追加し、ノートブックを開きます。

1. ノートブックのコンピュートが準備完了になるまで待ち、セルを順番に実行します。セルが失敗した場合は、続行する前に停止して出力を確認してください。

</Procedures>

セルを挿入すると、ノートブックの末尾に追加されますが、自動的には実行されません。実行する前に、挿入されたコードを確認し、プロジェクトに合わせて名前、パス、パラメーターを変更してください。

ギャラリーは、Zilliz が提供する厳選された例のカタログです。独自のノートブックをテンプレートとしてギャラリーに追加することはできません。独自のワークフローを再利用するには、ノートブックを Version として保存して Pipeline として公開するか、そのセルを別のノートブックにコピーします。

## 例を実行して調整する\{#run-and-adapt-the-example}

例は本番運用可能なジョブではなく、出発点として扱ってください。

- サンプルの入力パス、コレクション名、クラスター ID、モデル ID をプロジェクトの値に置き換えてください。
- ノートブックがファイル、コレクション、その他のリソースを作成または上書きするかどうかを確認してください。初回実行にはテストプロジェクトを使用することをお勧めします。
- 認証情報はノートブックのセルではなく Secrets に保管してください。先にパーソナルキーを作成する必要がある場合は、[API キーの管理](./manage-api-keys) を参照してください。
- ワークフローを繰り返す予定がある場合は、Version を保存し、後で Pipeline として公開します。Versions、Pipelines、Schedules、Runs の関係については、[主要概念](./zilliz-studio-key-concepts) を参照してください。

## 次のステップ\{#whats-next}

- **ガイド付きの例を実行する。** 画像カタログの完全なウォークスルーについては、[クイックスタート: Zilliz Studio を探索する](./quick-start-to-zilliz-studio) に従ってください。
- **ストレージを設定する。** 例でファイルの読み取りまたは書き込みを行う場合は、[ボリューム内のファイルを管理する](./managed-volume) 方法を確認してください。
- **ワークフローを自動化する。** ノートブックが安定したら、保存した Version を Pipeline として公開し、その実行を確認します。
