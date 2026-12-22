---
title: "変更履歴 | Cloud"
slug: /changelogs
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "最終更新日: 2026年12月21日 | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-changelogs
sidebar_label: "変更履歴"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/changelogs/source.md"

---

import Grid from '@site/src/components/Grid';

# 変更履歴

最終更新日: 2026年12月21日

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **次回リリース**

    </div>

    <div>

        - Lake-Search の機能は今後さらに追加される予定です。

    </div>

</Grid>

## 2026\{#2026}

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[2026年12月21日](./release-notes-2612#milvus-30-is-generally-available-for-dedicated-clusters)**

    </div>

    <div>

        - 🚀 **[Dedicated クラスターで Milvus 3.0 が一般提供になりました](./release-notes-2612#milvus-30-is-generally-available-for-dedicated-clusters)**: 対象の Dedicated クラスターを作成するときに選択できるバージョンは Milvus 3.0 のみになりました。コレクションスナップショットを含め、Milvus 3.0 のすべての Public Preview 機能が一般提供になりました。

        - 💾 **[Milvus 3.0 のバックアップに構築済みインデックスファイルが含まれるようになりました](./release-notes-2612#milvus-30-backups-include-built-index-files)**: Milvus 3.0 を実行するクラスターの新しいバックアップには、構築済みインデックスファイルがすべて含まれます。これにより、復元を短縮できる一方で、バックアップストレージの料金が増加する可能性があります。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[2026年12月7日](./release-notes-2612#manage-application-identities-and-api-keys-with-service-accounts)**

    </div>

    <div>

        - 🔑 **[サービスアカウントによるアプリケーション ID と API キーの管理](./release-notes-2612#manage-application-identities-and-api-keys-with-service-accounts)**: アプリケーションと自動化に専用のアイデンティティを付与し、各サービスアカウントにロールを割り当て、個々のユーザーとは独立してその API キーを管理します。既存のカスタマイズ済み API キーは、値、有効期限、アクセス権を保持したままサービスアカウントにリンクされます。

        - 🚀 **[Dedicated クラスターの作成時に Milvus バージョンを選択する](./release-notes-2612#choose-the-milvus-version-when-creating-a-dedicated-cluster)**: Dedicated クラスターの作成時に、Milvus 2.6（GA）または利用可能な場合は Milvus 3.0（Public Preview）を選択します。GA バージョンがデフォルトで選択されます。

        - 📤 **[プラットフォーム監査ログのダウンロードと転送](./release-notes-2612#download-and-forward-platform-audit-logs)**: エクスポートごとに最大 100,000 件の条件に一致する組織監査レコードをダウンロードできます（クエリごとに最大 90 日間）。また、組織全体のイベントを Amazon S3、Google Cloud Storage、Azure Blob Storage、HTTPS エンドポイントのいずれかの宛先に継続的に転送できます。

        - 📊 **[Lake-Search のアクティビティと使用状況を監視する](./release-notes-2612#monitor-lake-search-activity-and-usage)**: クラスターのアクティビティとリクエストフェーズを確認し、各コンピュートアクティベーションが処理したリクエストを把握し、請求書用に Query CU または Indexing CU の使用状況をエクスポートします。

        - 🪆 **[StructArray サブフィールドのネスト配列とスキーマ変更（Public Preview）](./release-notes-2612#nested-arrays-and-schema-changes-for-structarray-subfields-public-preview)**: スカラー配列サブフィールドを定義し、要素レベルで null 値を許可し、Milvus v3.0.x の Dedicated クラスターで既存の StructArray フィールドに null 許容サブフィールドを追加または削除します。

        - 🗄️ **[Dedicated コレクションを外部コレクションのソースとして使用する（Public Preview）](./release-notes-2612#use-a-dedicated-collection-as-an-external-collection-source-public-preview)**: オブジェクトストレージにエクスポートせずに、Dedicated クラスター内の通常のコレクションをクエリします。ソースクラスターとターゲットの Lake-Search データベースは、同じプロジェクトおよびリージョンに存在する必要があります。

        - 🔐 **[BYOC の暗号化、ストレージ、移行](./release-notes-2612#byoc-encryption-storage-and-migration)**: Terraform の `bucket_info` 設定を使用して Dedicated BYOC クラスターごとに既存の Azure Blob Storage コンテナーを割り当て、ベクトル Transport Service でベクトルデータを移行し、外部ボリュームからデータをインポートします。

        - 🛠️ **[機能強化](./release-notes-2612#enhancements)**:

            - 🌐 プライマリクラスターから Global クラスターにデータをインポートします。

            - 📂 コンソールから Managed Volume にファイルをアップロードします。

            - ⚙️ オフライン移行時に、Capacity-first、Balanced、Precision-first のインデックス構築レベルを選択します。

            - 📈 クラスター一覧からクラスターの負荷とステータスを比較します。

            - ☁️ Microsoft Azure でオブジェクトストレージの外部コレクションをリクエストします。

            - 💰 Lake-Search は、Google Cloud と Microsoft Azure でストレージとストレージリクエストを計測します。

            - 🕐 対象となる Dedicated クラスター（On Request）でコレクションスナップショットをスケジュールし、最大 30 日間保持できます。

            - 🔍 `IS NULL` と `IS NOT NULL` を使用してベクトルの可用性でフィルタリングします。

            - 🧩 Function Chain（Public Preview）を使用して、ベクトル類似度と人気度や鮮度などのシグナルを組み合わせます。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[Nov 30, 2026](./release-notes-2611#lake-search-ga)**

    </div>

    <div>

        - 🚀 Lake-Search が一般提供（GA）になりました。

            - 🗄️ **外部コレクション。** Parquet、Lance、Iceberg データセットに対してその場でインデックスを構築して検索します。外部コレクションを更新して、ソースデータの変更を反映します。詳細については、[外部コレクションの作成](/docs/create-external-collection) を参照してください。

            - 🌊 **Lake-search クラスター。** ベクトル検索とクエリを使用してデータセットを探索します。クラスターはリクエストの到着時に自動的に起動し、設定可能なアイドル期間の経過後にゼロにスケールダウンします。詳細については、[Lake-search クラスターガイド](/docs/create-lake-search-cluster) を参照してください。

            サポートされているリージョンについては、[クラウドプロバイダーとリージョン](/docs/cloud-providers-and-regions) を参照してください。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[Oct 29, 2026](./release-notes-2610#milvus-v30x-public-preview)**

    </div>

    <div>

        - 🐦 **[Milvus v3.0.x Public Preview](./release-notes-2610#milvus-v30x-public-preview)** が Dedicated クラスターで利用可能になりました — コンソールからダウンタイムなしでアップグレードでき、インデックスを再構築する必要はありません:

            - ↕️ **[クエリ](./get-and-scalar-query) と [検索](./single-vector-search) の ORDER BY** — `order_by` と `order_by_fields` を使用して、1 つ以上のスカラーフィールドで結果を並べ替えます。

            - 🧮 **[クエリ集約](./get-and-scalar-query)** — `group_by_fields` で結果をグループ化し、グループごとに `count`、`min`、`max`、`sum`、`avg` をサーバーで計算します。

            - 🗂️ **[検索集約](./search-aggregation)** — ANN 候補をスカラーフィールドでバケットに分類し、代表的なヒットを返します。1 回のリクエストで最大 4 つの集約レベルを使用できます。

            - 🔤 **[正規表現フィルタリング](./pattern-match)** — `VARCHAR` フィールド、JSON 文字列パス、配列要素を `=~` と `!~` 演算子（RE2 構文）でフィルタリングします。

            - 🎯 **[Membership Match フィルタリング](/docs/membership-match)** — コンパクトなバイナリブロブとして送信されるセットのメンバーシップによってエンティティをフィルタリングします。`roaring` は符号付き整数の完全一致（`delete` でも使用可能）、`bloom` は近似一致に使用します。

            - #️⃣ **[MinHash 関数](./minhash-function)** — サーバー側の MinHash 署名を `MINHASH_LSH` インデックスで検索し、外部モデルなしで近似重複の検出と重複排除を行います。

            - 📜 **[TEXT データ型](./use-text-field)** — 65,535 バイトの `VARCHAR` 制限を超える長いテキストを保存し、BM25 全文検索に渡すことができます。

            - 🧩 **[柔軟なスキーマ変更](./add-fields-to-an-existing-collection)** — 既存のコレクションで、再作成せずにフィールドと Function を追加または削除できます。

            - 🪆 **StructArray の機能強化** — より多くのベクトル型をサポートする[要素レベルの検索](./use-array-of-structs)に加え、`MATCH_ANY` や `MATCH_ALL` などの[一致演算子](./struct-array-filtering)を利用できます。

            - ⏳ **[エンティティレベル TTL](./set-collection-ttl)** — `TIMESTAMPTZttl_field` によって個々のエンティティを期限切れにできます。`NULL` は期限切れにならないことを意味します。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[Oct](./release-notes-2610#zero-downtime-migration)[ 19, 2026](./release-notes-2610#zero-downtime-migration)**

    </div>

    <div>

        - 🚚 [Zero Downtime Migration](/docs/zero-downtime-migration) は、ダウンタイムなしで既存の Dedicated クラスターへコレクションを移行し、カットオーバー前に最大 7 日間、増分変更を同期します。

        - 📥 [Data Backfill](/docs/data-backfill) は、プライマリキーを使用して Parquet ファイルから既存エンティティの選択したフィールドを一括更新します。`coalesce`、`overwrite`、`replace` モードに加え、変更がないかを確認する事前チェックを備えています。

        - 🔐 [Google Cloud クラスターでの CMEK](/docs/gcp-kms): `Business Critical` プロジェクトでは、Dedicated クラスターの作成時または暗号化されたバックアップの復元時に、Google Cloud KMS キーを選択できます。

        - 🌍 2 つの[新しい BYOC リージョン](/docs/cloud-providers-and-regions): Google Cloud europe-west9（パリ）と AWS ap-southeast-7（タイ）。

        - 🔑 SSO enforcement では、[Organization Owner を除外](/docs/enforce-sso-in-your-organization)できるようになりました。また、[Ping Identity（PingOne）](/docs/single-sign-on-with-ping-one) が SAML 2.0 経由で SSO オプションに加わりました。

        - ⏱️ [Lake-Search のキープウォームスケジュール](/docs/manage-lake-search-clusters) は毎週の実行時間帯を保持し、コンソールまたは `keepWarm` API オブジェクトで管理します。

        - 📦 [Milvus からの移行](/docs/via-endpoint) では、コレクションごとにインデックス作成をスキップし、後からインデックスを構築できるようになりました。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **Sept 22, 2026**

    </div>

    <div>

        🐦 **Serverless クラスターと Free クラスターが Milvus v3.0.x と互換性を持つようになりました** — Zilliz Cloud は Serverless クラスターを Milvus v3.0.x にアップグレードしたため、次の機能をユーザー側の操作なしで利用できます:

        - [検索集約](/docs/search-aggregation)

        - [検索](/docs/single-vector-search#sort-search-results-by-scalar-fields)と[クエリ](/docs/get-and-scalar-query#sort-query-results)の並べ替え

        - [クエリ集約](/docs/get-and-scalar-query#aggregate-query-results)

        - [正規表現フィルタリング](/docs/pattern-match#use-regex)

        - StructArray フィールドの[要素レベルの検索](/docs/search-with-struct-array#run-element-level-search)と[一致演算子](/docs/struct-array-filtering)

        - [MinHash 関数](/docs/minhash-function)

        - [エンティティレベル TTL](/docs/set-collection-ttl#set-entity-level-ttl)

        - 既存のコレクションからの[フィールドと関数の削除](/docs/add-fields-to-an-existing-collection#drop-fields-from-an-existing-collection)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **Sept 3, 2026**

    </div>

    <div>

        - 🔐 **強化された[アクセス制御](/docs/access-control-overview)** — 組織ロールとプロジェクトロールを分離し、カスタムプロジェクトロールを作成し、IdP と同期されたグループにロールを割り当て、[SCIM を使用してユーザーとグループをプロビジョニング](/docs/scim-provisioning-overview)し、API を介してロールを管理します。

        - 🐢 **Dedicated クラスターのスローログ** — 低速な検索、ハイブリッド検索、クエリのリクエストをキャプチャし、ログを分析用に独自のオブジェクトストレージへ配信します。

        - 📈 **クラスター作成時にレプリカとオートスケーリングを構成** — Dedicated クラスターまたは Global クラスターの作成時に、[レプリカ数と Query CU](/docs/create-cluster) のオートスケーリング範囲を設定します。

        - 🌎 **リージョンを考慮したプロジェクトナビゲーション** — [プロジェクト](/docs/manage-projects)のリソースをリージョンごとに管理し、リージョンの追加と削除をより簡単にできるようにし、マルチリージョンプロジェクトでのクラスター作成を合理化します。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **Aug 6, 2026**

    </div>

    <div>

        - **新しいリージョン**: 🇯🇵 東京（日本、GCP）

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **Aug 3, 2026**

    </div>

    <div>

        - **新しいリージョン**: 🇬🇧 ロンドン（英国、AWS）

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[July 15, 2026](./release-notes-2607#byoc-supports-storage-integrations-and-external-volumes)**

    </div>

    <div>

        - 💾 [ストレージ統合](/docs/byoc/integrate-with-aws-s3)と[外部ボリューム](/docs/byoc/external-volume)が BYOC プロジェクトで利用可能になりました。

        - 📈 Lake-Search の[コレクションレベルメトリクス](/docs/metrics-alerts-reference)が公開されました。

        - 💳 Lake-Search と外部ボリュームで料金が発生するようになりました。内訳については、[Lake-Search Cost](/docs/lake-search-cost) と [ストレージリクエストコスト](/docs/storage-request-cost) を参照してください。

        - 💻 [プログラム可能なストレージ統合](/reference/restful/storage-integration-operations-v2)が RESTful API を通じて利用できます。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[July 6, 2026](./release-notes-2607)**

    </div>

    <div>

        - 🔒 Zilliz Cloud の **Bring Your Own Cloud Infrastructure (BYOC-I)** が **Google Cloud Platform (GCP)** をサポートするようになりました。詳細については、ステップバイステップの手順ガイドとして [GCP への BYOC-I のデプロイ](/docs/byoc/deploy-byoc-i-gcp)、IaC 自動化として [Terraform Provider](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs) を参照してください。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[June 24, 2026](./release-notes-2606)**

    </div>

    <div>

        - 💾 高度にカスタマイズされたバックアップサイクルをオーケストレーションできるようになりました。詳細については、[自動バックアップのスケジュール](/docs/schedule-automatic-backups) を参照してください。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[June 17, 2026](./release-notes-2606)**

    </div>

    <div>

        - 💾 クラスターを復元する際に、互換性のある Milvus バージョンを指定できるようになりました。詳細については、[バックアップファイルからの復元](/docs/restore-from-backup-files) と [リサイクルビンの使用](/docs/use-recycle-bin) を参照してください。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[June 3, 2026](./release-notes-2606#nullable-vector)**

    </div>

    <div>

        - 📅 ベクトルフィールドが `nullable` 属性をサポートするようになり、既存のコレクションに新しいベクトルフィールドを追加できるようになりました。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[May 13, 2026](./release-notes-2605#byoc-multi-dataplane-support)**

    </div>

    <div>

        - 🔒 BYOC プロジェクトでは、異なるリージョンにある複数のデータプレーンを使用できます。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[May 7, 2026](./release-notes-2605)**

    </div>

    <div>

        - 🏠 Zilliz Cloud は、ベクトルデータベース製品から Lake-Search プラットフォームへ進化し、次の主要な機能を提供します：

            - [Lake-Search での検索](/docs/quick-start-to-lake-search)

            - [外部データレイク検索](/docs/quick-start-to-external-data-lake-search)

        - 🐦 Milvus v3.0.x が Zilliz Cloud の Lake-Search 向けに Private Review に入り、次の機能を提供します：

            - [外部コレクションとバックフィル](./create-external-collection)

            - [Nullable ベクトル](./nullable-fields)

            - [埋め込みリスト検索とフィルタリング](./use-array-of-structs),

            - [MinHash 関数](./minhash-function)

            - [検索](./single-vector-search#single-vector-search)と[クエリ](./get-and-scalar-query#sort-query-results)の並べ替え

            - [スナップショット](./snapshots)

            - [エンティティ TTL](./set-collection-ttl)

            - Force merge

            - カスタム辞書とトークナイザー

            - Spark のセマンティック重複排除と異常検出

        - 💾 インポート、移行、外部コレクションワークフロー向けの読み取り専用[外部ボリューム](/docs/external-volume)が利用可能になりました。

        - 🔍︎ コレクションレベルの[大規模 top-K](/docs/use-large-topk)が利用可能になり、有効化されたコレクションでは返されるエンティティの最大数が 16,384 から 1,000,000 に拡大されます

        - 🗺️ [プロジェクトでリージョン制約を利用できるようになり](/docs/manage-projects)、企業がデータレジデンシーを管理し、リージョンデータプレーンへのアクセスを明示的に維持できるようにします。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **April 27, 2026**

    </div>

    <div>

        - **新しいリージョン**: 🇰🇷 ソウル（韓国、AWS）

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[April](./release-notes-2604)[ 11, 2026](./release-notes-2604)**

    </div>

    <div>

        - [🌎 Global クラスター](/docs/global-cluster-explained) は、改良されたプラットフォーム機能により、リージョン単位の災害復旧における障害を完全にサポートするようになりました。

        - 📈 [よりきめ細かなメトリクスがコレクションレベルで利用可能になりました](/docs/metrics-alerts-reference)。

        - 📋 [アクセスログ](/docs/access-log-overview) はパブリックプレビューで利用できます。

        - ⚙️ [メンテナンスウィンドウ](/docs/organization-settings)が再設計され、より予測可能なアップグレードスケジュールと事前通知を提供します。

        - 👥 新しい[クラスター管理者](/docs/manage-platform-roles)ロールにより、チームメンバーはプロジェクトレベルの完全な管理者権限なしで特定のクラスターに運用アクセスできます。

        - 💾 階層型ストレージが BYOC プロジェクトのクラスターで利用可能になりました。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[February 9](./release-notes-2602#sso-enforcement)[, 2026](./release-notes-2602#sso-enforcement)**

    </div>

    <div>

        - 🔐 [SSO の適用](/docs/enforce-sso-in-your-organization) により、非 SSO 認証からのアクセスを制限します。

        - 👥 クラスターレベルのアクセス制御を[組織](/docs/manage-platform-roles)[および](/docs/manage-platform-roles)[プロジェクト](/docs/manage-platform-roles)レベルで構成し、きめ細かなデータアクセスを実現します。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[February 4](./release-notes-2602#new-region-aws-ireland)[, 2026](./release-notes-2602#new-region-aws-ireland)**

    </div>

    <div>

        - **新しいリージョン**: 🇮🇪 AWS アイルランド（eu-west-1）

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[January 29, 2026](./release-notes-2601#another-milvus-v26x-new-feature)**

    </div>

    <div>

        - 🚀   もう 1 つの新しい Milvus v2.6.x 機能が Zilliz Cloud で利用可能になりました

            - [プライマリキー検索](./primary-key-search)

        - 🔒 BYOC-I が [Microsoft Azure](/docs/byoc/deploy-byoc-i-azure) で利用可能になりました。

        - 🔐 [カスタマーマネージド暗号化キー](/docs/cmek) は、Zilliz Cloud クラスター内の保存データの暗号化に利用できます。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[January 15, 2026](./release-notes-2601)**

    </div>

    <div>

        - 🚀   新しい Milvus v2.6.x 機能が Zilliz Cloud で利用可能になりました

            - [TIMESTAMPTZ フィールド](./use-timestamptz-field)

            - [テキストハイライター](./text-highlighter)

        - 🤖 [OpenAI](./openai)、[Voyage AI](./voyage-ai)、[Cohere](./cohere) などのモデルベースの埋め込み関数、および [Cohere reranker](./cohere-model-ranker) や [Voyage AI reranker](./voyage-ai-model-ranker) などの再ランキング関数をパブリックプレビューで利用できます。

        - 🤖 ホスト型モデルをプライベートプレビューで利用できます。

        - 🛠️ インテリジェントな[動的レプリカオートスケーリング](/docs/auto-scaling)。

        - 📅 使い慣れた cron 設定を備えた高度な[スケジュールスケーリング](/docs/scheduled-scaling)。

        - 🌎 [Global クラスター](/docs/global-cluster-explained) が利用可能になりました。利用するには、[お問い合わせ](https://support.zilliz.com/hc/en-us) ください。

        - ☁️ BYOC は次の機能強化により、より使いやすくなりました:

            - [手動スケーリング](/docs/manual-scaling)、[オートスケーリング](/docs/auto-scaling)、[スケジュールスケーリング](/docs/scheduled-scaling) など、オートスケーリングの全機能。

            - [テクニカルサポートのアクセス制御](/docs/byoc/deploy-byoc-aws#technical-support-access)

    </div>

</Grid>

## 2025\{#2025}

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[December 26, 2025](./release-notes-2512#milvus-v26-ga)**

    </div>

    <div>

        - 🚀   Milvus v2.6.x が一般提供（GA）になりました

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,75">

    <div>

        **[December 1, 2025](./release-notes-2512#volume-ga-formerly-stage)**

    </div>

    <div>

        - 📦  Stage は [Volume](/docs/managed-volume) に名前が変更され、GA になりました

        - [🔐  組織レベルの IP ホワイトリスト](/docs/setup-console-ip-allowlist) が利用可能になりました。

        - [🔐  TOTP ベースの MFA](/docs/multi-factor-auth)が利用可能になりました

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[November 6, 2025](./release-notes-2511#business-critical-plan-availability)**

    </div>

    <div>

        - 🚀  Milvus v2.6.x が Zilliz Cloud でより多くのデータ型に対応して利用可能になりました:

            - [Geometry](./use-geometry-field)、および

            - [Array of Structs](./use-array-of-structs)

        - 🔍  [移行](/docs/via-endpoint) 中に全文検索機能を利用できるようになりました。

        - ⏰  [通知間隔](/docs/manage-project-alerts)をカスタマイズして、繰り返されるアラートを抑制します。

        - 🔧  [既存のコレクションで動的フィールドを有効にできます](./modify-collections#example-5-enable-dynamic-field)。コレクションを再作成する必要はありません。

        - 💳  サブスクリプションプランはプロジェクトレベルに移行され、クラスターには複数のデプロイオプションが用意されています。詳細については、[プランの詳細比較](/docs/select-zilliz-cloud-service-plans)を参照してください。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,75">

    <div>

        **[October 9, 2025](./release-notes-2510#milvus-v26x-public-preview)**

    </div>

    <div>

        - 🚀  Milvus v2.6.x が Zilliz Cloud で利用可能になりました

            - ダウンタイムなしの[フィールド追加](./add-fields-to-an-existing-collection)

            - [多言語アナライザー](./multi-language-analyzers)と[フレーズ一致](./phrase-match)による強化された全文検索

            - [JSON インデックス](./json-indexing)と[Shredding](./json-shredding)による JSON フィルタリングの高速化

            - 検索結果を改善するための[Boost ranker](./boost-ranker)と[Decay ranker](./decay-ranker-oveview)

            - [INT8_VECTOR データ型](./use-dense-vector)のサポート

        - 💾  拡張容量クラスター向けの階層型ストレージのアップグレード

        - 事業継続戦略のための[🔄 クロスリージョンバックアップ](/docs/backup-to-other-regions)

        - シナリオに合わせてインデックス設定を調整できる[⚙️ インデックス構築レベル](/docs/tune-index-build-level)

        - 🚧 Pipelines は非推奨になりました

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[August 20, 2025](./release-notes-2508#autoscaling-upgrade)**

    </div>

    <div>

        - 📈  設定を簡素化した[オートスケーリングのアップグレード](/docs/auto-scaling)

        - [📋  監査ログ](/docs/audit-logs) が一般提供になりました

        - [🔐  SSO](/docs/single-sign-on) のエクスペリエンスが向上しました。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[August 13, 2025](./release-notes-2508#support-aws-sydney-region)**

    </div>

    <div>

        - **新しいリージョン**: 🇦🇺 AWS シドニー（ap-southeast-2）

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[July 15, 2025](./release-notes-2180)**

    </div>

    <div>

        - 🔗  スキーマ進化のためのデータマージ API。

        - 📦  移行とデータインポートのための共有ステージングレイヤーとしての [Stage](/docs/managed-volume)

        - 📅  [スケジュールベースのクラスターオートスケーリング](/docs/scheduled-scaling)

        - クラスターの[🔄  部分復元](/docs/restore-from-backup-files)

        - Zilliz Cloud コンソールでの[⚙️  JSON インデックス](./json-indexing)設定

        - 📊  BYOC プロジェクトのクォータ設定

        - 🔐  クラスター復元時の RBAC 設定の復元

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[June 9, 2025](./release-notes-2170)**

    </div>

    <div>

        - 📚  [移行ドキュメントとベストプラクティス](/docs/migrate-between-clusters) をリファクタリングしました。

        - [🚨  ポリシーベースのアラート](/docs/manage-project-alerts)により、きめ細かく柔軟なモニタリングを実現できます。

        - Zilliz Cloud コンソールでの ⚙️  mmap 設定

        - ☁️  BYOC が Google Cloud Platform（GCP）で利用可能になりました

        - 🤖  コマンドに対応する、よく設計された AI アシスタント

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[April 24, 2025](./release-notes-2150)**

    </div>

    <div>

        - ⚙️  BYOC プロジェクトのインスタンス設定と AWS PrivateLink サポート

        - [JSON インデックス](./json-indexing)を使用した JSON フィールドのきめ細かなフィルタリング

        - 🛠️  RESTful API を使用して[クラスターのレプリカ数を変更](/reference/restful/modify-cluster-replica-v2)します。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[March 27, 2025](./release-notes-2140)**

    </div>

    <div>

        - 🔒 BYOC-I による完全なデータ主権

        - [📋  クラスターの監査ログ](/docs/audit-logs) が利用可能になりました

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[January 27, 2025](./release-notes-2130)**

    </div>

    <div>

        - 🚀  Milvus v2.5.x が Zilliz Cloud で利用可能になりました

        - [🔍  全文検索](./full-text-search)が既存のセマンティック検索機能を補完します

        - [📋  クラスターの監査ログ](/docs/audit-logs) が利用可能になりました

        - セキュリティが強化された[☁️  AWS 上の BYOC](/docs/byoc/deploy-byoc-aws)

    </div>

</Grid>

## 2024\{#2024}

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[December 26, 2024](./release-notes-2120)**

    </div>

    <div>

        - 🎯  [検索レベルを調整](/docs/tune-recall-rate)することによる高い再現率

        - [🔐  コレクションレベルの RBAC サポート](./cluster-privileges#collection-level-privilege-groups)

        - データ容量を拡張するための [💾  mmap](./use-mmap) サポート

        - マルチテナンシー向けの [🗂️  データベース](/docs/database)が利用可能になりました

        - **新しいリージョン**: 🇺🇸 GCP us-central1（アイオワ）

        - [☁️  BYOC](/docs/byoc/deploy-byoc-aws)が AWS で利用可能になりました

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[November 6, 2024](./release-notes-2110)**

    </div>

    <div>

        - 🎨  Zilliz Cloud コンソールをリファクタリングしました

        - 🔄  移行元を拡張したデータ移行:

            - [Qdrant](/docs/migrate-from-qdrant)、

            - [Pinecone](/docs/migrate-from-pinecone)、および

            - [Tencent Cloud](/docs/migrate-from-tencent-cloud)

        - 💳  支払いプロセスを改善し、[請求書ページ](/docs/view-invoice)を再設計しました

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[October 14, 2024](./release-notes-2102)**

    </div>

    <div>

        - [📚  ノートブックギャラリー](https://zilliz.com/learn/milvus-notebooks)が公開されました

        - ⚡  容量を拡張したパフォーマンス最適化クラスター

        - 🔄  [マルチレプリカ](/docs/auto-scaling) が一般提供になりました。

        - **新しいリージョン**: 🇯🇵 AWS 東京（ap-northeast-1）

        - [📊  Prometheus との統合](/docs/prometheus-monitoring)

        - [🔑  Auth0 によるシングルサインオン（SSO）](/docs/single-sign-on)

        - 🎁  AWS Marketplace を使用した無料トライアル

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[September 14, 2024](./release-notes-2100)**

    </div>

    <div>

        - ☁️  Serverless クラスターが一般提供になりました

        - 🔄  [マルチレプリカ](/docs/auto-scaling) がパブリックプレビューで利用可能になりました。

        - 📦  Zilliz Cloud にデータを移行するための移行サービス:

            - [Milvus](/docs/migrate-from-milvus)

            - [Elasticsearch](/docs/migrate-from-elasticsearch)

            - [PostgreSQL](/docs/migrate-from-pgvector)、および

            - [Zilliz Cloud クラスター間](/docs/offline-migration)

        - 🛠️  バックアップ、復元、移行、ジョブ管理用の RESTful API エンドポイント

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[July 23, 2024](./release-notes-291)**

    </div>

    <div>

        - 🛠️  RESTful API エンドポイントをリファクタリングしました

        - 🤖  情報を簡単に取得できるチャットボット

        - バックアップ、復元、移行、データインポート用の[📋  一元化されたジョブ監視](/docs/job-center)

        - [📈  オートスケーリング](/docs/manage-cluster) がプライベートプレビューで利用可能になりました。

        - 🖼️  画像検索で強化された Pipelines

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[June 18, 2024](./release-notes-290)**

    </div>

    <div>

        - 🚀  Milvus v2.4.x が Zilliz Cloud で利用可能になりました

            - [スパースベクトル](./use-sparse-vector) データ型のサポート

            - Float16 および BFloat16 ベクトルデータ型のサポート

            - [マルチベクトルハイブリッド検索](./hybrid-search)

            - [転置インデックス](./inverted-index-type)と[ファジーマッチ](./basic-filtering-operators#pattern-matching-operators)

            - [グループ化検索](./grouping-search)

            - 改良された MilvusClient インターフェース

        - 📊  Pipelines がトークン使用量を監視するようになりました

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[May 15, 2024](./release-notes-280)**

    </div>

    <div>

        - ☁️  Serverless クラスターがベータ版になりました

        - **新しいリージョン**: 🇩🇪 Azure Germany West Central（フランクフルト）

        - **新しいリージョン**: 🇩🇪 GCP europe-west3（フランクフルト）および 🇺🇸 us-east-4（バージニア）

        - 🧠  テキストパイプラインと画像パイプラインが利用可能になりました

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[April 13, 2024](./release-notes-270)**

    </div>

    <div>

        - [🛒  Azure Marketplace](https://azuremarketplace.microsoft.com/en-us/marketplace/apps/zillizinc1703056661329.zilliz_cloud?tab=PlansAndPrice)が公開されました

        - 🔌  Pipelines がコネクターをサポートするようになりました

        - 🔄  Pipelines が検索パイプライン用の再ランカーを導入しました

        - [📊  RESTful API によるメトリック監視](/reference/restful/query-metrics)が利用可能になりました

        - 🌐  クラウド間の[データインポート](/docs/data-import-zero-to-hero) と [移行](/docs/migrate-between-clusters)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[March 13, 2024](./release-notes-260)**

    </div>

    <div>

        - 🧠  Pipelines がより多くの埋め込みモデルをサポートするようになりました

        - 🎮  コレクションプレイグラウンドが Zilliz Cloud コンソールで利用可能になりました

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[January 18, 2024](./release-notes-250)**

    </div>

    <div>

        - 📥  Parquet ファイルからの[データインポート](/docs/data-import-zero-to-hero)

        - [🔐  API キー](/docs/manage-api-keys) が RBAC の原則に基づいて強化されました

        - 📊  [メトリクスボードとアラートシステム](/docs/metrics-alerts-reference)をリファクタリングしました。

    </div>

</Grid>

## 2023\{#2023}

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[December 11, 2023](./release-notes-240)**

    </div>

    <div>

        - ☁️  Zilliz Cloud が Azure で次のリージョンとともに利用可能になりました:

            - **新しいリージョン**: 🇺🇸  Azure East US

        - 🚀  Pipelines がベータ版で利用可能になりました

        - 🔐  クラスターでの RBAC と認証情報の管理

        - 🛠️  クラスター関連の RESTful API エンドポイント

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[October 17, 2023](./release-notes-230)**

    </div>

    <div>

        - **新しいリージョン**: 🇩🇪 AWS フランクフルト（aws-en-central-1）

        - 🚀  Milvus v2.3.x がパブリックプレビューで利用可能になりました

            - [範囲検索](./range-search)

            - [Upsert](./upsert-entities)

            - [コサイン類似度のメトリックタイプ](./search-metrics-explained)

            - アクセス制御

            - ベクトルをそのまま返す

            - [JSON_CONTAINS フィルター](./json-filtering-operators)

            - [エンティティ数](/docs/count-entities)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[September 27, 2023](./release-notes-221)**

    </div>

    <div>

        - 💰  前払いのサポート

        - **新しいリージョン**: 🇺🇸 AWS US East 1（aws-us-east-1）

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[September 13, 2023](./release-notes-220)**

    </div>

    <div>

        - [🔄  Zilliz Cloud クラスター間のデータ移行](/docs/offline-migration)

        - [🚀  Elasticsearch からの簡単な移行](/docs/migrate-from-elasticsearch)

        - [📥  データインポートの機能強化](/docs/prepare-data-import)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[August 16, 2023](./release-notes-210)**

    </div>

    <div>

        - **新しいリージョン**: 🇸🇬 AWS シンガポール（ap-southeast-1）

        - **新しいリージョン**: 🇸🇬 GCP シンガポール（asia-southeast-1）

        - 🔄  Serverless クラスターから Dedicated クラスターへの移行のサポート

        - 📤  一括挿入のサポート

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[June 11, 2023](./release-notes-200)**

    </div>

    <div>

        - ☁️  Serverless クラスターが利用可能になりました

        - [💰  Zilliz Cloud プラン階層の導入](https://zilliz.com/pricing)

        - 👥  アクセス制御のための組織、コラボレーション、RBAC

        - 🏷️  名前空間用のパーティションキーの導入

        - 📝  動的スキーマが利用可能になりました

        - 📊  新しいデータ型: JSON

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[April 6, 2023](./release-notes-110)**

    </div>

    <div>

        - [💰  料金計算ツール](https://zilliz.com/pricing#calculator)

        - 💾  GCP での[バックアップと復元](/docs/create-backup)

        - [⏰  カスタムタイムゾーン](/docs/organization-settings)

        - [🔄  コレクション名の変更](/docs/manage-collections-console)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[March 6, 2023](./release-notes-100)**

    </div>

    <div>

        - **新しいリージョン**: 🇺🇸 GCP オレゴン（us-west1）

        - ☁️  Zilliz Cloud が [AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-iqbidum7feuio) で利用可能になりました

        - [💾  バックアップと復元](/docs/create-backup) が AWS で利用可能になりました。

        - データ継続性戦略のための[🗑️  リサイクルビン](/docs/use-recycle-bin)

        - 🔄  [Milvus からの移行](/docs/migrate-from-milvus)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[February 13, 2023](./release-notes-011)**

    </div>

    <div>

        - 📧  メール通知

        - 📚  初心者向けのインラインガイダンス

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[January 10, 2023](./release-notes-010)**

    </div>

    <div>

        - 👁️  コレクションのデータプレビュー

        - 初心者がベクトルデータベースに慣れるための 📚  デモデータセット

    </div>

</Grid>

## 2022\{#2022}

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[December 5, 2022](./release-notes-009)**

    </div>

    <div>

        - 🎨  新しいデザインの Zilliz Cloud コンソール

        - **新しいリージョン**: 🇺🇸 AWS オハイオ（us-east-2）

        - 🔐  [Private Link](/docs/setup-a-private-link-aws) が利用可能になりました。

        - 📥  [データインポート](/docs/data-import-zero-to-hero)が利用可能になりました

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[November 18, 2022](./release-notes-008)**

    </div>

    <div>

        - 🚀  Zilliz Cloud が招待なしで一般公開されました

        - ⚡  容量最適化 CU が利用可能になりました

        - 📊  QPS とクエリレイテンシ用のリソースモニター

        - 🛠️  インデックス作成を簡素化する AUTOINDEX

        - ⚡  ユーザーエクスペリエンス向上のための UI パフォーマンスの最適化

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **September 15, 2022**

    </div>

    <div>

        - 🎨  コレクションビューをリファクタリングしました

        - 🔍  ベクトル検索ビューをリファクタリングしました

        - 🧑‍💻  Google でのサインアップが利用可能になりました

        - [⚙️  システムメンテナンス設定](/docs/organization-settings)が利用可能になりました

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **August 30, 2022**

    </div>

    <div>

        - 📊  より大規模な標準ベクトルデータベース。

        - ⚙️  Cloud UI でのコレクションの管理。

        - ⚙️  Cloud UI でのインデックスの管理。

        - 🔍  Cloud UI でのベクトル検索の実行。

        - 🔐  セキュリティ上の理由から、デフォルトでインターネットからのデータベースアクセスを無効化します。

        - 🔐  ホワイトリスト設定のエクスペリエンスを改善します。

        - 💰  クレジットをサポートします。

        - 🚀  より良いインタラクションのための Cloud UI の改善。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **August 1, 2022**

    </div>

    <div>

        - 👁️  Cloud UI でのコレクションの表示。

        - 👁️  Cloud UI でのコレクションスキーマの表示。

        - ➕  Cloud UI でのコレクションの作成。

        - ➖  Cloud UI でのコレクションの削除。

        - 👁️  Cloud UI でのインデックスの表示。

        - 🚀  より良いインタラクションのための Cloud UI。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **July 22, 2022**

    </div>

    <div>

        - **新しいリージョン**: 🇺🇸 AWS オレゴン（us-west-2）

        - ✅  Milvus のすべてのコア機能をサポートします。

        - ⏸️  ベクトルデータベースの一時停止と再開をサポートします。

        - 📊  基本的なベクトルデータベースメトリクスの表示をサポートします。

        - 👥  データベースユーザー管理をサポートします。

        - ➕  複数のプロジェクトの作成をサポートします。

        - 🔐  プロジェクトレベルでの IP ホワイトリスト設定をサポートします。

        - 👁️  ユーザーの操作イベントの表示をサポートします。

        - 🔐  メールによる MFA の有効化をサポートします。

    </div>

</Grid>
