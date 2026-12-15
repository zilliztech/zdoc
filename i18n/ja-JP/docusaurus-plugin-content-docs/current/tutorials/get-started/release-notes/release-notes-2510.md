---
title: " 2025年10月 リリースノート | Cloud"
slug: /release-notes-2510
sidebar_label: "2025年10月"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "（プレースホルダー） | Cloud"
type: origin
token: PmaowiSUaiTa8ckPMYJcqdRYnQg
sidebar_position: 14
displayed_sidebar: releasesSidebar

---

import Admonition from '@theme/Admonition';


import Grid from '@site/src/components/Grid';

#  2025年10月 リリースノート

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **2025-10-09**

    </div>

    <div>

        ## Milvus v2.6.x パブリックプレビュー\{#milvus-v26x-public-preview}

        今回のリリースにより、**Milvus v2.6.x クラスター** が Zilliz Cloud で **パブリックプレビュー** として利用可能になりました。安定性、効率性、柔軟性を向上させる複数の機能強化と最適化を備えています。

        - **ダウンタイムなしのフィールド追加** — スキーマの回避策を使用せずに、新しいフィールドを稼働中のコレクションに追加できます。詳細については、[既存のコレクションへのフィールドの追加](./add-fields-to-an-existing-collection) を参照してください。

        - **全文検索の強化** — Elasticsearch と比べて最大 **4 倍高速** で、多言語サポートとフレーズ一致機能を備えています。詳細については、[多言語アナライザー](./multi-language-analyzers)、[フレーズ一致](./phrase-match)、および [ユースケースに適したアナライザーの選択](./choose-the-right-analyzer-for-your-use-case) を参照してください。

        - **JSON フィルタリングの高速化** — **JSON インデックス作成** と **shredding** により、複雑でネストされたメタデータクエリを最大 **100 倍高速** に実行できます。詳細については、[JSON インデックス作成](./json-indexing) と [JSON Shredding](./json-shredding) を参照してください。

        - **新しい再ランキング関数** — **Boost Ranker** と **Decay Ranker** は、意味的類似性と文脈上の関連性を組み合わせて検索結果を改善します。詳細については、[Boost Ranker](./boost-ranker) と [Decay Ranker の概要](./decay-ranker-oveview) を参照してください。

        - **INT8 ベクトルサポート** — 軽量なディープラーニング推論向けに、量子化されたベクトルを保存できます。詳細については、[Dense ベクトル](./use-dense-vector) を参照してください。

        - **MINHASH_LSH インデックス** — MinHash と Locality-Sensitive Hashing を活用して、大規模な重複排除と類似性チェックを効率的に実行できます。この機能は **プライベートプレビュー** で利用できます。ご関心がある場合は、[お問い合わせ](https://support.zilliz.com/hc/en-us) ください。詳細については、[MINHASH_LSH](./minhash-lsh) を参照してください。

        - **部分的な upsert** — レコード全体を書き換えることなく、特定のフィールドを更新できます。詳細については、[エンティティの Upsert](./upsert-entities#upsert-in-merge-mode) を参照してください。

        **パブリックプレビュー** を有効にするには、Zilliz Cloud コンソールの **クラスター Overview** ページで **Try Preview Features** を選択して、クラスターを Milvus v2.6.x にアップグレードします。アップグレード後も、Milvus v2.5.x の機能は引き続き利用できます。

        ## Tiered Storage のアップグレード\{#tiered-storage-upgrade}

        Zilliz Cloud の Tiered Storage がアップグレードされ、パフォーマンスとコスト効率が最適化されました。現在、すべての Extended Capacity クラスターは新しいアーキテクチャに移行されており、以下の主な改善点を提供します。

        - **スマートデータ管理**: アクセスパターンに基づいて、Hot（メモリ）、Warm（SSD）、Cold（オブジェクトストレージ）の各ティア間でデータを自動的に移動し、パフォーマンスとコスト効率の両方を向上させます。

        - **キャッシュヒット率の向上**: キャッシュヒット率は 90% を超え、大半のクエリはより高速なティアから処理されます。

        - **コスト削減**: コンピュートコストは 25% 削減され、ストレージコストは 1 GB あたり月額 &#36;0.30 から &#36;0.04 へ 87% 低下します。10 TB のデータセットでは、高いパフォーマンスを維持しながら、月間ストレージコストが &#36;3,000 から &#36;400 に削減されます。

        ## Cross-Region Backup\{#cross-region-backup}

        Zilliz Cloud は、Dedicated クラスター向けの Cross-Region Backup をサポートするようになり、災害復旧機能を強化します。この機能は、バックアップを他のリージョンに自動的にレプリケートすることで、クラウドリージョン全体の障害に対する耐障害性を確保します。

        **主な機能**

        - **自動レプリケーション:** バックアップポリシーを一度設定すると、Zilliz Cloud が選択した保存先リージョンへの継続的なレプリケーションを自動的に処理します。

        - **地理的冗長性:** 元のバックアップとは物理的に離れた場所にバックアップコピーを保存することで、リージョン障害から保護します。

        - **迅速な復旧:** クロスリージョンバックアップから新しいクラスターにデータを迅速に復元し、ダウンタイムを最小限に抑え、Recovery Time Objective（RTO）を大幅に改善します。

        詳細については、[他のリージョンへのコピー](/docs/backup-to-other-regions) を参照してください。

        ## インデックス構築レベル\{#index-build-level}

        Milvus 2.6.x と次世代の量子化エンジンでは、アプリケーションのニーズに合わせて、検索精度（再現率）とデータ容量の間のトレードオフをきめ細かく調整できます。Zilliz Cloud の新しいインデックス構築レベル機能を使用すると、ベクトル検索のパフォーマンスを制御でき、インデックスの作成時に 3 つのレベルから選択できます：

        - **Precision-first:** 精度が最重要となるミッションクリティカルなアプリケーション向けに、検索精度を最大化します。

        - **Balanced (Default):** ほとんどのユースケースに推奨される設定で、再現率、パフォーマンス、容量の理想的なバランスを提供します。

        - **Capacity-first:** データ密度に合わせて最適化されており、クエリの再現率は低下しますが、同じ予算でより多くのベクトルを保存できます。

        詳細については、[インデックス構築レベルの調整](/docs/tune-index-build-level) を参照してください。

        ## 機能強化\{#enhancements}

        - **Analyzer GUI** を使用して、**言語固有のテンプレート** でアナライザーをすばやく構成し、結果を **テスト** できるようになりました。これにより、アナライザーの設定がトークン化にどのように影響し、最終的に全文検索結果にどのように影響するかをユーザーが理解しやすくなります。デモについては、[アナライザーの概要](./analyzer-overview#example-use-on-the-zilliz-cloud-console) を参照してください。

        - より明確なエラーメッセージと改善されたエクスペリエンスにより、ユーザーは **接続の問題を診断** し、移行用のソースデータベースをより簡単に設定できるようになりました。

        - データを含まないコレクションをクローンする際に、スキーマを編集し、コレクション設定を変更できるようになりました。

        ## 非推奨のお知らせ\{#deprecation-notice}

        - Pipeline 機能は非推奨となり、現在はオフラインです。

    </div>

</Grid>

<Grid columnSize="2" widthRatios="24,75">

    <div>

        **2025-09-20**

    </div>

    <div>

        ## Azure North Europe（アイルランド）をサポート\{#support-azure-north-europe-ireland}

    </div>

</Grid>
