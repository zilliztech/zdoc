---
title: " 2025年11月のリリースノート  | Cloud"
slug: /release-notes-2511
sidebar_label: "2025年11月"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "（プレースホルダー） | Cloud"
type: origin
token: CK0ewQWC2iz6lakP0kscqogbnGh
sidebar_position: 13
displayed_sidebar: releasesSidebar

---

import Admonition from '@theme/Admonition';


import Grid from '@site/src/components/Grid';

#  2025年11月のリリースノート 

<Grid columnSize="2" widthRatios="16,83">

    <div>

        **2025-11-06**

    </div>

    <div>

        ## Business Critical プランの提供開始\{#business-critical-plan-availability}

        Zilliz Cloud は、最高水準のセキュリティ、コンプライアンス、可用性を必要とする組織向けに、**Business Critical** プランを提供するようになりました。既存の HIPAA および SOC 2 Type II への準拠準備に加え、このプランでは、Global クラスター、自動フェイルオーバーを備えたマルチリージョンレプリケーション、ポイントインタイムリカバリ（PITR）などの高度な機能を提供し、グローバル規模でより強固なデータ保護、規制への適合、運用レジリエンスを実現します。詳細の確認や、このプランがお使いの環境に適しているかの評価については、[お問い合わせください](https://zilliz.com/contact-sales)。

        ## Milvus v2.6.x の新機能\{#milvus-v26x-new-features}

        - **Geometry データ型のサポート** — 地理空間検索、ジオフェンシング、ルーティング、地図ベースのアプリケーション向けに、複雑な空間シェイプ（POINT、LINESTRING、POLYGON）を保存およびクエリできます。詳細は、[Geometry Field](./use-geometry-field) を参照してください。

        - **Struct データ型のサポート** — ネストされた複数属性のレコードをより自然にモデル化し、スキーマ設計を簡素化するとともに、メタデータが豊富な AI ワークロードでのクエリを改善します。詳細は、[StructArray の概要](./use-array-of-structs) を参照してください。

        - **既存のコレクションで Dynamic Field を有効化** — コレクションを再作成せずに Dynamic Field のサポートを有効にできるため、ビジネス属性の変化に合わせてスキーマを柔軟に変更できます。詳細は、[コレクションの変更](./modify-collections#example-5-enable-dynamic-field) を参照してください。

        - **Loading ステータスでのスカラーインデックス削除をサポート** — コレクションが Loading ステータスの間も、スカラーインデックスの削除と再構築を可能にします。

        ## プランのプロジェクトレベルへの移行\{#plan-moved-to-the-project-level}

        今回のリリースにより、サブスクリプションプランは、クラスターレベルではなく **Project** レベルで管理されるようになりました。これにより、構成の一貫性が向上し、機能ガバナンスが簡素化されます。特に、複数のクラスターを運用する組織に有効です。

        既存のワークロード、機能、課金は変更されず、構成の更新も必要ありません。

        今後は、**新しいプロジェクト**でプラン（Standard、Enterprise、Business Critical）の選択が必要になり、**クラスター**ではデプロイオプション（Free、Serverless、Dedicated）を選択するようになります。

        詳細は、[プランの詳細比較](/docs/select-zilliz-cloud-service-plans) を参照してください。

        ## 機能強化\{#enhancements}

        - **全文検索を可能にする移行サポート** - 一般的なベクトルデータベースから移行する際に、BM25 関数を有効にして、Milvus が提供する全文検索機能を最大限に活用できるようになりました。詳細は、[エンドポイント経由での Milvus から Zilliz Cloud への移行](./via-endpoint#getting-started) および [外部移行の基本](./external-migration-basics#configure-full-text-search-for-text-data) を参照してください。

        - <strong>アラートの通知間隔設定をサポート -</strong> 進行中のアラートの通知間隔をカスタマイズして、煩わしくなりすぎずに確実に気付けるようにできます。新しいアラートはデフォルトで 1 時間間隔になります。詳細は、[プロジェクトアラートの管理](/docs/manage-project-alerts) を参照してください。

    </div>

</Grid>
