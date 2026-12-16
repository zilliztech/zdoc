---
title: "リリースノート（2025年7月15日） | Cloud"
slug: /release-notes-2180
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "このリリースでは、Zilliz Cloud が、運用効率、柔軟性、ユーザーエクスペリエンスの向上を目的とした数多くの強力な機能強化を導入しています。これらには、クラスターレベルのスケジュールされたオートスケーリングのサポート、新しい Merge Data API によるスキーマ進化、データ取り込みを効率化するクラウドネイティブデータレイヤーである Stage の導入、データベースをまたぐ選択を伴うクラスターレベルのバックアップからの部分リストア、JSON Path インデックスの UI サポートが含まれます。これらの機能を組み合わせることで、GenAI 時代において、複雑なワークロードをより効果的に管理し、メンテナンスのオーバーヘッドを削減し、開発サイクルを加速できます。 | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-2180
sidebar_label: "2025年7月15日"
sidebar_position: 16
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-2180/source.md"

---

import Admonition from '@theme/Admonition';

# リリースノート（2025年7月15日）

このリリースでは、Zilliz Cloud が、運用効率、柔軟性、ユーザーエクスペリエンスの向上を目的とした数多くの強力な機能強化を導入しています。これらには、クラスターレベルのスケジュールされたオートスケーリングのサポート、新しい Merge Data API によるスキーマ進化、データ取り込みを効率化するクラウドネイティブデータレイヤーである Stage の導入、データベースをまたぐ選択を伴うクラスターレベルのバックアップからの部分リストア、JSON Path インデックスの UI サポートが含まれます。これらの機能を組み合わせることで、GenAI 時代において、複雑なワークロードをより効果的に管理し、メンテナンスのオーバーヘッドを削減し、開発サイクルを加速できます。

## Milvus との互換性\{#milvus-compatibility}

このリリース以降に作成されたすべての Zilliz Cloud クラスターは **Milvus v2.5.x** と互換性があり、Milvus v2.5.x のすべての機能が **一般提供** されています。

機能の提供状況の詳細については、[現在の機能提供状況](/docs/feature-availability) を参照してください。

## Merge Data API によるスキーマ進化 | PRIVATE\{#schema-evolution-via-merge-data-api}

GenAI 時代には、ビジネスロジックの迅速な反復により、これまで以上に頻繁にスキーマが変更されますが、そうした変更には依然として高いコストと運用上の複雑さが伴います。スキーマの更新では、多くの場合コレクションを再構築する必要があり、データのエクスポート、新しいフィールドのマージ、すべてのデータのゼロからの再インポートを行わなければなりません。この手作業は時間がかかり、エラーが発生しやすく、多くの場合、長時間の書き込み停止も必要です。

この課題に対処するため、Zilliz はスキーマ進化を自動化する新しい **バッチ ETL 機能** を導入します。このリリースの一環として、ETL サービスに新しい **Merge Data RESTful API** が追加され、ユーザーは 1 回の API 呼び出しで大規模なスキーマ更新を実行できるようになります。この API では、既存のコレクション（Base）と外部ファイル（主キーおよび新しいフィールドを含む）をマージして、更新されたスキーマを持つ新しいコレクション（Target）を生成できます。検証が完了したら、エイリアスを更新するだけで、最小限の中断で切り替えられます。

内部では、Merge Data API が分散バッチ処理エンジンと Stage、Backup、Join、Import を 1 つの操作にまとめてオーケストレーションします。ユーザーは各ステップを手動で調整する必要がなくなりました。データ検証からインポートまでのプロセス全体が自動的に処理されます。これにより運用負担が大幅に軽減され、スキーマ更新を **数日ではなく数時間** で完了できるようになります。

<Admonition type="info" title="Notes">

マージ処理中は、データの整合性を確保するため、ベースコレクションへの書き込みを一時停止する必要があります。

</Admonition>

