---
title: "Notebook の作成と管理 | Cloud"
slug: /create-and-manage-notebooks
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "プロジェクトおよびリージョン内で Zilliz Studio の Notebook を作成、整理、複製、名前変更、削除します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-create-and-manage-notebooks
sidebar_label: "Notebook の作成と管理"
sidebar_position: 5
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/create-and-manage-notebooks/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Notebook の作成と管理

Notebook は、スクリプトセル、出力、Notebook バージョンを 1 か所にまとめるプロジェクトリソースです。データを探索する場合、ワークフローをテストする場合、または後で再利用できるセルを準備する場合に Notebook を作成します。空白の Notebook ではなく、厳選された例から開始するには、[ギャラリーを探索する](./zilliz-studio-gallery) を参照してください。

## 事前準備\{#before-you-start}

以下を満たしていることを確認してください。

- Notebook を作成するプロジェクトとリージョンがあること。詳細については、[プロジェクトの管理](./manage-projects) および [クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。
- 組織にパーソナルキーがあること。Notebook は、このキーを使用して各リージョンの API を呼び出します。作成方法については、[API キーの管理](./manage-api-keys) を参照してください。
- Notebook を作成、名前変更、移動、複製、削除する場合は、プロジェクトへの書き込み権限があること。読み取り専用アクセスの場合は、Notebook を開いて実行とバージョンを表示できます。
- Notebook で使用する、クラスター、Spark、Ray、モデルエンドポイント、ボリュームなどのサービスが利用可能であること。利用可否の詳細については、[Zilliz Studio とは](./what-is-zilliz-studio) を参照してください。

**Notebooks** ページには、Notebook の管理に使用するコントロールが表示されます。

![Create Notebook ボタン、検索ボックス、メンバーフィルター、New Folder ボタン、Spark and Ray Access、Variables & Secrets が表示された Notebooks ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/7179c9129db840d95274995fce9acb2e5e3d1307cf81baa100cdffc4e17503b3.png)

- **[Create Notebook](#create-a-notebook)** は、空白の Notebook を作成します。
- **[Search by name](#find-and-open-a-notebook)** は、リストをフィルタリングします。
- **[All members](#find-and-open-a-notebook)** は、作成者別にリストをフィルタリングします。
- **[New Folder](#organize-notebooks-with-folders)** は、フォルダーを作成します。
- **[Spark and Ray Access](#spark-and-ray-access)** は、サービスのアクセス設定を開きます。
- **[Variables & Secrets](#variables-and-secrets)** は、Notebook の変数とシークレットを開きます。

## Notebook を作成する\{#create-a-notebook}

<Procedures>

1. Zilliz Studio で **Notebooks** を開き、作業するプロジェクトを選択します。

1. **Create Notebook** をクリックします。

1. Notebook 名を入力します。名前は 3–64 文字の小文字、数字、アンダースコアを使用し、先頭は文字で始める必要があります。

1. リージョンと保存先フォルダーを確認します。フォルダーから **Create Notebook** を開いた場合、Zilliz Studio は既定でそのフォルダーを選択します。全リージョン表示では、続行する前にリージョンを選択してください。

1. **Create Notebook** をクリックします。Zilliz Studio は、空の Python セルを含む Notebook を作成し、エディターで開きます。

</Procedures>

Notebook のコンピュートは自動的に開始されます。セルを実行する前に、コンピュートのステータスが **Running** になるまで待機してください。後でコードを確認するには、[主要概念](./zilliz-studio-key-concepts) ページを使用して、ドラフトと Versions の関係を理解してください。

## フォルダーで Notebook を整理する\{#organize-notebooks-with-folders}

フォルダーを使用すると、チーム、ワークフロー、環境、プロジェクトの段階に基づいて Notebook をグループ化できます。新しい Notebook は、プロジェクトのルート（`/`）またはフォルダー内に配置できます。

| 操作 | 説明 |
| --- | --- |
| **New Folder** / **New Subfolder** | 現在の場所にフォルダーを作成します。 |
| **Move Notebook** / **Move Folder** | 1つ以上の項目を移動先フォルダーに移動します。 |
| **Rename Folder** | フォルダーの名前を変更し、そのフォルダー内の Notebook とサブフォルダーのパスを更新します。 |
| **Delete Folder** | フォルダーを削除します。空でないフォルダーを削除すると、そのサブフォルダーと Notebook も削除されます。 |

フォルダー名は 1–128 文字で、`/` または `\` を含めることはできません。フォルダーの名前を変更すると、Zilliz Studio はそのフォルダー内の Notebook とサブフォルダーのパスを更新します。Notebook またはフォルダーを別のフォルダーにドラッグして移動することもできます。

<Admonition type="warning" title="Check pipelines before deleting a folder">

空のフォルダー、または Pipeline から参照されている Notebook が含まれていない空でないフォルダーは削除できます。空でないフォルダーを削除すると、そのサブフォルダーと Notebook も削除されます。フォルダー内のいずれかの Notebook が Pipeline から参照されている場合、Zilliz Studio はそれらの Pipeline を削除または更新するまで削除をブロックします。Schedule を一時停止しても参照は解除されません。

</Admonition>

## Notebook を検索して開く\{#find-and-open-a-notebook}

**Notebooks** ページで、検索ボックスを使用して名前で Notebook を検索するか、作成者、最終実行時、最終変更時刻でフィルタリングします。Notebook を選択してエディターで開きます。

ページに全リージョンの Notebook が表示される場合は、リージョンを選択してフォルダーを参照および整理します。

## Spark および Ray へのアクセス\{#spark-and-ray-access}

Notebook は、Spark と Ray 上でセルを実行できます。これらのサービスを使用するには、組織に Spark および Ray へのアクセス権が必要です。**Spark and Ray Access** を選択してアクセスダイアログを開きます。

- 組織にアクセス権がある場合、ダイアログにその旨が表示されます。
- ない場合、ダイアログにアクセスを妨げる要因と、支払い方法の追加、エンタープライズ認証の完了、アクセス要求の送信など、次に行うべき操作が表示されます。

アクセス要求は、組織内のすべてのプロジェクトについて Spark と Ray を対象とします。プロジェクトの権限は引き続き適用されます。要求の審査中、ダイアログにそのステータスが表示されます。組織でセルフサービスが利用できない場合は、サポートにお問い合わせください。

## 変数とシークレット\{#variables-and-secrets}

**Variables & Secrets** を選択して、選択したリージョンのプロジェクトスコープの変数と暗号化されたシークレットを管理します。Notebook は実行時にこれらを読み取ります。

| 項目 | 説明 |
| --- | --- |
| **Variables** | 平文で保存され、プロジェクトおよびリージョン内のすべての Notebook の `os.environ` に注入されます。ホスト URL や既定のテーブル名など、機密性のない設定に使用します。 |
| **Secrets** | データは暗号化して保存され、保存後は表示できません。シークレットを Notebook にバインドし、`zilliz.secrets.get("NAME")` を使用して読み取ります。値は出力から自動的に秘匿されます。 |

変数名には英字、数字、アンダースコアを使用でき、`ZILLIZ_`、`PYTHON`、`AWS_`、または `PATH` などのシステム名で始めることはできません。シークレットの作成、ローテーション、削除には、プロジェクトロールの Secret 権限が必要です。

<Admonition type="warning" title="Keep credentials out of Variables">

Variables は平文で保存されます。パスワードや API キーを Variables に保存しないでください。機密性の高い認証情報は Secrets に保存し、暗号化および出力からの秘匿が行われるようにしてください。

</Admonition>

## Notebook の名前変更、複製、削除\{#rename-clone-or-delete-a-notebook}

Notebook の **Actions** メニューを使用して、名前変更、複製、移動、削除を行います。

![Clone Notebook、Rename Notebook、Delete Notebook が表示された Notebook の Actions メニュー](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9a7d61f339c68c45b788f5b92e3c66f476866d0f4e116f38b0c2a42c084c7b96.png)

| 操作 | 説明 |
| --- | --- |
| **Rename Notebook** | Notebook の名前を変更します。Schedules と実行履歴は引き続き機能します。 |
| **Clone Notebook** | Notebook の独立したコピーを作成します。 |
| **Delete Notebook** | Notebooks リストから Notebook を削除します。 |

Zilliz Studio は、`analysis_copy` などの複製名を提案します。複製は Notebook のセルと既定のコンピュートまたは環境設定をコピーしますが、実行履歴、保存済み Versions、Schedules、シークレットのバインド、AI チャットは新規として開始されます。元の Notebook に影響を与えずに変更をテストする場合は、複製を使用します。

<Admonition type="warning" title="A pipeline can block deletion">

Pipeline が Notebook を参照している間は、その Notebook を削除できません。それらの Pipeline を先に削除してください。Schedule を一時停止しても参照は解除されません。

</Admonition>

## 次のステップ\{#next-steps}

- **例から開始する。** 実行可能なワークフローを見つけるには、[ギャラリーを探索する](./zilliz-studio-gallery) を参照してください。
- **ライフサイクルを理解する。** ドラフト、Versions、Pipelines、Schedules、Runs の関係については、[主要概念](./zilliz-studio-key-concepts) を参照してください。
- **コードを追加して実行する。** Notebook エディターを使用して、個々のセルまたは Notebook 全体を実行します。
