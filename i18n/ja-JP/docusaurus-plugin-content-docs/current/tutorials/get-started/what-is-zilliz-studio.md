---
title: "Zilliz Studio とは？ | Cloud"
slug: /what-is-zilliz-studio
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Studio を使用してプロジェクトデータを探索・準備し、検索に関するアイデアをテストして、反復可能なワークフローを自動化します。 | Cloud"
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

Zilliz Studio は、Zilliz Cloud プロジェクト内のデータワークスペースです。ノートブック、サンプルワークフロー、データファイル、バージョン、パイプライン、モデルエンドポイント、実行履歴を 1 か所にまとめ、データセットを最初の確認から繰り返し可能なプロセスまで進められるようにします。

たとえば、写真カタログを開いて画像埋め込みを調べ、ほぼ重複する写真を削除し、異なるクエリ画像によって検索結果がどのように変わるかをテストできます。アプローチが有効であれば、コードを保存し、手動、API 呼び出し、または新しい写真が追加されたときのスケジュールで再実行します。[クイックスタート：Zilliz Studio の探索](./quick-start-to-zilliz-studio) では、このワークフローの組み込みサンプルを順に説明します。

## Zilliz Studio でできること\{#what-you-can-do-with-zilliz-studio}

Studio には、プロジェクトナビゲーションに 5 つのエントリーがあります。各エントリーはワークフローの 1 つの段階を扱います。

<ImageCarousel>

![プロジェクトのノートブックと examples フォルダーを一覧表示する Notebooks ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/83c4fa951904cade09fab93861ee31551028a9b45a8e6ef2cdcc5d6e90d230a9.png "Notebooks")

![保存済みのノートブックバージョンを公開し、スケジュールできる Pipelines ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/4cbe81cc544fb854ae74b2cda6ddd8d573d18635ccef7accbcaac7604db3347d.png "Pipelines")

![パイプライン実行、Spark アプリケーション、Ray クラスターを監視する Runs ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/4dca6b3c2473abb64f8b9d259f8fa19d4616762456f1c29d106a1a2939e6f23d.png "Runs")

![Zilliz が管理する埋め込みモデル、リランクモデル、言語モデルを一覧表示する Models ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/337cf84334c353368708fdcb8c4097a12f3e3131dd7b737b7d4b396c0b74fdc1.png "Models")

