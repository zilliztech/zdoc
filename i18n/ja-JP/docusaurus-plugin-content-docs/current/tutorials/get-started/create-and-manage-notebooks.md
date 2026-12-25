---
title: "ノートブックの作成と管理 | Cloud"
slug: /create-and-manage-notebooks
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "プロジェクトとリージョン内で Zilliz Studio ノートブックを作成、整理、クローン、名前変更、削除します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-create-and-manage-notebooks
sidebar_label: "ノートブックの作成と管理"
sidebar_position: 5
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/create-and-manage-notebooks/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# ノートブックの作成と管理

ノートブックは、スクリプトセル、出力、ノートブックのバージョンを 1 か所に保持するプロジェクトリソースです。データを探索したり、ワークフローをテストしたり、後で再利用できるセルを準備したりする場合は、ノートブックを作成します。空のノートブックではなく、厳選されたサンプルから始める場合は、[Explore the Gallery](./zilliz-studio-gallery) を参照してください。

## 事前準備\{#before-you-start}

次のものが必要です。

- ノートブックを作成するプロジェクトとリージョンがあること。[プロジェクトの管理](./manage-projects) と [クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。
- 組織内の個人用キーがあること。ノートブックはこのキーを使用して、リージョンごとに API を呼び出します。作成方法については、[API キーの管理](./manage-api-keys) を参照してください。
- ノートブックを作成、名前変更、移動、クローン、または削除する場合は、プロジェクトへの書き込みアクセス権があること。読み取り専用アクセス権がある場合は、ノートブックを開き、その実行とバージョンを表示できます。
- ノートブックで使用するクラスター、Spark、Ray、モデルエンドポイント、ボリュームなどのサービスがあること。利用可能状況の詳細については、[Zilliz Studio とは？](./what-is-zilliz-studio) を参照してください。

**Notebooks** ページには、ノートブックを管理するためのコントロールがあります。

![Create Notebook ボタン、検索ボックス、メンバーフィルター、New Folder ボタン、Spark and Ray Access、Variables & Secrets が表示された Notebooks ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/7179c9129db840d95274995fce9acb2e5e3d1307cf81baa100cdffc4e17503b3.png)

- **[Create Notebook](#create-a-notebook)** は、空のノートブックを作成します。
- **[Search by name](#find-and-open-a-notebook)** は、リストをフィルターします。
- **[All members](#find-and-open-a-notebook)** は、作成者でリストをフィルターします。
- **[New Folder](#organize-notebooks-with-folders)** は、フォルダーを作成します。
- **[Spark and Ray Access](#spark-and-ray-access)** は、サービスアクセス設定を開きます。
- **[Variables & Secrets](#variables-and-secrets)** は、ノートブックの変数とシークレットを開きます。

## ノートブックを作成する\{#create-a-notebook}

<Procedures>

1. Zilliz Studio で **Notebooks** を開き、作業するプロジェクトを選択します。

1. **Create Notebook** を選択します。

1. ノートブック名を入力します。名前には 3–64 文字の小文字、数字、アンダースコアを使用でき、先頭は英字である必要があります。

1. リージョンと作成先フォルダーを確認します。フォルダーから **Create Notebook** を開いた場合、Zilliz Studio はそのフォルダーをデフォルトで選択します。全リージョン表示では、続行する前にリージョンを選択します。

1. **Create Notebook** を選択します。Zilliz Studio は空の Python セルを含むノートブックを作成し、エディターで開きます。

</Procedures>

ノートブックのコンピュートは自動的に開始されます。セルを実行する前に、コンピュートのステータスが **Running** になるまで待ちます。後でコードを確認するには、[主要概念](./zilliz-studio-key-concepts) ページを使用して、ドラフトとバージョンがどのように関連するかを理解してください。

## フォルダーでノートブックを整理する\{#organize-notebooks-with-folders}

フォルダーを使用すると、チーム、ワークフロー、環境、プロジェクトの段階ごとにノートブックをグループ化できます。新しいノートブックは、プロジェクトルート（`/`）またはフォルダー内に配置できます。

| 操作 | 動作 |
| --- | --- |
| **New Folder** / **New Subfolder** | 現在の場所にフォルダーを作成します。 |
| **Move Notebook** / **Move Folder** | 1つ以上の項目を移動先フォルダーに移動します。 |
| **Rename Folder** | フォルダーの名前を変更し、そのフォルダー内のノートブックとサブフォルダーのパスを更新します。 |
| **Delete Folder** | フォルダーを削除します。空でないフォルダーを削除すると、そのサブフォルダーとノートブックも削除されます。 |

フォルダー名には 1–128 文字を使用でき、`/` または `\` を含めることはできません。フォルダーの名前を変更すると、Zilliz Studio はそのフォルダー内のノートブックとサブフォルダーのパスを更新します。ノートブックまたはフォルダーを別のフォルダーにドラッグして移動することもできます。

<Admonition type="warning" title="Check pipelines before deleting a folder">

空のフォルダー、またはどのノートブックもパイプラインから参照されていない空でないフォルダーを削除できます。空でないフォルダーを削除すると、そのサブフォルダーとノートブックも削除されます。フォルダー内のいずれかのノートブックがパイプラインから参照されている場合、それらのパイプラインを削除または更新するまで、Zilliz Studio は削除をブロックします。スケジュールを一時停止しても、参照は解除されません。

</Admonition>

## ノートブックを検索して開く\{#find-and-open-a-notebook}

**Notebooks** ページで検索ボックスを使用して名前でノートブックを検索するか、作成者、最終実行、最終変更時刻でフィルターします。ノートブックを選択すると、エディターで開きます。

ページにすべてのリージョンのノートブックが表示されている場合は、リージョンを選択してフォルダーを参照し、整理します。

## Spark と Ray へのアクセス\{#spark-and-ray-access}

ノートブックは Spark と Ray 上でセルを実行できます。これらのサービスを使用するには、組織に Spark と Ray へのアクセス権が必要です。**Spark and Ray Access** を選択して、アクセスダイアログを開きます。

- 組織にアクセス権がある場合、ダイアログでアクセス権があることが確認されます。
- アクセス権がない場合、ダイアログには、アクセスを妨げているものと、支払い方法の追加、エンタープライズ検証の完了、アクセスリクエストの送信など、次に実行できる操作が表示されます。

アクセスリクエストは、組織内のすべてのプロジェクトに対する Spark と Ray を対象とします。プロジェクトの権限は引き続き適用されます。リクエストが審査中である間、ダイアログにはそのステータスが表示されます。組織でセルフサービスを利用できない場合は、サポートにお問い合わせください。

## 変数とシークレット\{#variables-and-secrets}

**Variables & Secrets** を選択して、選択したリージョンのプロジェクトスコープの変数と暗号化されたシークレットを管理します。ノートブックはランタイムでこれらを読み取ります。

| 項目 | 動作 |
| --- | --- |
| **Variables** | 平文で保存され、プロジェクトとリージョン内のすべてのノートブックの `os.environ` に挿入されます。ホスト URL やデフォルトのテーブル名など、機密性のない設定に使用します。 |
| **Secrets** | 保存時に暗号化され、保存後は表示できません。シークレットをノートブックにバインドし、`zilliz.secrets.get("NAME")` で読み取ります。値は出力から自動的に秘匿されます。 |

変数名には英字、数字、アンダースコアを使用でき、`ZILLIZ_`、`PYTHON`、`AWS_`、または `PATH` などのシステム名で始めることはできません。シークレットの作成、ローテーション、削除には、プロジェクトロールの Secret 権限が必要です。

<Admonition type="warning" title="Keep credentials out of Variables">

Variables は平文で保存されます。パスワードや API キーは絶対に Variables に保存しないでください。機密性の高い認証情報は Secrets に保存して、暗号化され、出力から秘匿されるようにしてください。

</Admonition>

## ノートブックの名前変更、クローン、削除\{#rename-clone-or-delete-a-notebook}

ノートブックの **Actions** メニューを使用して、名前変更、クローン、移動、削除を行います。

![Clone Notebook、Rename Notebook、Delete Notebook が表示されたノートブックの Actions メニュー](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9a7d61f339c68c45b788f5b92e3c66f476866d0f4e116f38b0c2a42c084c7b96.png)

| 操作 | 動作 |
| --- | --- |
| **Rename Notebook** | ノートブックの名前を変更します。スケジュールと実行履歴は引き続き機能します。 |
| **Clone Notebook** | ノートブックの独立したコピーを作成します。 |
| **Delete Notebook** | Notebooks リストからノートブックを削除します。 |

Zilliz Studio は、`analysis_copy` などのクローン名を提案します。クローンはノートブックのセルとデフォルトのコンピュートまたは環境設定をコピーしますが、実行履歴、保存済みバージョン、スケジュール、シークレットのバインド、AI チャットは新規の状態で開始します。元のノートブックに影響を与えずに変更をテストする場合は、クローンを使用します。

<Admonition type="warning" title="A pipeline can block deletion">

パイプラインがノートブックを参照している間は、ノートブックを削除できません。先にそれらのパイプラインを削除してください。スケジュールを一時停止しても、参照は解除されません。

</Admonition>

## 次のステップ\{#next-steps}

- **サンプルから開始する。** 実行可能なワークフローを確認するには、[Explore the Gallery](./zilliz-studio-gallery) を参照してください。
- **ライフサイクルを理解する。** ドラフト、バージョン、パイプライン、スケジュール、実行がどのように関連するかについては、[主要概念](./zilliz-studio-key-concepts) を参照してください。
- **コードを追加して実行する。** ノートブックエディターを使用して、個々のセルまたはノートブック全体を実行してください。
