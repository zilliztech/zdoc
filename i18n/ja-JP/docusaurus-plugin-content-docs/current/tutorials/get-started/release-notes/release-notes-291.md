---
title: "リリースノート（2024年7月23日） | Cloud"
slug: /release-notes-291
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "今回のアップデートでは、Zilliz Cloud は Milvus の新しい RESTful API v2 をサポートするようになり、一貫したインターフェースと拡張された機能を提供します。新しいドキュメントチャットボットにより、ユーザーサポートが強化されます。Job Center では、バックアップ、リストア、移行、インポート、コレクションのクローンなどのタスクを管理および追跡するための直感的なインターフェースが導入されます。プライベートプレビューで利用可能な Dedicated クラスター向けのオートスケーリングは、Compute Unit（CU）Capacity Threshold をトリガーとして、需要に応じて容量を動的に調整します。その他の機能強化には、より多くのクラスター監視メトリクス、刷新されたクラスター管理インターフェース、改善されたユーザーメールテンプレートが含まれます。 | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-291
sidebar_label: "2024年7月23日"
sidebar_position: 25
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-291/source.md"

---

# リリースノート（2024年7月23日）

今回のアップデートでは、Zilliz Cloud は Milvus の新しい RESTful API v2 をサポートするようになり、一貫したインターフェースと拡張された機能を提供します。新しいドキュメントチャットボットにより、ユーザーサポートが強化されます。**Job Center** では、バックアップ、リストア、移行、インポート、コレクションのクローンなどのタスクを管理および追跡するための直感的なインターフェースが導入されます。プライベートプレビューで利用可能な Dedicated クラスター向けの **オートスケーリング** は、Compute Unit（CU）Capacity Threshold をトリガーとして、需要に応じて容量を動的に調整します。その他の機能強化には、より多くのクラスター監視メトリクス、刷新されたクラスター管理インターフェース、改善されたユーザーメールテンプレートが含まれます。

## Milvus 互換性\{#milvus-compatibility}

このリリースは、**Milvus 2.3.x** と互換性があります。

クラスターを BETA にアップグレードする場合は、アップグレード後に **Milvus 2.4.x** の機能を利用できます。

### RESTful API v2\{#restful-api-v2}

最近の Milvus 2.4 のアップデートで、新しい RESTful API v2 がリリースされました。このリリースにより、Zilliz Cloud はこれらの API を完全にサポートし、一連のコントロールプレーンインターフェースを提供するようになりました。新しい v2 API は、v1 と比較してインターフェーススタイルの一貫性が高く、より幅広い機能をカバーしています。これらの機能には、データプレーンにおけるベクトル操作、コレクション管理、インデックス管理、パーティション管理、ロールおよびユーザー管理、エイリアス操作が含まれます。コントロールプレーンでは、API はデータのインポートとクラスター管理をカバーします。詳細については、RESTful v2 の [control plane API](/reference/restful/control-plane-v2) および [data plane API](/reference/restful/data-plane-v2) を参照してください。

### チャットボット\{#chatbot}

Zilliz Cloud では、従来の検索バーと比較して、より柔軟で強力なサポートツールとなるドキュメントチャットボットを利用できるようになりました。このチャットボットにより、情報を簡単に見つけ、質問に対するサポートを受けることができます。Zilliz Cloud のドキュメントページの右下にあるアイコンをクリックすると、チャットボットにアクセスできます。

### Job Center\{#job-center}

Zilliz Cloud では、1 つのプロジェクト内で過去のデータタスクと非同期データタスクをすべて統合した、直感的な Jobs ページを利用できるようになりました。このシンプルなインターフェースにより、以下を含むさまざまな種類のジョブの進行状況を簡単に追跡し、管理できます。

- バックアップ

- リストア

- 移行

- インポート

- コレクションのクローン

詳細については、[プロジェクトジョブの管理](/docs/job-center) を参照してください。

### Dedicated クラスター向けオートスケーリング [プライベートプレビュー]\{#auto-scaling-for-dedicated-clusters-private-preview}

Zilliz Cloud は、需要に基づいてクラスターの容量を動的に調整する機能であるオートスケーリングを導入しました。オートスケーリングは主に CU（Compute Unit）Capacity Threshold によってトリガーされます。Zilliz Cloud はクラスターの CU 容量を毎分監視し、2 分連続で 70%（デフォルトのしきい値）を超えると、システムが自動的にスケーリングプロセスを開始します。自動スケーリングの最大 CU サイズを設定できますが、現時点では下方向へのオートスケーリングはサポートされていません。

オートスケーリングは現在プライベートプレビューであり、Dedicated（Enterprise）クラスターでのみ利用できます。この機能を有効にするには、[お問い合わせください](https://zilliz.com/contact-sales?_gl=1*y9u24o*_ga*NDAwNDA1MDY5LjE3MDkxNTcwNzU.*_ga_KKMVYG8YF2*MTcyMTcwNjA5MC4xMjQuMS4xNzIxNzA5OTk3LjAuMC4w*_ga_HT329313WV*MTcyMTcwNjA5MC4zNS4xLjE3MjE3MDk5OTcuMC4wLjA.*_ga_Q1F8R2NWDP*MTcyMTcwNjA5MC4zMy4xLjE3MjE3MDk5OTcuMC4wLjA.*_gcl_au*ODIwMjEwMjY0LjE3MTcwNjEwOTc.)。使用方法については、[オートスケーリング](/docs/manage-cluster) を参照してください。

### パイプライン\{#pipelines}

- パイプラインは、新しい SEARCH_IMAGE_BY_TEXT 関数を使用したテキストによる画像検索をサポートするようになりました。この機能により、テキストクエリを入力して、データベースから関連する画像データを取得できます。検索機能は複数の言語をサポートし、テキストと画像のエンコードには CLIP vit base patch32 マルチモーダルモデルを使用します。

- パイプラインの詳細では、RestFul API と UI コンソールの両方を使用して、パイプラインの使用状況情報を取得できるようになりました。この機能強化により、パイプラインの使用状況を包括的に把握できるようになり、監視と分析が改善されます。

- 各プロジェクトにおける各種類のパイプラインの最大数の上限が引き上げられました。1 つのプロジェクトで、以前の上限である 10 個から、各種類最大 100 個のパイプラインを作成できるようになりました。この変更により、プロジェクト内でパイプラインを管理する際の柔軟性とスケーラビリティが向上します。

### 機能強化\{#enhancements}

このリリースには、以下の一連の機能強化も含まれています。

- クラスターを監視するための [メトリクス](/docs/metrics-alerts-reference) の追加

- クラスターの変更、移行、バックアップを含む、クラスター管理ページのリファクタリング。

- ユーザーメールテンプレートの改善
