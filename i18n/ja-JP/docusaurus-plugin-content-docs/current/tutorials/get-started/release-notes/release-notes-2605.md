---
title: "2026年5月リリースノート | Cloud"
slug: /release-notes-2605
sidebar_label: "2026年5月"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "(プレースホルダー) | Cloud"
type: origin
token: NRF1wGr3AiWWC1kVfWucZD6Xneb
sidebar_position: 8
displayed_sidebar: releasesSidebar

---

import Admonition from '@theme/Admonition';


import Grid from '@site/src/components/Grid';

# 2026年5月リリースノート

<Grid columnSize="2" widthRatios="14,85">

    <div>

        **2026-05-13**

    </div>

    <div>

        ## [BYOC] マルチデータプレーン対応\{#byoc-multi-dataplane-support}

        Zilliz Cloud BYOC は、単一のプロジェクト内で複数のデータプレーンをサポートするようになりました。BYOC プロジェクトは複数のリージョンにまたがることができ、各データプレーンはリージョン固有のインフラストラクチャ単位を表します。

        - 1 つの BYOC プロジェクトで**複数のデータプレーン**を利用でき、データプレーン管理用の**新しいデータプレーンページ**も提供されます。

        - プロジェクト内で対象のリージョン/dataplane を選択してクラスターを作成します。

        既存の BYOC プロジェクトは引き続き互換性があり、データ移行は不要です。現在の BYOC プロジェクトも、データプレーンが 1 つのプロジェクトとして引き続き動作します。

        詳細については、[AWS での BYOC のデプロイ](/docs/byoc/deploy-byoc-aws)、[AWS での BYOC-I のデプロイ](/docs/byoc/deploy-byoc-i-aws)、[Microsoft Azure での BYOC-I のデプロイ](/docs/byoc/deploy-byoc-i-azure)、[GCP での BYOC のデプロイ](/docs/byoc/deploy-byoc-gcp) を参照してください。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="14,85">

    <div>

        **2026-05-09**

    </div>

    <div>

        ## Lake-Search パブリックプレビュー\{#lake-search-public-preview}

        このメジャーリリースで、Zilliz Cloud はベクトルデータベース製品から Lake-Search プラットフォームへ進化します。

        アップグレード後、従来のベクトルデータベースサービスはレイテンシーが重要なワークロード向けのリアルタイムのサービス提供レイヤーとなり、プラットフォームはデータとコンピュートの全体的な機能を拡張して、最新の AI アプリケーションやエージェントアプリケーションに必要なセマンティック検索と分析のワークフローループをより適切にサポートします。

        Lake-Search は S3 ベースの統合データ基盤上に構築され、3 つのアクセスモードで AI およびエージェントのワークロードを支えます。

        - レイテンシーが重要な本番環境のサービス提供向けの **Real-time Retrieval**、

        - インタラクティブで多段階の探索向けの **Iterative Discovery**、

        - オフラインでのマイニングとデータセット最適化向けの **Batch Analytics**。

        Lake-Search は、ストレージとコンピュートを完全に分離したアーキテクチャで構築されています。データはデータベース（Lake-Search クラスターから独立したプロジェクトレベルのベクトルストア）に保存され、チームはテキスト、JSON、ラベル、地理空間データ、その他の種類の属性とともに、無制限のベクトルを保存できます。

        特に、Zilliz Lake-Search には次の主要な機能があります。

        **Search in Lake-Search**

        インタラクティブな探索とバッチ分析は、オンラインサービス提供よりも 1〜3 桁大きいデータセットで実行されることがよくあります。対象には、フィードバックデータ、ログ、エージェントのメモ、クロールされたコーパスが含まれます。これらのワークロードは通常、継続的にアクティブではなくタスク駆動型であり、コンピュートリソースは 97% 以上の時間アイドル状態のままです。そのため、大規模な常時稼働のベクトルデータベースクラスターを使用することは、コストの観点から正当化するのが難しい場合がよくあります。

        Zilliz Search in Lake-Search は、オブジェクトストレージと Lake-Search に対して直接課金します。AWS Lambda と同様に、料金は主に割り当てられたリソースサイズと実行時間に基づいて決まり、ストレージコストは基盤となる S3 のコストに近い水準に保たれます。

        これらの常時稼働しないワークロードでは、Search in Lake-Search と Serverless の両方が従量課金モデルに従います。ただし、実験によると、月間の累積アクティブコンピュート時間が 10 時間である 1B ベクトルのワークロードでは、Search in Lake-Search の総コストは Serverless の約 1/15（&#36;318 対 &#36;4,937）にすぎません。

        詳細については、[Lake-Search のクイックスタート（Managed コレクション）](/docs/quick-start-to-lake-search) と [Lake-Search のコスト](/docs/lake-search-cost) を参照してください。

        **External Data Lake Search**

        Zilliz Lake-Search は、完全マネージドのストレージとクエリコンピュートを提供しながら、既存のデータレイクインフラストラクチャとガバナンスパイプラインを備えたお客様もサポートします。

        AI ワークロードでは、データレイク上のデータに対して直接、効率的な取得とセマンティック探索を可能にすることが重要な課題です。Spark や Ray などの従来のシステムは、インデックスで高速化されたセマンティック検索ではなく、全データスキャンと map-reduce コンピューティングに最適化されています。

        これを解決するため、Zilliz は External コレクションモードを提供します。これは、お客様が所有するレイクテーブルへのゼロコピーの論理マッピングであり、高性能なインデックス作成と全スペクトルの検索機能をその上に備えています。

        既存のデータレイクにインデックスを作成して高速化する方法については、[External Data Lake Search のクイックスタート](/docs/quick-start-to-external-data-lake-search) を参照してください。

        Lake-Search は、Zilliz Cloud コンソール、REST API、PyMilvus、Zilliz CLI からアクセスできます。コンピュート、ストレージ、ストレージリクエストにわたる使用量ベースの課金を導入しており、Query CU、Indexing CU、Project データベース Storage、Storage Requests が含まれます。

        ## Milvus 3.0 パブリックプレビュー\{#milvus-30-public-preview}

        Lake-Search のリリースに合わせて、Zilliz は Milvus 3.0 のパブリックプレビューもリリースします。このバージョンでは、Milvus はオープンデータ形式と、既存のデータレイクおよび大規模データ処理エンジンとのより広範な統合を通じて、ベクトルデータベース機能を AI データインフラストラクチャスタックへと拡張します。

        <Admonition type="info" title="Notes">

        このリリースでは、Milvus 3.0 の機能は Lake-Search でのみサポートされます。Serving クラスターはまだサポートされていません。

        </Admonition>

        **外部データとストレージの形式**

        - **External コレクション** — Parquet、Lance、Vortex、Iceberg のオブジェクトストレージ上のデータを、Milvus にコピーせずに直接参照します。Milvus はスキーマ、インデックス、クエリ実行のみを管理します。増分 Refresh により、コレクションはソースファイルの変更と同期した状態に保たれ、単一のデータセットを複数のインスタンスから同時に提供できます。

            詳細については、[External コレクションの作成](./create-external-collection) を参照してください。

        - **External Backfill** *(プライベートプレビュー)*  — 稼働中のコレクションでダウンタイムなしに埋め込みモデルをアップグレードします。`AddCollectionField` を介して新しいベクトルフィールドを追加し、Snapshot で一貫した開始点を固定し、埋め込みジョブをオフラインで実行して、通常の取り込みパスを通じて値を書き戻します。新しい列にインデックスが作成されると、アプリケーションは切り替わります。

            *External Backfill のプライベートプレビューに参加するには、[お問い合わせ](https://zilliz.com/contact-sales) ください。*

        **スキーマとデータモデリング**

        - **Null ベクトル** — 6 つのすべてのベクトルタイプにわたって、ベクトルフィールドを null 許容にできます。NULL 行は検索時に自動的にスキップされ、検索品質に影響しません。また、NULL ベクトルは実質的にストレージを消費しません。既存のコレクションでは、再構築なしで `AddCollectionField` を介して新しい NULL 許容ベクトル列をオンラインで追加できます。

            詳細については、[NULL 許容フィールド](./nullable-fields) と [デフォルト値](./default-fields) を参照してください。

        - **EmbList + DiskANN**  — エンティティごとに可変長のベクトルリストを保存し、DiskANN を介してディスク上にインデックスを作成します。長いドキュメント、ColBERT などの late-interaction モデル、マルチモーダルエンティティに適しており、大規模なコーパスサイズでも RAM を抑えられます。

            詳細については、[StructArray の概要](./use-array-of-structs) と [StructArray の演算子](./struct-array-filtering) を参照してください。

        - **MinHash DIDO (Doc-in, Doc-out)**  — MINHASH_LSH にサーバー側の MinHash 関数を追加します。Milvus は挿入、一括挿入、検索の際にシグネチャを自動的に計算するため、重複排除、フィンガープリント、盗用検出のワークフローでアプリケーション側の前処理は不要です。

            詳細については、[MinHash 関数](./minhash-function) を参照してください。

        **検索とランキングの制御**

        - **Query / Search Order By** — 検索結果とクエリ結果の複数フィールド順序付けを、フィールドごとの ASC / DESC とともにカーネルにプッシュダウンします。複合ランキングのために過剰に取得してクライアント側で再ソートする必要はなくなりました。

            詳細については、[基本的なベクトル検索](./single-vector-search#single-vector-search)、[グループ化検索](./grouping-search#perform-grouping-search)、[クエリ](./get-and-scalar-query#use-query) を参照してください。

        **データライフサイクルと運用**

        - **Snapshot** — データをコピーせずに既存のセグメントを参照する、コレクションの特定時点の読み取り専用ビューです。バッチジョブは MVCC スタイルの分離の下で実行され、稼働中のコレクションは書き込みを継続できます。A/B 評価、重複排除、バックフィルの検証に適しています。

            詳細については、[Snapshot](./snapshots) と [Snapshot の管理](./manage-snapshots) を参照してください。

        - **Entity TTL (Row-level TTL)** — `Timestamptz` TTL フィールドによる行単位の有効期限です。期限切れの行は自動的に回収され、保持コンプライアンス、セッションデータ、会話履歴に対応します。アプリケーション側のクリーンアップは不要です。

             詳細については、[コレクション TTL の設定](./set-collection-ttl#overview)

        - **Force Merge** — オフピーク時間帯にセグメントの Compaction を明示的にトリガーし（同期または非同期）、クエリレイテンシーの変動とセグメントの断片化によるストレージオーバーヘッドを削減します。

        **テキストと Spark を活用したデータ処理**

        - **Custom dictionaries and tokenizers** *(プライベートプレビュー)* — カスタムトークナイザー辞書、同義語リスト、ストップワードリスト、decompounder ルールを FileResource メカニズムを介して登録します。BM25、アナライザー、Text Match に適用され、アプリケーションコードに分散させるのではなく、一元管理されたバージョンとして扱われます。

        - **Spark Semantic Dedup** *(プライベートプレビュー)* — 大規模な Spark データ処理向けのセマンティック重複排除をサポートします。

        - **Spark Abnormal Detection** *(プライベートプレビュー)* — Spark ベースのデータ処理中に異常なレコードやパターンを検出します。

            *上記のいずれかの機能のプライベートプレビューに参加するには、[お問い合わせ](https://zilliz.com/contact-sales) ください。*

        ## 外部ボリューム\{#external-volumes}

        Zilliz Cloud は、マネージドボリュームに加えて外部ボリュームをサポートするようになりました。外部ボリュームは、ユーザー自身のクラウドオブジェクトストレージ内のバケットまたはパスへの読み取り専用参照です。これにより、Zilliz Cloud はインポート、移行、外部コレクションのワークフローでソースデータをその場で読み取ることができ、データを事前に Zilliz Cloud にコピーする必要はありません。

        - **データが既に存在する場所で利用する** — 外部ボリュームを AWS S3 または Google Cloud Storage のパスに指定します。データはバケットに保持され、Zilliz Cloud は必要なときにのみ読み取ります。

        - **制御されたリージョン単位のアクセス** — アクセスは Storage Integration と Zilliz Cloud RBAC によって管理され、承認されたプロジェクトユーザーのみが外部ボリュームを作成または管理できます。

        詳細については、[外部ボリューム](/docs/external-volume) を参照してください。

        ## Large TopK\{#large-topk}

        Large TopK がコレクションレベルでサポートされるようになり、有効化されたコレクションでは返却されるエンティティの最大数が 16,384 から 1,000,000 に拡張されます。Serving クラスターと Lake-Search の両方で利用でき、データマイニングやバッチ分析のワークロードに最適です。候補生成、モデル評価、大規模な類似検索などのユースケースで、より広範な候補の再現を可能にします。

        詳細については、[Large TopK の使用](/docs/use-large-topk) を参照してください。

        ## 機能強化\{#enhancements}

        - **リージョン対応のプロジェクトガバナンス** — プロジェクトにはリージョン制約が含まれるようになり、企業がデータレジデンシーを管理し、リージョン単位のデータプレーンアクセスを明示的に維持できるようになります。リージョンモデルは、Zilliz Cloud コンソールと API の両方に反映されます。

        - **Zilliz CLI の更新** — Zilliz CLI は、Lakebase、外部ボリューム、リージョン対応の操作、価格関連の更新など、このリリースの変更に対応するように更新されました。詳細については、[Zilliz CLI](https://github.com/zilliztech/zilliz-cli) のエクスペリエンスを参照してください。

    </div>

</Grid>
