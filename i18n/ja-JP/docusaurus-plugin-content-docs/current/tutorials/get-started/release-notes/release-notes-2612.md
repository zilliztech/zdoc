---
title: "2026年12月 リリースノート | Cloud"
slug: /release-notes-2612
sidebar_label: "2026年12月"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "（プレースホルダー） | Cloud"
type: origin
token: Z4Oqw0A5sixJf9k8T0zc4B8vnfc
sidebar_position: 2
displayed_sidebar: releasesSidebar

---

import Admonition from '@theme/Admonition';


import Grid from '@site/src/components/Grid';

# 2026年12月 リリースノート

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-12-07**

    </div>

    <div>

        ## Service Accounts でアプリケーション ID と API キーを管理する\{#manage-application-identities-and-api-keys-with-service-accounts}

        Service Accounts を使用すると、アプリケーションと自動化に独自の ID を付与できます。各 Service Account にロールを割り当て、個々のユーザーとは独立してその API キーを管理できます。

        - **既存のアプリケーションを稼働し続ける。** Zilliz Cloud は、既存のカスタマイズ済み API キーをそれぞれ Service Account に関連付け、その値、有効期限、アクセス権を保持します。アプリケーションは移行中も既存のキーを引き続き使用できます。

        - **アプリケーションを中断せずにキーをローテーションする。** 同じ Service Account で代替キーを作成し、アプリケーションをそのキーに切り替えてから、古いキーを削除します。キーは Service Account に割り当てられたロールを共有します。

        - **キーを管理できるユーザーを確認する。** Project Admin は、自分のプロジェクトに割り当てられた Service Account のキーを管理できます。

        既存の個人用 API キーは、引き続きそのユーザーに紐付けられます。個人用 API キーが必要な新規ユーザーは、変更後にキーをリクエストする必要があります。

        詳細は、[サービスアカウントの管理](./manage-service-accounts) および [API キー](./manage-api-keys) を参照してください。

        ## Dedicated クラスターの作成時に Milvus バージョンを選択する\{#choose-the-milvus-version-when-creating-a-dedicated-cluster}

        Dedicated クラスターを作成するときは、Milvus 2.6（GA）または利用可能な場合は Milvus 3.0（Public Preview）を選択します。デフォルトでは GA バージョンが選択されます。

        - **コンソール:** クラスター作成ページの **Milvus Version** フィールドでバージョンを選択します。

        - **RESTful API:** 対象リージョンで利用可能なバージョンを一覧表示し、Dedicated クラスターを作成するときに、選択した `milvusVersion` と `channel` を `version` オブジェクトで渡します。

        詳細は、[クラスターの作成](./create-cluster) を参照してください。

        ## プラットフォーム監査ログをダウンロードして転送する\{#download-and-forward-platform-audit-logs}

        一致する組織レベルの監査イベントをダウンロードしてオフライン分析に使用するか、イベントをログシステムへ継続的に転送できます。

        - **フィルター済みの結果をダウンロードする。** 一度に最大 90 日分をクエリし、エクスポートごとに最大 100,000 件の一致レコードを CSV または JSON Lines としてダウンロードできます。

        - **組織全体のログを転送する。** Organization Owner は、利用可能な Amazon S3、Google Cloud Storage、Azure Blob Storage、または HTTPS Endpoint 統合を使用して、組織ごとに 1 つの転送先を構成できます。出力形式として JSON、Elastic Common スキーマ（ECS）、または OpenTelemetry（OTel）を選択します。

        - **保持中のイベントを含める。** 転送設定には、まだ保持されていて配信されていない履歴レコードを含めることができます。

        詳細は、[プラットフォーム監査ログ](/docs/view-activities) および [HTTPS エンドポイントとの連携](/docs/integrate-with-https-endpoint) を参照してください。

        ## Lake-Search のアクティビティと使用量を監視する\{#monitor-lake-search-activity-and-usage}

        コンソールでクラスターのアクティビティと個々のリクエストを確認し、請求書の根拠となるコンピュート使用量をダウンロードできます。

        - **クラスターのアクティビティを確認する。** **Activity** タブには、リクエスト量、結果、レイテンシー、準備状況、CU アクティビティが時系列で表示されます。

        - **リクエストを調査する。** 記録された Search、HybridSearch、または Query リクエストを開き、そのリクエストの各フェーズで費やされた時間を確認します。

        - **コンピュート実行を確認する。** 各コンピュートアクティベーションでどのリクエストがグループ化されたかを確認します。

        - **使用量の詳細をダウンロードする。** 請求書の Query CU または Indexing CU の使用量を CSV としてエクスポートします。

        詳細は、[Lake-Search クラスターの監視](./monitor-lake-search-clusters) および [Lake-Search の使用量を理解する](./understand-lake-search-usage) を参照してください。

        ## StructArray サブフィールドのネスト配列とスキーマ変更（Public Preview）\{#nested-arrays-and-schema-changes-for-structarray-subfields-public-preview}

        Milvus v3.0.x と互換性のある Dedicated クラスターでは、次の StructArray スキーマ変更を使用できます。

        - **スカラー配列サブフィールド。** 1 つの Struct 要素に複数のスカラー値を格納します。

        - **要素レベルの null 許容性。** Null 許容サブフィールドで、個々の Struct 要素に null 値を許可します。

        - **既存のコレクションでのサブフィールド変更。** 既存の StructArray に Null 許容サブフィールドを追加するか、不要になったサブフィールドを削除します。

        プレビューに参加するには、Milvus 3.0 を実行する Dedicated クラスターを作成するか、対象となる Dedicated クラスターを Milvus 3.0 にアップグレードします。詳細は、[StructArray フィールドを作成する](/docs/create-struct-array) および [StructArray の制限事項](/docs/struct-array-limits) を参照してください。

        ## Dedicated コレクションを外部コレクションのソースとして使用する（Public Preview）\{#use-a-dedicated-collection-as-an-external-collection-source-public-preview}

        Lake-Search は、オブジェクトストレージへのエクスポートを行わずに、Dedicated クラスター内の通常のコレクションをクエリできます。ターゲットの Lake-Search データベースとソースクラスターは、同じプロジェクトおよびリージョンにある必要があります。この機能は、サポート対象の AWS リージョンで Enterprise SaaS により提供されます。

        - **ソースを構成する。** SDK または RESTful API を使用して、`external_source` を互換性のある Milvus v3.0.x クラスター上の Dedicated コレクションに設定します。

        - **選択したフィールドを射影する。** サポートされている Struct フィールドと Array フィールドをマップし、ソースコレクションから StructArray サブフィールドを選択できます。

        - **コレクションを更新する。** ソースの変更を反映するために外部コレクションを更新します。ソースへの読み取りアクセスと、ターゲットへの読み取りおよび書き込みアクセスを持つ API キーを使用します。

        詳細は、[Dedicated クラスターのコレクションをデータソースとして使用する](/docs/use-collection-from-a-dedicated-cluster-as-data-source) および [外部コレクションの制限](./external-collection-limits) を参照してください。

        ## BYOC の暗号化、ストレージ、移行\{#byoc-encryption-storage-and-migration}

        BYOC は、Microsoft Azure におけるストレージと暗号化の制御を拡張し、既存データをクラスターに取り込む方法を増やします。

        - **Microsoft Azure でのクラスターごとのストレージ。** Terraform プロバイダーの `bucket_info` 設定を使用して、Dedicated BYOC クラスターを作成するときに既存の Azure Blob Storage コンテナを割り当てます。詳細は、[カスタムバケットを使用する](/docs/byoc/use-custom-bucket-azure) を参照してください。

        - **ベクトル転送サービス（Vector Transport Service）。** Qdrant、Chroma、または Elasticsearch から BYOC クラスターにベクトルデータを移行します。

        - **外部ボリュームのインポートと移行。** コンソールまたは REST API を使用して外部ボリュームからデータをインポートするか、コンソールを使用して外部ボリュームに保存された Milvus バックアップファイルを移行します。ボリュームの設定については、[外部ボリューム](/docs/byoc/external-volume) を参照してください。

        ## 機能強化\{#enhancements}

        - **グローバルクラスターへのデータのインポート。** プライマリクラスターでインポートを実行します。Zilliz Cloud は、インポートされたデータをセカンダリクラスターにレプリケートします。詳細は、[グローバルクラスターの説明](./global-cluster-explained) を参照してください。

        - **コンソールからマネージドボリュームにファイルをアップロードする。** ボリュームの **Files** タブで **Upload Files** をクリックし、ローカルファイルまたはフォルダーをアップロードします。詳細は、[マネージドボリューム](./managed-volume) を参照してください。

        - **オフライン移行時にインデックス構築レベルを選択する。** 同じアカウントに属する Zilliz Cloud 組織間で移行する場合、対象となるインデックス付きの FloatVector、Float16Vector、BFloat16Vector フィールドについて、Capacity-first、Balanced、または Precision-first を選択します。詳細は、[オフライン移行](/docs/offline-migration#getting-started) を参照してください。

        - **クラスター一覧からクラスターのアクティビティを比較する。** 既存のクラスター一覧でクラスターの負荷とステータスを確認してから、詳細についてクラスターまたはコレクションのメトリクスを開きます。詳細は、[メトリクスチャートの表示](/docs/view-cluster-metric-charts) を参照してください。

        - **Microsoft Azure の外部コレクション。** サポート対象の Microsoft Azure リージョンで、オブジェクトストレージの外部コレクションへのアクセスをリクエストできます。詳細は、[クラウドプロバイダーとリージョン](/docs/cloud-providers-and-regions#feature-availability-by-region) を参照してください。

        - **Google Cloud および Microsoft Azure での Lake-Search のメーター計測。** Lake-Search は、サポート対象の Google Cloud および Microsoft Azure リージョンで、ストレージとストレージリクエストを計測するようになりました。詳細は、[Lake-Search のコスト](/docs/lake-search-cost) を参照してください。

        - **コレクションスナップショットのスケジュール設定（リクエストに応じて）。** この機能を有効にすると、Zilliz Cloud コンソールを使用して、対象となる Dedicated クラスター上の個々のコレクションの特定時点のスナップショットを自動的に作成できます。コレクションの **Snapshots** タブで、スケジュールとタイムゾーンを設定します。スナップショットはデフォルトで 7 日間保持され、保持期間は最大 30 日まで設定できます。アクセスをリクエストするには、[Zilliz Cloud サポート](https://support.zilliz.com/hc/en-us) に問い合わせてください。詳細は、[スナップショットの管理（コンソール）](./manage-snapshots-console#configure-schedule-policies) を参照してください。

        - **ベクトルの可用性によるフィルター。** サポート対象の Milvus 3.0.x クラスターでは、通常のベクトルフィールドに対するクエリと検索のフィルターで、`IS NULL` と `IS NOT NULL` を使用します。たとえば、`embedding IS NULL` でクエリを実行すると、まだ埋め込みが必要なエンティティを検索できます。詳細は、[基本演算子](/docs/basic-filtering-operators) を参照してください。

        - **Function Chain によるマルチステージ再ランキング（Public Preview）。** Dedicated クラスター向けの Milvus 3.0 パブリックプレビューでは、Python SDK を使用して、1 つの検索リクエスト内でベクトル類似度と人気度や鮮度などのシグナルを組み合わせ、結果を並べ替えて制限できます。詳細は、[マルチステージ再ランキング](./multi-stage-reranking) を参照してください。

    </div>

</Grid>
