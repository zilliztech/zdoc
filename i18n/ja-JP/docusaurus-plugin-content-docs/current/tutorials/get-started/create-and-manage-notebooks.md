---
title: "ノートブックの作成と管理 | Cloud"
slug: /create-and-manage-notebooks
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "プロジェクトとリージョン内で Zilliz Studio のノートブックを作成、整理、クローン、名前変更、削除します。 | Cloud"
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

ノートブックは、スクリプトセル、出力、ノートブックバージョンを 1 か所に保持するプロジェクトリソースです。データを探索する場合、ワークフローをテストする場合、または後で再利用できるセルを準備する場合に、ノートブックを作成します。空のノートブックではなく厳選された例から始めるには、[ギャラリーを探索](./zilliz-studio-gallery) を参照してください。

## 事前準備\{#before-you-start}

以下が必要です。

- ノートブックを作成するプロジェクトとリージョンがあること。[プロジェクトの管理](./manage-projects) および [クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。
- 組織内に個人用キーがあること。ノートブックは、このキーを使用して各リージョンの API を呼び出します。作成方法については、[API キーの管理](./manage-api-keys) を参照してください。
- ノートブックを作成、名前変更、移動、クローン、または削除する場合は、プロジェクトへの書き込みアクセス権があること。読み取り専用アクセス権がある場合は、ノートブックを開き、その実行とバージョンを表示できます。
- ノートブックで使用するサービスがあること。たとえば、クラスター、Spark、Ray、モデルエンドポイント、ボリュームなどです。利用可否の詳細については、[Zilliz Studio とは？](./what-is-zilliz-studio) を参照してください。

**Notebooks** ページには、ノートブックを管理するためのコントロールがあります。

![Create Notebook ボタン、検索ボックス、メンバーフィルター、New Folder ボタン、Spark and Ray Access、Variables & Secrets の各項目が表示された Notebooks ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/7179c9129db840d95274995fce9acb2e5e3d1307cf81baa100cdffc4e17503b3.png)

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

1. ノートブック名を入力します。名前には 3～64 文字の小文字英字、数字、アンダースコアを使用でき、先頭は英字である必要があります。

1. リージョンと保存先フォルダーを確認します。フォルダーから **Create Notebook** を開いた場合、Zilliz Studio はそのフォルダーをデフォルトで選択します。全リージョン表示では、続行する前にリージョンを選択します。

1. **Create Notebook** を選択します。Zilliz Studio は、空の Python セルを含むノートブックを作成し、エディターで開きます。

</Procedures>

ノートブックのコンピュートは自動的に開始されます。セルを実行する前に、コンピュートのステータスが **Running** になるまで待ちます。後でコードを確認するには、ドラフトとバージョンの関係を理解するために [主要概念](./zilliz-studio-key-concepts) ページを使用します。

## フォルダーでノートブックを整理する\{#organize-notebooks-with-folders}

フォルダーを使用すると、チーム、ワークフロー、環境、またはプロジェクトの段階ごとにノートブックをグループ化できます。新しいノートブックは、プロジェクトのルート（`/`）またはフォルダー内に配置できます。

| 操作 | 動作 |
| --- | --- |
| **New Folder** / **New Subfolder** | 現在の場所にフォルダーを作成します。 |
| **Move Notebook** / **Move Folder** | 1つ以上の項目を移動先フォルダーに移動します。 |
| **Rename Folder** | フォルダーの名前を変更し、そのフォルダー内のノートブックとサブフォルダーのパスを更新します。 |
| **Delete Folder** | フォルダーを削除します。空でないフォルダーを削除すると、そのサブフォルダーとノートブックも削除されます。 |

フォルダー名は 1～128 文字で、`/` または `\` を含めることはできません。フォルダーの名前を変更すると、Zilliz Studio はそのフォルダー内のノートブックとサブフォルダーのパスを更新します。ノートブックまたはフォルダーを別のフォルダーにドラッグして移動することもできます。

<Admonition type="warning" title="Check pipelines before deleting a folder">

空のフォルダー、またはフォルダー内のどのノートブックもパイプラインから参照されていない場合は、空でないフォルダーを削除できます。空でないフォルダーを削除すると、そのサブフォルダーとノートブックも削除されます。フォルダー内のいずれかのノートブックがパイプラインから参照されている場合、Zilliz Studio は、それらのパイプラインを削除または更新するまで削除をブロックします。スケジュールを一時停止しても参照は解除されません。

</Admonition>

## ノートブックを検索して開く\{#find-and-open-a-notebook}

**Notebooks** ページで、検索ボックスを使用してノートブックを名前で検索するか、作成者、最終実行日時、最終更新日時でフィルターします。ノートブックを選択すると、エディターで開きます。

ページにすべてのリージョンのノートブックが表示されている場合は、リージョンを選択して、フォルダーを参照および整理します。

## Spark と Ray へのアクセス\{#spark-and-ray-access}

ノートブックは、Spark と Ray でセルを実行できます。これらのサービスを使用するには、組織に Spark と Ray へのアクセス権が必要です。**Spark and Ray Access** を選択して、アクセスダイアログを開きます。

- 組織にアクセス権がある場合、ダイアログにそのことが表示されます。
- アクセス権がない場合、ダイアログには、アクセスを妨げている要因と、支払い方法の追加、エンタープライズ検証の完了、アクセスリクエストの送信など、次に実行する操作が表示されます。

アクセスリクエストは、組織内のすべてのプロジェクトに対して Spark と Ray を対象とします。プロジェクトの権限は引き続き適用されます。リクエストの審査中は、ダイアログにそのステータスが表示されます。組織でセルフサービスを利用できない場合は、サポートにお問い合わせください。

## 変数とシークレット\{#variables-and-secrets}

**Variables & Secrets** を選択して、選択したリージョンでプロジェクトにスコープされた変数と暗号化されたシークレットを管理します。ノートブックは実行時にそれらを読み取ります。

| 項目 | 動作 |
| --- | --- |
| **Variables** | 平文で保存され、プロジェクトとリージョン内のすべてのノートブックの `os.environ` に注入されます。ホスト URL やデフォルトのテーブル名など、機密性のない設定に使用します。 |
| **Secrets** | 保存時に暗号化され、保存後に表示することはできません。シークレットをノートブックにバインドし、`zilliz.secrets.get("NAME")` で読み取ります。値は出力から自動的にマスクされます。 |

変数名には英字、数字、アンダースコアを使用でき、`ZILLIZ_`、`PYTHON`、`AWS_`、または `PATH` などのシステム名で始めることはできません。シークレットの作成、ローテーション、削除には、プロジェクトロールの Secret 権限が必要です。

<Admonition type="warning" title="Keep credentials out of Variables">

変数は平文で保存されます。パスワードや API キーを変数に保存しないでください。機密性の高い認証情報は、暗号化されて出力からマスクされるようにシークレットに保存してください。

</Admonition>

## ノートブックの名前変更、クローン、削除\{#rename-clone-or-delete-a-notebook}

ノートブックの **Actions** メニューを使用して、名前の変更、クローン、移動、削除を行います。

![Clone Notebook、Rename Notebook、Delete Notebook が表示されたノートブックの Actions メニュー](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9a7d61f339c68c45b788f5b92e3c66f476866d0f4e116f38b0c2a42c084c7b96.png)

| 操作 | 動作 |
| --- | --- |
| **Rename Notebook** | ノートブックの名前を変更します。スケジュールと実行履歴は引き続き機能します。 |
| **Clone Notebook** | ノートブックの独立したコピーを作成します。 |
| **Delete Notebook** | Notebooks 一覧からノートブックを削除します。 |

Zilliz Studio は、`analysis_copy` など、クローン用の名前を提案します。クローンはノートブックのセルとデフォルトのコンピュート設定または環境設定をコピーしますが、実行履歴、保存済みバージョン、スケジュール、シークレットのバインド、AI チャットは新規状態で開始します。元のノートブックに影響を与えずに変更をテストする場合は、クローンを使用してください。

<Admonition type="warning" title="A pipeline can block deletion">

ノートブックがパイプラインから参照されている間は、そのノートブックを削除できません。先にそれらのパイプラインを削除してください。スケジュールを一時停止しても参照は解除されません。

</Admonition>

## 次のステップ\{#next-steps}

- **例から始めます。** 実行可能なワークフローを見つけるには、[ギャラリーを探索](./zilliz-studio-gallery) を参照してください。
- **ライフサイクルを理解します。** ドラフト、バージョン、パイプライン、スケジュール、実行がどのように関連するかについては、[主要概念](./zilliz-studio-key-concepts) を参照してください。
- **コードを追加して実行します。** ノートブックエディターを使用して、個々のセルまたはノートブック全体を実行します。
