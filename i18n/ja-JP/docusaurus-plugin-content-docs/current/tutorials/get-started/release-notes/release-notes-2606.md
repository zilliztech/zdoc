---
title: "2026年6月 リリースノート | Cloud"
slug: /release-notes-2606
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "（プレースホルダー） | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-2606
sidebar_label: "2026年6月"
sidebar_position: 7
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-2606/source.md"

---

import Admonition from '@theme/Admonition';
import Grid from '@site/src/components/Grid';

# 2026年6月 リリースノート

<Grid columnSize="2" widthRatios="15,84">

    <div>

        **2026-06-24**

    </div>

    <div>

        ## 機能強化

        バックアップシステムをアップグレードし、高度にカスタマイズされたバックアップサイクルを編成できるようにしました。ビジネスニーズに合わせた高度なスケジューリングオプションを使用して、バックアップポリシーを定義できるようになりました。

        - **マルチスケジュールロジック:** 単一のポリシー内で複数の独立したスケジュールを構成し、重ねて設定できます。これにより、異なるバックアップ頻度（例：ピーク時は毎時、オフピーク時は毎日）を組み合わせて、Recovery Point Objective（RPO）を最適化できます。

        - **高度な Cron スケジューリング:** 基本的な日次ルーティンを超え、業界標準の Cron 構文（例：`0 9 * * 1-5`）を使用して、月末にのみバックアップを実行するなど、複雑なバックアップポリシーを定義できます。

        詳細については、[自動バックアップをスケジュールする](/docs/schedule-automatic-backups) を参照してください。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="15,84">

    <div>

        **2026-06-17**

    </div>

    <div>

        ## 機能強化

        - **特定のメジャーバージョンへのリストア** — 過去 30 日以内に作成したバックアップからクラスターをリストアする際に、リストア先の Milvus メジャーバージョンを選択できるようになりました。たとえば、2.5.x のバックアップを新しい 2.5.x クラスターにリストアでき、2.6.x へのアップグレードを強制されることはありません。これは、バージョンの整合性が重要な災害復旧シナリオで不可欠です。詳細については、[バックアップファイルからのリストア](/docs/restore-from-backup-files) および [ごみ箱の使用](/docs/use-recycle-bin) を参照してください。

        - **クラスター、プロジェクト、API キーの説明フィールド** — Web コンソールと REST API の両方を通じて、クラスターとプロジェクトの説明を追加および更新できるようになりました。API キーの説明は現在 Web コンソールでのみサポートされており、大規模なリソースの整理と識別が容易になります。

        - **コンソールでのマルチベクトル検索** — Zilliz Cloud コンソールの Search ページでマルチベクトル検索がサポートされるようになり、UI から直接、複数のベクトルフィールドにわたるハイブリッド検索を実行できます。

        - **請求メトリクスの Usage ビュー** — 請求で Usage ビューがサポートされるようになり、Serverless vCU の read/write 使用量など、請求カテゴリ別に従量使用量の傾向を追跡できます。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="14,85">

    <div>

        **2026-06-03**

    </div>

    <div>

        ## Nullable ベクトル\{#nullable-vector}

        ベクトルフィールドは `nullable` 属性をサポートするようになり、既存のコレクションに新しいベクトルフィールドを追加できるようになりました。これは多くのお客様が待ち望んでいた機能です。Nullable ベクトルを使用すると、コレクション作成後にベクトル列を追加してスキーマを進化させ、コレクションを完全に稼働させたまま、自分のペースで埋め込みをバックフィルできます。

        <Admonition type="info" title="Notes">

        Nullable ベクトルは、Serving クラスターで最新の Milvus 2.6.x バージョンが必要です。Milvus 3.0.x を実行している Lake-Search では、この機能がすでにサポートされています。

        </Admonition>

        これは、`FLOAT_VECTOR`、`FLOAT16_VECTOR`、`BFLOAT16_VECTOR`、`INT8_VECTOR`、`BINARY_VECTOR`、および `SPARSE_FLOAT_VECTOR` の 6 種類すべてのベクトル型に適用されます。主なポイントは次のとおりです。

        - **既存のコレクションへのベクトルフィールドの追加** — `AddCollectionField` を使用して、既存データを再構築することなく、新しい Nullable ベクトル列をオンラインで追加できます。既存のエンティティは NULL ベクトルで始まり、段階的にバックフィルできます。

        - **検索からの自動除外** — NULL ベクトルは、ベクトルインデックスの構築時および検索時に自動的にスキップされるため、検索品質に影響しません。

        - **ほぼゼロのストレージ** — NULL ベクトルは実質的にストレージを消費しないため、埋め込みがまだ利用できないエンティティをコスト効率よく保存できます。

        - **ワークフロー全体の対応** — Nullable ベクトルは、Create コレクション、Add Field、Data Preview、Import、Backup & Restore、および Migration の各ワークフローでサポートされています。

        詳細については、[Nullable フィールド](./nullable-fields) および [既存のコレクションへのフィールドの追加](./add-fields-to-an-existing-collection) を参照してください。

        ## 機能強化

        - **Lake-Search での Private Endpoint サポート** — Lake-Search は、Lake-Search ワークロード内の Search に、安全なプライベートネットワーク経由でアクセスできる Private Endpoint をサポートするようになりました。セットアップは Serving クラスターと同じワークフローに従います。詳細については、[PrivateLink の設定（AWS）](/docs/setup-a-private-link-aws) を参照してください。

        - **Data Preview の強化** — Data Preview ページで、個々のレコードをその場で編集する upsert、10、50、100 件のサンプルレコードのワンクリック挿入、および大規模なデータセットをよりスムーズに移動するための無限ページングがサポートされるようになりました。

        - **コレクション作成: フィールドセクションの再設計** — フィールド設定用のより直感的なレイアウトにより、スキーマのセットアップがより迅速かつ簡単になりました。詳細については、コレクションの管理（コンソール）の「コレクションの作成 - コレクションスキーマ」セクションを参照してください。

    </div>

</Grid>
