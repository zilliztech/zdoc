---
title: "Zilliz Studio とは？ | Cloud"
slug: /what-is-zilliz-studio
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Studio を使用して、プロジェクトデータを探索および準備し、検索のアイデアをテストし、繰り返し可能なワークフローを自動化できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-what-is-zilliz-studio
sidebar_label: "Zilliz Studio とは？"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/what-is-zilliz-studio/source.md"
channel: next
sidebar_custom_props:
  channel: next

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Zilliz Studio とは？

Zilliz Studio は、Zilliz Cloud プロジェクト内のデータワークスペースです。ノートブック、サンプルワークフロー、データファイル、バージョン、パイプライン、モデルエンドポイント、実行履歴を 1 か所に集約し、データセットを初回の調査から繰り返し実行可能なプロセスへと進められるようにします。

たとえば、写真カタログを開いて画像埋め込みを調査し、ほぼ重複する写真を削除し、異なるクエリ画像によって検索結果がどのように変わるかをテストできます。アプローチがうまくいったら、コードを保存し、手動で、API 呼び出しを介して、または新しい写真が届いたときに Schedule で再実行します。[クイックスタート：Zilliz Studio を探索する](./quick-start-to-zilliz-studio) では、このワークフローの組み込みサンプルを順を追って説明します。

## Zilliz Studio でできること\{#what-you-can-do-with-zilliz-studio}

Studio のプロジェクトナビゲーションには 5つのエントリがあります。各エントリは、ワークフローの 1 つの段階に対応しています。

<ImageCarousel>

![プロジェクトのノートブックと examples フォルダーを一覧表示する Notebooks ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/83c4fa951904cade09fab93861ee31551028a9b45a8e6ef2cdcc5d6e90d230a9.png "Notebooks")

![保存したノートブックバージョンを公開し、スケジュールを設定する Pipelines ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/4cbe81cc544fb854ae74b2cda6ddd8d573d18635ccef7accbcaac7604db3347d.png "Pipelines")

![パイプラインの実行、Spark アプリケーション、Ray クラスターを監視する Runs ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/4dca6b3c2473abb64f8b9d259f8fa19d4616762456f1c29d106a1a2939e6f23d.png "Runs")

![Zilliz が管理する埋め込みモデル、リランクモデル、言語モデルを一覧表示する Models ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/337cf84334c353368708fdcb8c4097a12f3e3131dd7b737b7d4b396c0b74fdc1.png "Models")

![カテゴリ別に分類された実行可能なノートブックサンプルを表示する Gallery ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9ac1d0f989f20d8ce2105c9fc76242ddc052b71714ba26bbe555694d7e932689.png "Gallery")

</ImageCarousel>

- **Notebooks**: Python でデータを探索し、クリーニングし、準備します。AI Assistant は、セルを説明し、編集を提案し、エラー修正を支援できます。結果が期待どおりであれば、Version を保存します。

- **Pipelines**: 保存した Version を公開し、手動で、API 呼び出しを介して、または Schedule で実行します。

- **Runs**: パイプラインの実行、Spark アプリケーション、Ray クラスターを、ステータス、ログ、出力を含めて監視します。

- **Models**: コードから呼び出すモデルエンドポイントと認証情報を設定します。

- **Gallery**: データの取り込み、キュレーション、品質監査、検索に使える実行可能なサンプルから始めます。

データファイルは、同じナビゲーションに表示される **Volumes** に保存されます。**Notebooks** ページで **Variables & Secrets** を開くと、ノートブックが実行時に読み取る設定と認証情報を保存できます。

## Zilliz Studio を使用する場合\{#when-to-use-zilliz-studio}

Zilliz Studio は、データを読み込む前にその内容を理解または準備する場合、小規模または代表的なデータセットで検索の動作をテストする場合、検証済みの処理ステップをスケジュールされたワークフローに変える場合に使用します。

データの準備が済んでおり、そのデータをクラスターに読み込む場合は、まず [データのインポート](./import-data) ワークフローを開始します。インポート用にファイルをステージングする場合や、プロジェクト内でデータファイルを共有する場合は、[マネージドボリューム](./managed-volume) を使用します。ご自身のクラウドストレージ内に残るファイルを扱う場合は、[外部ボリューム](./external-volume) を作成します。

Studio 内では、1 回限りの分析や実験に Notebook または Gallery のサンプルから始めます。繰り返し実行するプロセスでは、Version を保存して Pipeline を公開します。Pipeline は手動で実行するか、API 呼び出しでトリガーするか、繰り返し実行用の Schedule を追加します。

## 事前準備\{#before-you-start}

以下が必要です。

