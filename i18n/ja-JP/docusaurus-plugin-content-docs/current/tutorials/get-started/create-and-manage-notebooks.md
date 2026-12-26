---
title: "ノートブックの作成と管理 | Cloud"
slug: /create-and-manage-notebooks
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "プロジェクトおよびリージョン内で Zilliz Studio のノートブックを作成、整理、複製、名前変更、削除します。 | Cloud"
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

ノートブックは、スクリプトセル、出力、ノートブックのバージョンを 1 か所に保持するプロジェクトリソースです。データを探索したり、ワークフローをテストしたり、後で再利用できるセルを準備したりする場合は、ノートブックを作成します。空のノートブックではなく、厳選された例から開始する場合は、[ギャラリー](./zilliz-studio-gallery) を参照してください。

## 事前準備\{#before-you-start}

以下を満たしていることを確認してください。

- ノートブックを作成するプロジェクトとリージョンがあること。[プロジェクトの管理](./manage-projects) および [クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。
- 組織内に個人キーがあること。ノートブックは、このキーを使用して各リージョンの API を呼び出します。作成するには、[API キーの管理](./manage-api-keys) を参照してください。
- ノートブックを作成、名前変更、移動、複製、削除する場合は、プロジェクトへの書き込みアクセス権があること。読み取り専用アクセスの場合は、ノートブックを開いて実行とバージョンを表示できます。
- ノートブックで使用するサービスがあること。たとえば、クラスター、Spark、Ray、モデルエンドポイント、ボリュームなどです。利用可能なサービスの詳細については、[Zilliz Studio とは](./what-is-zilliz-studio) を参照してください。

**Notebooks** ページには、ノートブックの管理に使用するコントロールが含まれています。

![**Create Notebook** ボタン、検索ボックス、メンバーフィルター、**New Folder** ボタン、**Spark and Ray Access**、**Variables & Secrets** がラベル表示された **Notebooks** ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/7179c9129db840d95274995fce9acb2e5e3d1307cf81baa100cdffc4e17503b3.png)

- **[Create Notebook](#create-a-notebook)** は、空のノートブックを作成します。
- **[Search by name](#find-and-open-a-notebook)** は、リストを絞り込むための検索ボックスです。
- **[All members](#find-and-open-a-notebook)** は、作成者でリストを絞り込みます。
- **[New Folder](#organize-notebooks-with-folders)** は、フォルダーを作成します。
- **[Spark and Ray Access](#spark-and-ray-access)** は、サービスのアクセス設定を開きます。
- **[Variables & Secrets](#variables-and-secrets)** は、ノートブックの変数とシークレットを開きます。

## ノートブックを作成する\{#create-a-notebook}

<Procedures>

1. Zilliz Studio で **Notebooks** を開き、作業するプロジェクトを選択します。

1. **Create Notebook** を選択します。

1. ノートブック名を入力します。名前には 3–64 文字の小文字、数字、アンダースコアを使用し、先頭は小文字の英字である必要があります。

1. リージョンと保存先フォルダーを確認します。フォルダーから **Create Notebook** を開いた場合、Zilliz Studio はそのフォルダーをデフォルトで選択します。全リージョン表示では、続行する前にリージョンを選択します。

1. **Create Notebook** を選択します。Zilliz Studio で、空の Python セルを含むノートブックが作成され、エディターで開きます。

</Procedures>

ノートブックのコンピュートは自動的に起動します。セルを実行する前に、コンピュートのステータスが **Running** になるまで待機してください。後でコードを確認する際は、ドラフトと Versions の関係を理解するために [主要概念](./zilliz-studio-key-concepts) ページを参照してください。

## フォルダーでノートブックを整理する\{#organize-notebooks-with-folders}

フォルダーを使用すると、チーム、ワークフロー、環境、プロジェクトの段階ごとにノートブックをグループ化できます。新しいノートブックは、プロジェクトのルート（`/`）またはフォルダーに保存できます。

| 操作 | 実行内容 |
| --- | --- |
| **New Folder** / **New Subfolder** | 現在の場所にフォルダーを作成します。 |
| **Move Notebook** / **Move Folder** | 1つ以上のアイテムを保存先フォルダーに移動します。 |
| **Rename Folder** | フォルダーの名前を変更し、そのフォルダー内のノートブックとサブフォルダーのパスを更新します。 |
| **Delete Folder** | フォルダーを削除します。空でないフォルダーを削除すると、そのサブフォルダーとノートブックも削除されます。 |

フォルダー名は 1–128 文字で、`/` または `\` を含めることはできません。フォルダーの名前を変更すると、Zilliz Studio はそのフォルダー内のノートブックとサブフォルダーのパスを更新します。ノートブックまたはフォルダーを別のフォルダーにドラッグして移動することもできます。

<Admonition type="warning" title="Check pipelines before deleting a folder">

空のフォルダーは削除できます。空でないフォルダーも、フォルダー内のどのノートブックも Pipeline から参照されていない場合は削除できます。空でないフォルダーを削除すると、そのサブフォルダーとノートブックも削除されます。フォルダー内のいずれかのノートブックが Pipeline から参照されている場合、それらの Pipeline を削除または更新するまで、Zilliz Studio は削除をブロックします。Schedule を一時停止しても、参照は解除されません。

</Admonition>

## ノートブックを検索して開く\{#find-and-open-a-notebook}

**Notebooks** ページで、検索ボックスを使用して名前でノートブックを検索するか、作成者、最終実行日時、最終更新日時で絞り込みます。ノートブックを選択すると、エディターで開きます。

ページにすべてのリージョンのノートブックが表示される場合は、リージョンを選択してフォルダーを閲覧および整理します。

## Spark と Ray へのアクセス\{#spark-and-ray-access}

ノートブックは Spark と Ray でセルを実行できます。これらのサービスを使用するには、組織に Spark と Ray へのアクセス権が必要です。**Spark and Ray Access** を選択してアクセスダイアログを開きます。

- 組織にアクセス権がある場合、ダイアログにその旨が表示されます。
- ない場合、ダイアログにアクセスをブロックしている内容と次の手順（支払い方法の追加、エンタープライズ認証の完了、アクセスリクエストの送信など）が表示されます。

アクセスリクエストは、組織内のすべてのプロジェクトの Spark と Ray を対象とします。プロジェクトの権限は引き続き適用されます。リクエストの審査中、ダイアログにはそのステータスが表示されます。組織でセルフサービスを利用できない場合は、サポートにお問い合わせください。

## 変数とシークレット\{#variables-and-secrets}

選択したリージョンのプロジェクト単位の変数と暗号化されたシークレットを管理するには、**Variables & Secrets** を選択します。ノートブックは実行時にこれらを読み取ります。

| 項目 | 実行内容 |
| --- | --- |
| **Variables** | 平文で保存され、プロジェクトとリージョン内のすべてのノートブックの `os.environ` に挿入されます。ホスト URL やデフォルトのテーブル名など、機密性の低い設定に使用します。 |
| **Secrets** | 保管時に暗号化され、保存後は表示できません。シークレットをノートブックにバインドし、`zilliz.secrets.get("NAME")` で読み取ります。値は出力から自動的にマスクされます。 |

変数名には英字、数字、アンダースコアを使用し、`ZILLIZ_`、`PYTHON`、`AWS_`、または `PATH` などのシステム名で始めることはできません。シークレットの作成、ローテーション、削除には、プロジェクトロールの Secret 権限が必要です。

<Admonition type="warning" title="Keep credentials out of Variables">

Variables は平文で保存されます。パスワードや API キーを Variables に保存しないでください。機密性の高い認証情報は、暗号化され、出力からマスクされるように Secrets に保存してください。

</Admonition>

## ノートブックの名前変更、複製、削除\{#rename-clone-or-delete-a-notebook}

**Actions** メニューを使用して、ノートブックの名前変更、複製、移動、削除を行います。

![**Clone Notebook**、**Rename Notebook**、**Delete Notebook** がラベル表示されたノートブックの **Actions** メニュー](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9a7d61f339c68c45b788f5b92e3c66f476866d0f4e116f38b0c2a42c084c7b96.png)

| 操作 | 実行内容 |
| --- | --- |
| **Rename Notebook** | ノートブック名を変更します。Schedules と実行履歴は引き続き機能します。 |
| **Clone Notebook** | ノートブックの独立したコピーを作成します。 |
| **Delete Notebook** | ノートブックを **Notebooks** リストから削除します。 |

Zilliz Studio は、`analysis_copy` など、複製の名前を提案します。複製にはノートブックのセルとデフォルトのコンピュートまたは環境設定がコピーされますが、実行履歴、保存済みの Versions、Schedules、シークレットバインディング、AI チャットは新規に開始されます。元のノートブックに影響を与えずに変更をテストする場合は、複製を使用します。

<Admonition type="warning" title="A pipeline can block deletion">

Pipeline がノートブックを参照している間は、そのノートブックを削除できません。先にそれらの Pipeline を削除してください。Schedule を一時停止しても、参照は解除されません。

</Admonition>

## 次の手順\{#next-steps}

- **例から開始します。** 実行可能なワークフローを見つけるには、[ギャラリー](./zilliz-studio-gallery) を参照してください。
- **ライフサイクルを理解します。** ドラフト、Versions、Pipelines、Schedules、Runs の関係については、[主要概念](./zilliz-studio-key-concepts) を参照してください。
- **コードを追加して実行します。** ノートブックエディターを使用して、個々のセルまたはノートブック全体を実行します。