![カテゴリ別に分類された実行可能なノートブックサンプルを備えた Gallery ページ](https://zdoc-images.s3.us-west-2.amazonaws.com/shared/9ac1d0f989f20d8ce2105c9fc76242ddc052b71714ba26bbe555694d7e932689.png "Gallery")

</ImageCarousel>

- **Notebooks**: Python を使用してデータを探索、クリーンアップ、準備します。AI Assistant は、セルの説明、編集の提案、エラーの修正を支援します。結果が適切であれば、バージョンを保存します。

- **Pipelines**: 保存済みバージョンを公開し、手動、API 呼び出し、またはスケジュールで実行します。

- **Runs**: パイプライン実行、Spark アプリケーション、Ray クラスターを、ステータス、ログ、出力とともに監視します。

- **Models**: コードから呼び出すモデルエンドポイントと認証情報を設定します。

- **Gallery**: データの取り込み、キュレーション、品質監査、検索のための実行可能なサンプルから開始します。

データファイルは、同じナビゲーションに表示される **Volumes** に保存されます。**Notebooks** ページで **Variables & Secrets** を開き、ノートブックが実行時に読み取る設定と認証情報を保存します。

## Zilliz Studio を使用する場面\{#when-to-use-zilliz-studio}

読み込む前にデータを理解または準備する場合、小規模または代表的なデータセットで検索動作をテストする場合、検証済みの処理ステップをスケジュールされたワークフローに変換する場合は、Zilliz Studio を使用します。

データの準備が完了しており、クラスターに読み込む場合は、[データのインポート](./import-data) ワークフローから始めます。インポート用にファイルをステージングする場合やプロジェクト内でデータファイルを共有する場合は、[マネージドボリューム](./managed-volume) を使用します。独自のクラウドストレージに残したままファイルを扱う場合は、[外部ボリューム](./external-volume) を作成します。

Studio 内で単発の分析または実験を行う場合は、ノートブックまたは Gallery のサンプルから始めます。繰り返し実行するプロセスでは、バージョンを保存してパイプラインを公開します。パイプラインを手動で実行するか、API 呼び出しでトリガーするか、定期的な実行用にスケジュールを追加します。

## 事前準備\{#before-you-start}

以下が必要です。

- 組織とプロジェクトを持つ Zilliz Cloud アカウントがあること。プロジェクトを作成する必要がある場合は、[プロジェクトの管理](./manage-projects) を参照してください。ノートブックを使用するには、組織内で個人用キーも必要です。作成方法については、[API キーの管理](./manage-api-keys) を参照してください。
- プロジェクトと必要な操作へのアクセス権があること。プロジェクトロールによって、表示または変更できる Studio リソースが決まります。詳細は、[アクセス制御の概要](./access-control-overview) および [プラットフォームロールの管理](./manage-platform-roles) を参照してください。
- データレジデンシーとレイテンシーの要件を満たすクラウドリージョンがあること。ボリューム、変数、シークレット、モデルエンドポイントなどの Studio リソースは、プロジェクトとリージョンにスコープされます。詳細は、[クラウドプロバイダーとリージョン](./cloud-providers-and-regions) を参照してください。
- 使用する予定の各サービスについて、利用資格を満たしていること。下の表を確認してください。

<Procedures>

1. Zilliz Cloud コンソールにサインインし、作業するプロジェクトを開きます。

1. プロジェクトに表示されているクラウドプロバイダーとリージョンを確認します。Studio リソースは、選択したプロジェクトとリージョンに作成されます。

1. 使用する予定の各サービスについて、下の表を確認します。

</Procedures>

## サービスの利用可否を確認する\{#check-service-availability}

サービスの利用資格は、組織が海外サービスと国内サービスのどちらを使用しているか、および必要なサービスによって異なります。組織が使用するサービスに対応する列を使用してください。

| サービス | 海外 | 国内 |
| --- | --- | --- |
| ノートブックの無料サンドボックス | すべてのお客様 | すべてのお客様 |
| ノートブックのより大きなコンピュートサイズ | クレジットカードが登録された有料のお客様 | クレジットカードが登録された有料のお客様 |
| AI コーディングサービス | クレジットカードが登録された有料のお客様 | クレジットカードが登録された有料のお客様 |
| Spark と Ray | 許可リストに登録されたエンタープライズのお客様 | エンタープライズ検証済みのお客様 |
| モデルサービス | クレジットカードが登録された有料のお客様 | エンタープライズ検証済みのお客様 |

海外のエンタープライズ許可リストへの登録と国内のエンタープライズ検証は別々に適用されます。1 つのサービスへのアクセス権があっても、別のサービスにアクセスできるとは限りません。

<Admonition type="info" title="Credit card and free trial">

無料サンドボックスと無料ボリュームは別個の特典です。各組織には、組織の作成時点から開始される 30 日間の無料ボリュームトライアルが 1 回付与されます。別のプロジェクトを作成しても、トライアルはリセットされません。

無料ボリュームの割り当てが利用可能な間は、無料サンドボックスとボリュームを使用する画像クイックスタートを、クレジットカードを追加せずに実行できます。クラスター、Spark、または Ray を使用するその他のサンプルでは、トライアル期間中であっても、クレジットカードの登録が必要です。Spark と Ray では、上の表に示すサービスへのアクセス権も必要です。

無料ボリュームが使用済みであるか、トライアルの有効期限が切れている場合は、Organization Owner または Organization Billing Admin が[クレジットカードを追加](./subscribe-by-adding-credit-card)する必要があります。

</Admonition>

## 主な要素の関係\{#how-the-main-pieces-fit-together}

Studio のほとんどのワークフローは、同じ順序で進みます。ノートブックは下書きを保持し、バージョンは再利用できる時点を保存し、パイプラインはそのバージョンを実行用にパッケージ化し、Run は各実行を記録します。パイプラインは、手動で開始するか、API 呼び出しでトリガーするか、設定された時刻にスケジュールで開始できます。

| 要素 | 役割 |
| --- | --- |
| ノートブック | データタスクの指示、コード、出力を保持します。 |
| サンドボックス | ノートブック内で対話型の Python コードを実行します。Spark と Ray は、組織がアクセス権を持つ場合にノートブックから接続できる別個のリモートコンピューティングサービスです。 |
| AI Assistant | AI コーディングサービスを通じて、セルの説明、編集の提案、障害の診断、権限内でのコード実行を支援します。 |
| ボリューム | プロジェクトデータのファイルストレージを提供します。Zilliz Cloud ホスト型のマネージドボリュームと、独自のオブジェクトストレージを参照する外部ボリュームがあります。 |
| バージョン | ノートブックのコード、ランタイム環境、検出されたパラメーターを保存します。 |
| パイプライン | 保存済みバージョンを手動実行、API トリガー、スケジュールで利用できるようにします。 |
| スケジュール | 公開済みパイプラインを設定された時刻に開始します。 |
| 実行 | 設定、ステータス、ログ、出力を含む 1 回の実行を記録します。 |
| モデル | ノートブック、パイプライン、Coding Agents、Functions で使用するリージョン別のモデルエンドポイントと認証情報を設定します。 |
| 変数 | プロジェクトとリージョンの機密でない設定を保存し、`os.environ` に注入します。 |
| シークレット | ノートブックにバインドされ、`zilliz.secrets.get()` で読み取られる暗号化済みの認証情報を保存します。 |

## 次のステップ\{#next-steps}

組み込みの画像サンプルを実行し、埋め込みを確認し、ほぼ重複する写真を削除して、別のクエリ画像を試すには、[クイックスタート：Zilliz Studio の探索](./quick-start-to-zilliz-studio) に従います。データの準備がすでに完了している場合は、[データのインポート](./import-data) から始めます。