この機能は現在 **Private Preview** です。アカウントで有効にするには、[サポート](https://support.zilliz.com/hc/en-us) にお問い合わせください。関連する RESTful API リファレンスページについては、[Merge Data](/reference/restful/merge-data-v2) を参照してください。

## Stage の導入：Zilliz Cloud のデータレイヤー | PRIVATE\{#introducing-stage-the-data-layer-of-zilliz-cloud}

**Stage** を導入できることをうれしく思います。Stage はまったく新しい機能であり、**Zilliz Cloud の基盤となるデータレイヤー** です。

Stage は、非構造化データ向けのマネージドかつクラウドネイティブなステージング領域を提供します。Stage は、ベクトルクラスターへの移行およびインポートに備えたデータのアップロード、キャッシュ、準備を含む、スケーラブルなデータ移動をサポートするために特別に設計されており、Zilliz の各種サービスにわたる ETL ワークフローの統合レイヤーとして機能します。

この最初のリリース（**Private Preview**）では、ユーザーは次のことができます。

- **Stage の管理**：RESTful API を使用して、Stage の [Create](/reference/restful/create-volume-v2)、[list](/reference/restful/list-volumes-v2)、[delete](/reference/restful/delete-volume-v2) を実行できます。

- **Stage を共有ステージングレイヤーとして使用する**：**Migration** サービスと **Import** サービスの両方で Stage を使用し、データのオンボーディングを効率化できます。

    - **Migration**：ローカル Milvus 環境から Zilliz Cloud へ、1 ステップでデータをシームレスに移行します。以前は、ユーザーが手動でバックアップを作成し、ファイルを S3 にアップロードして、インポートジョブを個別にトリガーする必要がありました。Stage を使用すると、プロセスが統一され、高速化され、エラーの発生がはるかに少なくなります。詳細については、[Stage を使用した Milvus から Zilliz Cloud への移行](/docs/via-stage) を参照してください。

    - **Import**：インポートジョブはステージングバックエンドとして Stage を受け入れるようになり、オブジェクトストレージへの依存を減らし、トークンの有効期限切れを回避できるほか、クラウドストレージに直接アクセスできないユーザーも簡単にデータを Zilliz Cloud に移動できます。詳細については、[Create Import Jobs](/reference/restful/create-import-jobs-v2) を参照し、**Request Body** で **Use Stage** を選択してください。

Stage は間もなく、Backup、Import、ETL サービスなどの追加サービスと統合され、Zilliz Cloud 内での非構造化データ処理、データ共有、パイプライン駆動型のワークロードへのサポートを拡張する予定です。

この機能は現在 **Private Preview** です。アカウントで有効にするには、[サポート](https://support.zilliz.com/hc/en-us) にお問い合わせください。

## スケジュールされたクラスタースケーリングが利用可能になりました\{#scheduled-cluster-scaling-now-available}

Zilliz Cloud は、**クラスターレベル** で **スケジュールされたスケーリング** をサポートするようになりました。これにより、予測可能なワークロードパターンに基づいてリソース割り当てを事前に制御できます。

![EKkTb21RooyES7x1alDcKL66nyh](https://zdoc-images.s3.us-west-2.amazonaws.com/ekktb21rooyes7x1aldckl66nyh.png "EKkTb21RooyES7x1alDcKL66nyh")

- **CU とレプリカのスケジュールベースのオートスケーリング：** 特定のスケジュールを定義して、CU とレプリカを自動的にスケーリングできるようになりました。ビジネスアワーのピークトラフィックに対応するためにリソースを簡単にスケールアップし、夜間や週末などの静かな時間帯にはスケールダウンして、手動による介入なしにコストを最適化できます。

- **可視性と制御の強化：** この更新により、スケーリングスケジュールが視覚的に表示され、オートスケーリング設定の透明性が向上します。

- **プロアクティブな監査：** 透明性の高いメール通知システムと監査証跡を提供し、リソースの配信とコストについて安心していただけます。

詳細については、[クラスターのオートスケーリング](/docs/auto-scaling) を参照してください。

## データベースをまたぐ選択が可能なクラスターレベルのバックアップからの部分リストア\{#partial-restore-from-cluster-level-backups-with-cross-database-selection}

**データベース** と **コレクション** を **クラスターレベルのバックアップ** から選択してリストアできるようになりました。複数のデータベースにまたがるコレクションも対象です。この機能強化によりリカバリ時間が短縮され、クラスター全体をリカバリすることなく、リストアするデータをきめ細かく制御できます。

![Sd5PbeR5poupNlx6nM6cCrdxnTd](https://zdoc-images.s3.us-west-2.amazonaws.com/sd5pber5poupnlx6nm6ccrdxntd.png "Sd5PbeR5poupNlx6nM6cCrdxnTd")

詳細については、[クラスターの部分リストア](/docs/restore-from-backup-files) を参照してください。

## Zilliz Cloud コンソールで JSON Path インデックスを作成する\{#create-json-path-indexes-on-zilliz-cloud-console}

Zilliz Cloud は、Web コンソールから直接 JSON Path インデックスを作成できるようになり、半構造化データに対するクエリをより簡単に高速化できます。この機能は JSON フィールドと動的フィールドの両方をサポートし、柔軟で高性能なフィルタリングを実現します。

![PDbobfoUDolZd4xKR8kcDXqIn0f](https://zdoc-images.s3.us-west-2.amazonaws.com/pdbobfoudolzd4xkr8kcdxqin0f.png "PDbobfoUDolZd4xKR8kcDXqIn0f")

JSON Path インデックスの詳細については、[JSON フィールド内の値にインデックスを作成する](./json-indexing) および [動的フィールド内のキーにインデックスを作成する](./enable-dynamic-field#index-keys-in-the-dynamic-field) を参照してください。

## BYOC プロジェクトのインスタンスクォータ設定が利用可能になりました\{#byoc-project-instance-quota-settings-now-available}

BYOC プロジェクト向けに、**Zilliz Cloud がカスタムインスタンスクォータ設定をサポートするようになりました**。この更新により柔軟性が向上し、サービスに対する明確なリソース境界を定義してコストを最適化できます。

![OHwLbK4X5odr2gxJ6LicTawHn3f](https://zdoc-images.s3.us-west-2.amazonaws.com/ohwlbk4x5odr2gxj6lictawhn3f.png "OHwLbK4X5odr2gxJ6LicTawHn3f")

- **プロジェクトリソースのオートスケーリング制御：** エラスティックリソースモードと固定リソースモードを簡単に切り替えられるようになりました。最小および最大インスタンス数を設定してエラスティックを有効にするか、サービスグループのリソースを固定サイズにロックできます。

- **動的設定：** コンソールの Project Status ページから、ノードグループのリソースとクォータを直接表示および調整できるようになり、実行中のプロジェクトのリソース割り当てを簡単に変更できます。

- **インデックスサービスクォータの独立設定：** Zilliz Cloud では、インデックスノードグループのリソースクォータを個別に設定できるようになり、さまざまなワークロードパターンに合わせてパフォーマンスとリソース割り当てを細かく調整できます。

詳細については、[AWS への BYOC のデプロイ](/docs/byoc/deploy-byoc-aws)、[AWS への BYOC-I のデプロイ](/docs/byoc/deploy-byoc-i-aws)、[GCP への BYOC のデプロイ](/docs/byoc/deploy-byoc-gcp) を参照してください。

## その他の機能強化\{#other-enhancements}

- クラスターレベルのバックアップをリストアするときに、RBAC 構成をリストアするかどうかを選択できます。

    <Admonition type="info" title="Notes">

    この設定は、新しく作成されたバックアップにのみ適用されます。

    </Admonition>

- **Private Preview** と **Public Preview** の機能は、使用する前に確認できます。これらの機能を使用するには、[Zilliz Cloud サポート](https://support.zilliz.com/hc/en-us) にお問い合わせください。

- インポートリクエストあたりの合計ファイルサイズが 100 GB から 1 TB に増加しました。

- 組織が凍結されると、手動で作成したバックアップの保持期間は無期限のままではなく 30 日に変更されます。これにより、ストレージコストを削減できます。
