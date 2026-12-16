---
title: "リリースノート（2023年9月13日） | Cloud"
slug: /release-notes-220
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud のリリースを発表できることをうれしく思います。このリリースには、Zilliz Cloud クラスター間および ElasticSearch からのデータ移行、新しいチケットシステムの提供開始、データインポート機能の強化など、ユーザーエクスペリエンスを向上させるための一連の新機能が含まれています。 | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-220
sidebar_label: "2023年9月13日"
sidebar_position: 34
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-220/source.md"

---

# リリースノート（2023年9月13日）

Zilliz Cloud のリリースを発表できることをうれしく思います。このリリースには、Zilliz Cloud クラスター間および ElasticSearch からのデータ移行、新しいチケットシステムの提供開始、データインポート機能の強化など、ユーザーエクスペリエンスを向上させるための一連の新機能が含まれています。

## Milvus の互換性\{#milvus-compatibility}

このリリースは **Milvus 2.2.x** と互換性があります。

## 概要\{#overview}

今回のリリースでは、新たに提供を開始したチケットシステムを導入し、迅速かつ効率的なサポートを実現します。また、更新されたデータインポートおよび移行ツールにより、Zilliz Cloud クラスター間をシームレスに移行できるようになり、複数のファイルを一度にインポートするためのサポートも改善されています。これらのツールをぜひお試しいただき、そのメリットを直接ご体験ください。

## Zilliz Cloud クラスター間のデータ移行\{#data-migration-across-zilliz-cloud-clusters}

このリリースでは、ユーザーが Zilliz Cloud 内でデータを簡単に移行できるよう、合理化された機能を利用できます。これにより、効率的なデータ統合、構成、およびバランシングを実現できます。

- **簡単な移行**: 複数の Zilliz Cloud クラスター間でデータをシームレスに移動できます。

- **セキュリティの強化**: 移行中のデータセキュリティを強化し、データの整合性と機密性を保護します。

- **リアルタイム監視**: ユーザーが移行の進行状況を監視し、ステータス更新を即時に受け取れる直感的な UI を提供します。

詳細は、[クラスター間の移行](/docs/offline-migration) を参照してください。

## ElasticSearch から Zilliz Cloud への簡単な移行\{#easy-migration-from-elasticsearch-to-zilliz-cloud}

ElasticSearch から Zilliz Cloud への移行は、これまでにないほど簡単になりました。包括的なドキュメントと組み込みツールで補完された移行経路を用意しており、スムーズな切り替えと移行後のデータの一貫性を実現します。詳細は、[Elasticsearch からの移行](/docs/migrate-from-elasticsearch) を参照してください。

## 新しいチケットシステムの提供開始\{#new-ticket-system-go-live}

新しいチケットシステムにより、Zilliz Cloud ユーザーは当社チームへ直接連絡できるチャネルを利用できます。フィードバックの送信、問題の報告、専門家によるサポートの依頼など、いずれの場合も効率的かつ明確にご利用いただけるよう設計しています。[今すぐチケットシステムにアクセスして、効率化されたサポートをご体験ください。](https://support.zilliz.com/hc/en-us/)

## データインポート機能の強化\{#enhanced-data-import-capabilities}

Zilliz Cloud へのデータインポート方法を大きく変革しました。

- **フォルダーインポート**: 従来の単一ファイルモードの制約から解放されます。ファイルの入ったフォルダー全体を使用してデータをインポートできるようになり、一括データの取り込みが効率化されます。

- **インポートタスクの監視**: Zilliz Cloud Web Console を通じてデータインポートタスクをリアルタイムで監視し、データアップロードの透明性と制御を確保します。

詳細は、[データインポートの準備](/docs/prepare-data-import) を参照してください。
