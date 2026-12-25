---
title: "Gallery を探索する | Cloud"
slug: /zilliz-studio-gallery
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Studio のサンプルを探し、要件とコードを確認して、新しいノートブックを作成するか、既存のノートブックにサンプルセルを追加するかを選択できます。 | Cloud"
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

Gallery は、取り込み、キュレーション、監査、検索の各ワークフローで実行可能なノートブックサンプルのカタログです。各サンプルには、使用するコンポーネントと必要なコードが表示されるため、独自のデータに合わせる前にパターンをテストできます。

![カテゴリ別にグループ化された実行可能なノートブックサンプルが表示された Gallery ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9ac1d0f989f20d8ce2105c9fc76242ddc052b71714ba26bbe555694d7e932689.png "Gallery")

ファイルの取り込み、テキストのクリーニング、ベクトルの監査、モデルの呼び出しなどのタスクを実行するための出発点が必要な場合は、Gallery から開始します。コードの書き方をすでに理解している場合は、代わりに空のノートブックを作成します。Studio における Gallery の位置付けについては、[Zilliz Studio とは？](./what-is-zilliz-studio) を参照してください。

## 事前準備\{#before-you-start}

以下が必要です。

- Studio のリソースを作成または変更するプロジェクトとリージョンがあること。[プロジェクトの管理](./manage-projects) および [クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。
- 組織内のパーソナルキーがあること。作成方法については、[API キーの管理](./manage-api-keys) を参照してください。
- 新しいノートブックを作成する場合はノートブックを作成する権限、既存のノートブックにセルを追加する場合は既存のノートブックを変更する権限があること。
- サンプルで使用するサービスが利用可能であること。一部のサンプルは無料の Sandbox で実行できますが、データベースクラスター、Spark、Ray、モデルエンドポイント、またはボリュームが必要なサンプルもあります。サービス可用性の表については、[Zilliz Studio とは？](./what-is-zilliz-studio) を参照してください。

<Admonition type="info" title="Check cost and side effects before you run">

Gallery はサンプルの選択に役立ちますが、コードを確認する必要があります。一部のサンプルは、公開データのダウンロード、リソースの作成、ボリュームへの書き込み、従量課金サービスの呼び出しを行います。前提条件とウォークスルーを確認し、重要なデータに使用する前にテストプロジェクトでサンプルを実行してください。

</Admonition>

## サンプルを検索する\{#find-an-example}

<Procedures>

1. Zilliz Studio で **Gallery** を開きます。

1. **Gallery** の上部にあるカテゴリタブを使用して、サンプルを **Ingestion & Updates**、**Data Curation**、**Auditing & Evaluation**、**Models & Serving** に絞り込みます。

1. ワークフロー、タスク、またはコンポーネントを検索するか、**ワークロード**と**コンポーネント**で絞り込みます。ワークロードフィルターでは、サンプルがインタラクティブ、オフライン分析、オンライン API、スケジュールされたバッチジョブのいずれであるかを示します。コンポーネントフィルターでは、データベースクラスター、Spark、Ray、Models、Volumes、Pipelines のいずれを使用するかを示します。

1. サンプルカードを選択します。カードには、使用されているコンポーネントと、実行可能なステップまたはユースケースの数が表示されます。

</Procedures>

## サンプルを確認する\{#inspect-the-example}

ノートブックを作成したりセルを挿入したりする前に、サンプルがデータ、権限、コストの想定と一致することを確認してください。

サンプルページで、以下を確認します。

- **Use Case**: シナリオと、使用すべき状況を確認します。
- **Architecture Flow**: サンプル内でデータがどのように移動するかを確認します。
- **Notebook Walkthrough**: セル、パラメーター、出力、本番環境に関する注記を確認します。
- カード上のコンポーネントバッジには、サンプルがデータベースクラスター、Spark、Ray、Models、Volumes、Pipelines などのサービスを使用するかどうかが表示されます。

サンプルに複数のユースケースがある場合は、目的に合ったユースケースを選択します。たとえば、1 つのサンプルで Dedicated クラスターと Lake-Search クラスター向けに別々のバリアントが提供される場合があります。

## サンプルの使用方法を選択する\{#choose-how-to-use-the-example}

サンプルを確認したら、次のいずれかのアクションを選択します。

| アクション | 実行内容 | 使用する状況 |
| --- | --- | --- |
| **Create Notebook** | サンプルのスターターセルを使用して新しいノートブックを作成し、エディターで開きます。 | サンプルを既存の作業から分離して保持する場合に使用します。 |
| **Insert into Notebook** | 変更可能なノートブックの末尾にサンプルセルを追加し、そのノートブックを開きます。 | 既存の分析にステップを追加する場合に使用します。 |
| **Copy Code** | サンプルコードをコピーして、独自のノートブックに貼り付けられるようにします。 | 現在のプロジェクトでノートブックを作成または変更できない場合、またはサンプルの一部のみを組み合わせる場合に使用します。 |

<Procedures>

1. **Create Notebook** または **Insert into Notebook** を選択します。

1. **Create Notebook** を選択した場合は、ノートブック名を入力し、リージョンとフォルダーを確認します。Studio はノートブックを作成し、サンプルセルが配置された状態で開きます。

1. **Insert into Notebook** を選択した場合は、対象のノートブックを選択し、**Insert and Open** を選択します。Studio はそのノートブックの末尾にサンプルセルを追加し、開きます。

1. ノートブックのコンピュートの準備が完了するまで待ってから、セルを順番に実行します。セルが失敗した場合は、続行する前に停止して出力を確認してください。

</Procedures>

セルを挿入すると、そのセルはノートブックの末尾に追加され、自動的には実行されません。挿入されたコードを確認し、実行する前にプロジェクトに合わせて名前、パス、パラメーターを変更してください。

Gallery は、Zilliz が提供するサンプルを厳選したカタログです。独自のノートブックをテンプレートとして Gallery に追加することはできません。独自のワークフローを再利用するには、ノートブックを Version として保存して Pipeline として公開するか、そのセルを別のノートブックにコピーします。

## サンプルを実行して調整する\{#run-and-adapt-the-example}

サンプルは、本番環境に対応したジョブではなく、出発点として扱ってください。

- サンプルの入力パス、コレクション名、クラスター ID、モデル ID を、プロジェクトの値に置き換えます。
- ノートブックがファイル、コレクション、その他のリソースを作成または上書きするかどうかを確認します。初回実行時はテストプロジェクトを使用することをお勧めします。
- 認証情報はノートブックセルではなく Secrets に保管します。パーソナルキーを先に作成する必要がある場合は、[API キーの管理](./manage-api-keys) を参照してください。
- ワークフローを繰り返す場合は、後で Version として保存し、Pipeline として公開します。Versions、Pipelines、Schedules、Runs の関係については、[主要な概念](./zilliz-studio-key-concepts) を参照してください。

## 次のステップ\{#whats-next}

- **ガイド付きサンプルを実行します。** 完全な画像カタログのウォークスルーについては、[クイックスタート: Zilliz Studio を探索する](./quick-start-to-zilliz-studio) に従ってください。
- **ストレージを設定します。** サンプルがファイルの読み取りまたは書き込みを行う場合は、[ボリューム内のファイルを管理する](./managed-volume) 方法を確認してください。
- **ワークフローを自動化します。** ノートブックが安定したら、保存した Version を Pipeline として公開し、その実行を確認します。