- 組織とプロジェクトを持つ Zilliz Cloud アカウントを持っていること。プロジェクトを作成する必要がある場合は、[プロジェクトの管理](./manage-projects) を参照してください。Notebook を使用するには、組織内の個人用キーも必要です。作成するには、[API キーの管理](./manage-api-keys) を参照してください。
- プロジェクトと必要な操作へのアクセス権を持っていること。プロジェクトのロールによって、表示または変更できる Studio リソースが決まります。詳細については、[アクセス制御の概要](./access-control-overview) および [プラットフォームロールの管理](./manage-platform-roles) を参照してください。
- データの保管場所とレイテンシの要件を満たすクラウドリージョンを使用すること。ボリューム、Variables、Secrets、モデルエンドポイントなどの Studio リソースは、プロジェクトとリージョンにスコープされます。詳細については、[クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。
- 使用する予定の各サービスについて、利用資格を満たしていること。以下の表を確認してください。

<Procedures>

1. Zilliz Cloud コンソールにサインインし、作業するプロジェクトを開きます。

1. プロジェクトに表示されているクラウドプロバイダーとリージョンを確認します。Studio リソースは、選択したプロジェクトとリージョンに作成されます。

1. 使用する予定の各サービスについて、以下の表を確認します。

</Procedures>

## サービス利用可否を確認する\{#check-service-availability}

サービスの利用可否は、組織が海外サービスと国内サービスのどちらを使用しているか、および必要なサービスによって異なります。組織が使用しているサービスに対応する列を使用してください。

| サービス | 海外 | 国内 |
| --- | --- | --- |
| Notebook の無料 Sandbox | すべての顧客 | すべての顧客 |
| Large Sandbox | クレジットカード登録済みの有料顧客 | クレジットカード登録済みの有料顧客 |
| AI コーディングサービス | クレジットカード登録済みの有料顧客 | クレジットカード登録済みの有料顧客 |
| Spark と Ray | 許可リストに登録されたエンタープライズ顧客 | エンタープライズ検証済みの顧客 |
| モデルサービス | クレジットカード登録済みの有料顧客 | エンタープライズ検証済みの顧客 |

海外のエンタープライズ向け許可リスト登録と国内のエンタープライズ検証は、別々に適用されます。あるサービスへのアクセス権が、別のサービスへのアクセス権を意味するわけではありません。

<Admonition type="info" title="Credit card and free trial">

無料の Sandbox と無料のボリュームは、別々の特典です。各組織には、組織の作成時に開始される 30 日間の無料ボリューム試用枠が 1 つ付与されます。別のプロジェクトを作成しても、試用はリセットされません。

無料ボリュームの割り当てが残っている間は、無料の Sandbox とボリュームを使用するため、クレジットカードを追加せずに画像クイックスタートを実行できます。クラスター、Spark、または Ray を使用するその他の例では、試用期間中であっても、クレジットカードの登録が必要です。Spark と Ray では、上の表に示すサービスアクセス権も必要です。

無料ボリュームを使い切った場合、または試用期間が終了した場合は、**Organization Owner** または **Organization Billing Admin** が[クレジットカードを追加](./subscribe-by-adding-credit-card)する必要があります。

</Admonition>

## 主な構成要素の関係\{#how-the-main-pieces-fit-together}

Studio のワークフローのほとんどは、同じ順序で進みます。Notebook は下書きを保持し、Version は再利用できる時点を保存し、Pipeline はそのバージョンを実行用にパッケージ化し、Run は実行ごとに記録します。Pipeline は、手動で開始するか、API 呼び出しでトリガーするか、設定した時刻に Schedule で開始できます。

| 構成要素 | 役割 |
| --- | --- |
| Notebook | データタスクの手順、コード、出力を保持します。 |
| Sandbox | Notebook 内で Python コードを対話的に実行します。Spark と Ray は別個のリモートコンピュートサービスであり、組織がアクセス権を持っている場合に Notebook から接続できます。 |
| AI Assistant | AI コーディングサービスを通じて、セルの説明、編集の提案、失敗の診断、および権限内でのコード実行を支援します。 |
| ボリューム | プロジェクトデータ用のファイルストレージを提供します。Zilliz Cloud ホスト型のマネージドボリュームと、ご自身のオブジェクトストレージを参照する外部ボリュームが含まれます。 |
| Version | ノートブックのコード、ランタイム環境、検出されたパラメーターを保存します。 |
| Pipeline | 保存したバージョンを、手動実行、API トリガー、Schedule で利用できるようにします。 |
| Schedule | 公開された Pipeline を設定された時刻に開始します。 |
| Run | 1 回の実行を、設定、ステータス、ログ、出力を含めて記録します。 |
| Models | Notebooks、Pipelines、Coding Agents、Functions で使用するためのリージョン別モデルエンドポイントと認証情報を設定します。 |
| Variables | プロジェクトとリージョンの非機密設定を保存し、`os.environ` に注入します。 |
| Secrets | Notebook にバインドされる暗号化された認証情報を保存し、`zilliz.secrets.get()` で読み取ります。 |

## 次のステップ\{#next-steps}

組み込みの画像サンプルを実行し、埋め込みを調査し、ほぼ重複する写真を削除し、別のクエリ画像をテストするには、[クイックスタート：Zilliz Studio を探索する](./quick-start-to-zilliz-studio) に従ってください。データの準備がすでに済んでいる場合は、[データのインポート](./import-data) から始めてください。
