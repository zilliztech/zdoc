---
title: "2026年12月リリースノート | Cloud"
slug: /release-notes-2612
sidebar_label: "2026年12月"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "(placeholder) | Cloud"
type: origin
token: Z4Oqw0A5sixJf9k8T0zc4B8vnfc
sidebar_position: 2
displayed_sidebar: releasesSidebar

---

import Admonition from '@theme/Admonition';


import Grid from '@site/src/components/Grid';

# 2026年12月リリースノート

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-12-07**

    </div>

    <div>

        ## Service Accounts でアプリケーション ID と API キーを管理する\{#manage-application-identities-and-api-keys-with-service-accounts}

        Service Accounts を使用すると、アプリケーションと自動化に専用の ID を付与できます。各 Service Account にロールを割り当て、個々のユーザーとは独立してその API キーを管理できます。

        - **既存のアプリケーションを稼働し続ける。** Zilliz Cloud は、既存のカスタマイズ済み API キーをそれぞれ Service Account に関連付け、その値、有効期限、アクセス権を保持します。アプリケーションは、移行中も既存のキーを引き続き使用できます。

        - **アプリケーションを中断せずにキーをローテーションする。** 同じ Service Account で代替キーを作成し、アプリケーションをそのキーに切り替えてから、古いキーを削除します。キーは、Service Account に割り当てられたロールを共有します。

        - **キーを管理できるユーザーを確認する。** Project Admin は、自分のプロジェクトに割り当てられた Service Account のキーを管理できます。

        既存の個人用 API キーは、引き続き各ユーザーに関連付けられています。変更後、個人用 API キーが必要な新規ユーザーは、キーを申請する必要があります。

        詳細については、[Service Accounts の管理](/docs/manage-service-accounts) と [API キー](/docs/manage-api-keys) を参照してください。

        ## Dedicated クラスターの作成時に Milvus バージョンを選択する\{#choose-the-milvus-version-when-creating-a-dedicated-cluster}

        Dedicated クラスターを作成するときは、Milvus 2.6（GA）または、利用可能な場合は Milvus 3.0（Public Preview）を選択します。デフォルトでは GA バージョンが選択されます。

        - **コンソール。** クラスター作成ページの **Milvus Version** フィールドでバージョンを選択します。

        - **RESTful API。** 対象リージョンで利用可能なバージョンを一覧表示し、Dedicated クラスターを作成するときに、選択した `milvusVersion` と `channel` を `version` オブジェクトで渡します。

        詳細については、[クラスターの作成](./create-cluster) を参照してください。

        ## プラットフォーム監査ログをダウンロードして転送する\{#download-and-forward-platform-audit-logs}

        一致する組織レベルの監査イベントをダウンロードしてオフラインで分析するか、イベントをログシステムに継続的に転送できます。

        - **フィルタリングされた結果をダウンロードする。** 一度に最大 90 日分をクエリし、エクスポートごとに最大 100,000 件の一致レコードを CSV または JSON Lines としてダウンロードできます。

        - **組織全体のログを転送する。** Organization Owner は、利用可能な Amazon S3、Google Cloud Storage、Azure Blob Storage、HTTPS Endpoint の連携を使用して、組織ごとに 1 つの転送先を構成できます。出力形式として JSON、Elastic Common スキーマ（ECS）、OpenTelemetry（OTel）を選択します。

        - **保持されているイベントを含める。** 転送設定には、まだ保持されていて未配信の履歴レコードを含めることができます。

        詳細については、[プラットフォーム監査ログ](/docs/view-activities) と [HTTPS Endpoint との連携](/docs/integrate-with-https-endpoint) を参照してください。

        ## Lake-Search のアクティビティと使用状況を監視する\{#monitor-lake-search-activity-and-usage}

        コンソールでクラスターのアクティビティと個々のリクエストを確認し、請求書の基になるコンピューティング使用量をダウンロードできます。

        - **クラスターのアクティビティを確認する。** **Activity** タブには、リクエスト量、結果、レイテンシ、レディネス、および時間の経過に伴う CU アクティビティが表示されます。

        - **リクエストを調査する。** 記録された Search、HybridSearch、Query リクエストを開き、そのリクエストの各フェーズで費やされた時間を確認します。

        - **コンピューティング実行を確認する。** 各コンピューティングアクティベーションにどのリクエストがグループ化されたかを確認します。

        - **使用状況の詳細をダウンロードする。** 請求書の Query CU または Indexing CU の使用量を CSV としてエクスポートします。

        詳細については、[Lake-Search クラスターの監視](./monitor-lake-search-clusters) と [Lake-Search の使用状況を理解する](./understand-lake-search-usage) を参照してください。

        ## StructArray サブフィールドのネストされた配列とスキーマ変更（Public Preview）\{#nested-arrays-and-schema-changes-for-structarray-subfields-public-preview}

        Milvus v3.0.x と互換性のある Dedicated クラスターでは、次の StructArray スキーマ変更を使用できます。

        - **スカラー配列サブフィールド。** 単一の Struct 要素に複数のスカラー値を格納します。

        - **要素レベルの null 許容性。** null 許容サブフィールドでは、個々の Struct 要素に null 値を許可します。

        - **既存のコレクションに対するサブフィールドの変更。** 既存の StructArray に null 許容サブフィールドを追加するか、不要になったサブフィールドを削除します。

        プレビューに参加するには、Milvus 3.0 を実行する Dedicated クラスターを作成するか、対象となる Dedicated クラスターを Milvus 3.0 にアップグレードします。詳細については、[StructArray フィールドの作成](/docs/create-struct-array) と [StructArray の制限](/docs/struct-array-limits) を参照してください。

        ## Dedicated コレクションを External コレクション のソースとして使用する（Public Preview）\{#use-a-dedicated-collection-as-an-external-collection-source-public-preview}

        Lake-Search では、オブジェクトストレージへエクスポートすることなく、Dedicated クラスター内の通常のコレクションをクエリできます。ターゲットの Lake-Search データベースとソースクラスターは、同じプロジェクトおよびリージョンにある必要があります。この機能は、サポート対象の AWS リージョンにおける Enterprise SaaS で利用できます。

        - **ソースを構成する。** SDK または RESTful API を使用して、互換性のある Milvus v3.0.x クラスター上の Dedicated コレクションを指すように `external_source` を設定します。

        - **選択したフィールドを射影する。** ソースコレクションから、サポートされている Struct フィールドおよび Array フィールドをマッピングし、StructArray サブフィールドを選択できます。

        - **コレクションを更新する。** ソースの変更を反映するために External コレクション を更新します。ソースへの読み取りアクセスと、ターゲットへの読み取りおよび書き込みアクセスを持つ API キーを使用します。

        詳細については、[Dedicated クラスターのコレクションをデータソースとして使用する](/docs/use-collection-from-a-dedicated-cluster-as-data-source) と [External コレクション の制限](/docs/external-collection-limits) を参照してください。

        ## BYOC の暗号化、ストレージ、移行\{#byoc-encryption-storage-and-migration}

        BYOC は Microsoft Azure のストレージと暗号化の制御を拡張し、既存データをクラスターに取り込む方法を増やします。

        - **Microsoft Azure でのクラスターごとのストレージ。** Dedicated BYOC クラスターの作成時に、Terraform プロバイダーの `bucket_info` 設定を使用して、既存の Azure Blob Storage コンテナーを割り当てます。詳細については、[カスタムバケットの使用](/docs/byoc/use-custom-bucket-azure) を参照してください。

        - **ベクトル Transport Service。** Qdrant、Chroma、Elasticsearch から BYOC クラスターにベクトルデータを移行します。

        - **External Volume のインポートと移行。** コンソールまたは REST API を使用して External Volume からデータをインポートするか、コンソールを使用して External Volume に保存されている Milvus バックアップファイルを移行します。ボリュームの設定については、[External Volumes](/docs/byoc/external-volume) を参照してください。

        ## 機能強化\{#enhancements}

        - **Global クラスター へのデータのインポート。** プライマリクラスターでインポートを実行します。Zilliz Cloud はインポートされたデータをセカンダリクラスターにレプリケートします。詳細については、[Global クラスター の説明](./global-cluster-explained) を参照してください。

        - **コンソールから Managed Volume にファイルをアップロードする。** ボリュームの **Files** タブで **Upload Files** をクリックし、ローカルファイルまたはフォルダーをアップロードします。詳細については、[Managed Volumes](/docs/managed-volume) を参照してください。

        - **オフライン移行中にインデックス構築レベルを選択する。** 同じアカウント内の Zilliz Cloud 組織間で移行する場合、対象となるインデックス付きの FloatVector、Float16Vector、BFloat16Vector フィールドに対して、Capacity-first、Balanced、Precision-first を選択できます。詳細については、[オフライン移行](/docs/offline-migration#getting-started) を参照してください。

        - **クラスターリストからクラスターのアクティビティを比較する。** 既存のクラスターリストでクラスターの負荷とステータスを確認し、詳細を確認するには、クラスターまたはコレクションのメトリクスを開きます。詳細については、[メトリクスチャートの表示](/docs/view-cluster-metric-charts) を参照してください。

        - **Microsoft Azure 上の External コレクション。** サポート対象の Microsoft Azure リージョンで、オブジェクトストレージの External コレクション へのアクセスを申請できます。詳細については、[クラウドプロバイダーとリージョン](/docs/cloud-providers-and-regions#feature-availability-by-region) を参照してください。

        - **Google Cloud および Microsoft Azure での Lake-Search のメータリング。** Lake-Search は、サポート対象の Google Cloud および Microsoft Azure リージョンで、ストレージとストレージリクエストを従量計測するようになりました。詳細については、[Lake-Search のコスト](/docs/lake-search-cost) を参照してください。

        - **コレクションスナップショットをスケジュールする（On Request）。** 機能を有効にすると、Zilliz Cloud コンソールを使用して、対象となる Dedicated クラスター上の個々のコレクションのポイントインタイムスナップショットを自動的に作成できます。コレクションの **Snapshots** タブで、スケジュールとタイムゾーンを設定します。スナップショットはデフォルトで 7 日間保持され、保持期間は最大 30 日まで設定できます。アクセスを申請するには、[Zilliz Cloud サポート](https://support.zilliz.com/hc/en-us) にお問い合わせください。詳細については、[スナップショットの管理（コンソール）](/docs/manage-snapshots-console) を参照してください。

        - **ベクトルの可用性でフィルタリングする。** サポート対象の Milvus 3.0.x クラスターでは、通常のベクトルフィールドに対するクエリおよび検索のフィルターで `IS NULL` と `IS NOT NULL` を使用します。たとえば、`embedding IS NULL` でクエリを実行すると、埋め込みがまだ必要なエンティティを見つけることができます。詳細については、[基本演算子](/docs/basic-filtering-operators) を参照してください。

        - **Function Chain を使用した多段階の再ランキング（Public Preview）。** Dedicated クラスター向けの Milvus 3.0 Public Preview では、Python SDK を使用して、ベクトル類似度を人気度や鮮度などのシグナルと 1つの検索リクエストで組み合わせ、その後、結果を並べ替えて件数を制限できます。詳細については、[多段階の再ランキング](/docs/multi-stage-reranking) を参照してください。

    </div>

</Grid>
