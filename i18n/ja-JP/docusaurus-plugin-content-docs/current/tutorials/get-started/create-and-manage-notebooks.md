---
title: "Notebook の作成と管理 | Cloud"
slug: /create-and-manage-notebooks
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "プロジェクトとリージョン内で Zilliz Studio の Notebook を作成、整理、複製、名前変更、削除できます。 | Cloud"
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

Notebook は、スクリプトセル、出力、Notebook のバージョンを 1 か所に保持するプロジェクトリソースです。データを探索する場合、ワークフローをテストする場合、または後で再利用できるセルを準備する場合は、Notebook を作成します。空の Notebook ではなく厳選された例から開始する場合は、[ギャラリーを探索する](./zilliz-studio-gallery) を参照してください。

## 事前準備\{#before-you-start}

以下が必要です。

- Notebook を作成するプロジェクトとリージョンがあること。[プロジェクトの管理](./manage-projects) および [クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。
- 組織内のパーソナルキーがあること。Notebook は、各リージョンの API を呼び出すためにこのキーを使用します。作成するには、[API キーの管理](./manage-api-keys) を参照してください。
- Notebook の作成、名前変更、移動、複製、削除を行う場合は、プロジェクトへの書き込み権限があること。読み取り専用アクセスの場合は、Notebook を開き、その実行とバージョンを表示できます。
- Notebook が使用するサービス（クラスター、Spark、Ray、モデルエンドポイント、ボリュームなど）があること。可用性の詳細については、[Zilliz Studio とは](./what-is-zilliz-studio) を参照してください。

**Notebooks** ページには、Notebook の管理に使用するコントロールが含まれています。

![Notebooks ページ。Create Notebook ボタン、検索ボックス、メンバーフィルター、New Folder ボタン、Spark and Ray Access、Variables & Secrets のラベルが表示されている](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/7179c9129db840d95274995fce9acb2e5e3d1307cf81baa100cdffc4e17503b3.png)

- **[Create Notebook](#create-a-notebook)** は、空の Notebook を作成します。
- **[Search by name](#find-and-open-a-notebook)** は、リストをフィルターします。
- **[All members](#find-and-open-a-notebook)** は、作成者でリストをフィルターします。
- **[New Folder](#organize-notebooks-with-folders)** は、フォルダーを作成します。
- **[Spark and Ray Access](#spark-and-ray-access)** は、サービスアクセス設定を開きます。
- **[Variables & Secrets](#variables-and-secrets)** は、Notebook の変数とシークレットを開きます。

## Notebook を作成する\{#create-a-notebook}

<Procedures>

1. Zilliz Studio で **Notebooks** を開き、作業するプロジェクトを選択します。

1. **Create Notebook** を選択します。

1. Notebook 名を入力します。名前には 3～64 文字の小文字英字、数字、アンダースコアを使用でき、先頭は英字である必要があります。

1. リージョンと保存先フォルダーを確認します。フォルダーから **Create Notebook** を開いた場合、Zilliz Studio はデフォルトでそのフォルダーを選択します。全リージョン表示では、続行する前にリージョンを選択します。

1. **Create Notebook** を選択します。Zilliz Studio は空の Python セルを含む Notebook を作成し、エディターで開きます。

</Procedures>

Notebook のコンピュートは自動的に開始されます。セルを実行する前に、コンピュートのステータスが **Running** になるまで待ちます。後でコードを確認するには、[主要な概念](./zilliz-studio-key-concepts) ページを参照して、ドラフトと Versions の関係を理解してください。

## フォルダーを使用して Notebook を整理する\{#organize-notebooks-with-folders}

フォルダーを使用すると、チーム、ワークフロー、環境、プロジェクトの段階ごとに Notebook をグループ化できます。新しい Notebook は、プロジェクトルート（`/`）またはフォルダー内に配置できます。

| 操作 | 内容 |
| --- | --- |
| **New Folder** / **New Subfolder** | 現在の場所にフォルダーを作成します。 |
| **Move Notebook** / **Move Folder** | 1つ以上の項目を移動先フォルダーに移動します。 |
| **Rename Folder** | フォルダーの名前を変更し、そのフォルダー内にある Notebook とサブフォルダーのパスを更新します。 |
| **Delete Folder** | フォルダーを削除します。空でないフォルダーを削除すると、そのサブフォルダーと Notebook も削除されます。 |

フォルダー名は 1～128 文字で、`/` または `\` を含めることはできません。フォルダーの名前を変更すると、Zilliz Studio はそのフォルダー内の Notebook とサブフォルダーのパスを更新します。Notebook またはフォルダーを別のフォルダーにドラッグして移動することもできます。

<Admonition type="warning" title="Check pipelines before deleting a folder">

空のフォルダー、またはフォルダー内のいずれの Notebook も Pipeline から参照されていない空でないフォルダーは削除できます。空でないフォルダーを削除すると、そのサブフォルダーと Notebook も削除されます。フォルダー内のいずれかの Notebook が Pipeline から参照されている場合、Zilliz Studio はそれらの Pipeline を削除または更新するまで削除をブロックします。Schedule を一時停止しても参照は削除されません。

</Admonition>

## Notebook を検索して開く\{#find-and-open-a-notebook}

**Notebooks** ページで、検索ボックスを使用して名前で Notebook を検索するか、作成者、最終実行日時、最終更新日時でフィルターします。Notebook を選択すると、エディターで開きます。

全リージョンの Notebook がページに表示されている場合は、リージョンを選択すると、フォルダーを参照して整理できます。

## Spark と Ray へのアクセス\{#spark-and-ray-access}

Notebook は Spark と Ray でセルを実行できます。これらのサービスを使用するには、組織に Spark と Ray へのアクセス権が必要です。**Spark and Ray Access** を選択すると、アクセスダイアログが開きます。

- 組織にアクセス権がある場合、ダイアログでそれが確認されます。
- ない場合は、支払い方法の追加、エンタープライズ検証の完了、アクセスリクエストの送信など、アクセスを妨げているものと次に行う操作がダイアログに表示されます。

アクセスリクエストは、組織内のすべてのプロジェクトにわたる Spark と Ray を対象とします。プロジェクトの権限は引き続き適用されます。リクエストの審査中は、ダイアログにそのステータスが表示されます。組織でセルフサービスを利用できない場合は、サポートにお問い合わせください。

## 変数とシークレット\{#variables-and-secrets}

**Variables & Secrets** を選択して、選択したリージョンのプロジェクトスコープの変数と暗号化されたシークレットを管理します。Notebook は実行時にこれらを読み取ります。

| 項目 | 内容 |
| --- | --- |
| **Variables** | プレーンテキストで保存され、プロジェクトとリージョン内のすべての Notebook の `os.environ` に注入されます。ホスト URL やデフォルトのテーブル名など、機密性のない設定に使用します。 |
| **Secrets** | 保存時に暗号化され、保存後に表示することはできません。シークレットを Notebook にバインドし、`zilliz.secrets.get("NAME")` で読み取ります。値は出力から自動的にマスクされます。 |

変数名には英字、数字、アンダースコアを使用でき、`ZILLIZ_`、`PYTHON`、`AWS_`、`PATH` などのシステム名で始めることはできません。シークレットの作成、ローテーション、削除には、プロジェクトロールの Secret 権限が必要です。

<Admonition type="warning" title="Keep credentials out of Variables">

Variables はプレーンテキストで保存されます。Variables にパスワードや API キーを保存しないでください。機密性の高い認証情報は Secrets に保存して、暗号化され出力からマスクされるようにしてください。

</Admonition>

## Notebook の名前変更、複製、削除\{#rename-clone-or-delete-a-notebook}

Notebook の **Actions** メニューを使用して、名前の変更、複製、移動、削除を行います。

![Notebook の Actions メニュー。Clone Notebook、Rename Notebook、Delete Notebook のラベルが表示されている](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9a7d61f339c68c45b788f5b92e3c66f476866d0f4e116f38b0c2a42c084c7b96.png)

| 操作 | 内容 |
| --- | --- |
| **Rename Notebook** | Notebook の名前を変更します。Schedules と実行履歴は引き続き機能します。 |
| **Clone Notebook** | Notebook の独立したコピーを作成します。 |
| **Delete Notebook** | Notebook を Notebooks リストから削除します。 |

Zilliz Studio は `analysis_copy` などの名前をクローンに提案します。クローンは Notebook のセルとデフォルトのコンピュート設定または環境設定をコピーしますが、実行履歴、保存済みの Versions、Schedules、シークレットバインディング、AI チャットについては新しい状態から開始されます。元の Notebook に影響を与えずに変更をテストする場合は、クローンを使用します。

<Admonition type="warning" title="A pipeline can block deletion">

Notebook が Pipeline から参照されている間は、Notebook を削除できません。最初にそれらの Pipeline を削除してください。Schedule を一時停止しても参照は削除されません。

</Admonition>

## 次のステップ\{#next-steps}

- **例から開始します。** 実行可能なワークフローを見つけるには、[ギャラリーを探索する](./zilliz-studio-gallery) を参照してください。
- **ライフサイクルを理解します。** ドラフト、Versions、Pipeline、Schedules、Runs の関係については、[主要な概念](./zilliz-studio-key-concepts) を参照してください。
- **コードを追加して実行します。** Notebook エディターを使用して、個々のセルまたは Notebook 全体を実行します。
