---
title: "2025年12月 リリースノート | Cloud"
slug: /release-notes-2512
sidebar_label: "2025年12月"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "（プレースホルダー） | Cloud"
type: origin
token: LX0RwtoEEihhNukmt1DcSQGfnjb
sidebar_position: 12
displayed_sidebar: releasesSidebar

---

import Admonition from '@theme/Admonition';


import Grid from '@site/src/components/Grid';

# 2025年12月 リリースノート

<Grid columnSize="2" widthRatios="16,83">

    <div>

        **2025-12-26**

    </div>

    <div>

        ## Milvus v2.6 GA\{#milvus-v26-ga}

        このリリースは Milvus v2.6.x の GA マイルストーンであり、Zilliz Cloud 上で本番環境に対応した安定性と全機能のサポートを実現します。Geometry、Struct、TimestampTz データ型、ダウンタイムなしのフィールド追加、強化された全文検索、高速化された JSON フィルタリング、新しいリランキング関数、INT8 ベクトルのサポート、部分アップサート、MINHASH_LSH インデックスが含まれます。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="16,83">

    <div>

        **2025-12-10**

    </div>

    <div>

        ## 機能強化\{#enhancements}

        - Milvus Endpoint の移行で Geometry データ型と Struct データ型がサポートされるようになり、空間形状や深くネストされた属性を持つコレクションをシームレスに移行できるようになりました。

        - 請求コンソールに Advance 残高が表示されるようになり、前払いの使用状況と残高をより明確に確認できるようになりました。

        - RESTful API で Auto Scaling 構成がサポートされるようになり、クラスターの伸縮ポリシーをプログラムから管理できるようになりました。

        - Job Center では、ジョブのステータスと実行段階をより明確に把握できるよう、より詳細な進捗情報を提供します。

        - 登録フローが簡素化されたフォームで最適化され、オンボーディングの効率と全体的なユーザーエクスペリエンスが向上しました。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="16,83">

    <div>

        **2025-12-01**

    </div>

    <div>

        ## ボリューム GA（旧 Stage）\{#volume-ga-formerly-stage}

        **Stage が GA に到達し**、正式に **ボリューム** へ名称変更されたことをお知らせできることを嬉しく思います。ボリュームは、構造化テーブルまたは非構造化データファイルのコレクションを格納するマネージドオブジェクトストアであり、Zilliz Cloud におけるスケーラブルなデータオンボーディングと ETL ワークフローのための統合データレイヤーとして機能します。

        この GA リリースの新機能は次のとおりです。

        - **ボリュームレベルの RBAC** 

            read/write 権限に対する、きめ細かなロールベースのアクセス制御です。

        - **コンソールでのサポート**

            Zilliz Cloud コンソールでボリュームを直接作成、管理、監視できます。

        - **GCP のサポート** 

            ボリュームは **AWS および GCP** をサポートするようになり、マルチクラウドの柔軟性を実現します。

        GA に伴い、ボリュームは無料トライアルボリュームと従量課金ボリュームの 2 つの課金モードをサポートするようになりました。従量課金ボリュームでは、ストレージ使用量に基づく課金が開始されます。

        詳細は、[マネージドボリューム](/docs/managed-volume) を参照してください。

        ## 組織レベルの IP アクセス許可リスト\{#organization-level-ip-access-allowlist}

        セキュリティを強化し、エンタープライズのコンプライアンス要件を満たすため、Zilliz Cloud は Enterprise プランと Business Critical プランで組織レベルの IP アクセス許可リストをサポートするようになりました。

        - **詳細なアクセス制御** 

            組織のオーナーは、コンソールアクセス用の信頼できる IPv4 アドレスまたは CIDR 範囲を定義できます。承認されていないソースからのトラフィックはブロックされます。

        - **包括的な監査**

            許可リストのライフサイクルイベント（有効化、無効化、ルールの変更）はすべて、Platform Audit Logs に記録されます。

        詳細は、[コンソール IP 許可リストの設定](/docs/setup-console-ip-allowlist) を参照してください。

        ## MFA セキュリティアップグレード：\{#mfa-security-upgrade}

        Zilliz Cloud は **TOTP ベースの MFA**（例：Google/Microsoft Authenticator）をサポートするようになり、メールベースの認証より強力な保護を提供します。

        - **組織レベルの適用**: Enterprise プランの管理者は、コンプライアンス基準を確保するために、組織の全メンバーに必須の MFA ポリシーを適用できるようになりました。

        - **レガシー移行**: メールのみの MFA は非推奨になります。既存のユーザーには、認証アプリへの移行が求められます。

        詳細は、[MFA](/docs/multi-factor-auth) を参照してください。

    </div>

</Grid>
