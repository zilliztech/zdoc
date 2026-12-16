---
title: "リリースノート（2023年10月17日） | Cloud"
slug: /release-notes-230
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "EU における AWS フランクフルトリージョンの提供開始をお知らせします。この拡張にあわせて、検索機能とデータ管理の効率を向上させるベータ機能として、Range Search、Upsert、Cosine Metric Type を導入します。さらに、API Key アクセス、生ベクトルの取得、JSONCONTAINS Filter、Entity Count などの機能も追加されています。また、RBAC、課金、価格計算、アカウント管理、サービスの安定性に関する注目すべき改善も実施し、ユーザーエクスペリエンスを向上させています。 | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-230
sidebar_label: "2023年10月17日"
sidebar_position: 32
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-230/source.md"

---

# リリースノート（2023年10月17日）

EU における AWS フランクフルトリージョンの提供開始をお知らせします。この拡張にあわせて、検索機能とデータ管理の効率を向上させるベータ機能として、Range Search、Upsert、Cosine Metric Type を導入します。さらに、API Key アクセス、生ベクトルの取得、JSON_CONTAINS Filter、Entity Count などの機能も追加されています。また、RBAC、課金、価格計算、アカウント管理、サービスの安定性に関する注目すべき改善も実施し、ユーザーエクスペリエンスを向上させています。

## Milvus 互換性\{#milvus-compatibility}

このリリースは、**Milvus 2.2.x** および **Milvus 2.3.x（Beta）** と互換性があります。

## 新しい AWS リージョン：フランクフルト（aws-eu-central-1）の提供開始\{#new-aws-region-frankfurt-aws-eu-central-1-now-live}

ヨーロッパのユーザー基盤により適切に対応できるよう設計された新しい AWS フランクフルトリージョンを公開できることをうれしく思います。このリージョンは、サポートの強化だけでなく、AWS Marketplace による支払いオプションを利用できる利便性も提供します。利用可能なすべてのクラウドリージョンについては、[クラウドプロバイダーとリージョン](/docs/cloud-providers-and-regions) を参照してください。

## 革新的なベータ機能\{#innovative-beta-features}

Dedicated クラスターで利用できる最新のベータ機能で、未来を体験してください。今すぐアップグレードして、これらの機能強化を体験してください：

- ***範囲検索***

    検索の半径を設定できる [範囲検索](./range-search) により、クエリを再定義できます。従来の ANN 検索とは異なり、範囲検索は指定した半径内のすべてのベクトルを確実に含めるため、より包括的なビューを提供します。

- ***Upsert***

    「update」と「insert」を組み合わせた [Upsert](./upsert-entities) により、動的なデータセットをシームレスに管理できます。変更が頻繁に発生するデータセットでは、効率の向上を実感できます。

- ***コサイン類似度メトリクスタイプ***

    [コサイン](./search-metrics-explained#cosine-similarity)、[内積](./search-metrics-explained#inner-product-ip)、[ユークリッド距離](./search-metrics-explained#euclidean-distance-l2) のサポートにより、高度なベクトル検索を体験できます。コサイン類似度メトリクスは事前のベクトル正規化を不要にし、検索プロセスを簡素化します。

- ***アクセス制御***

    Dedicated クラスターと Serverless インスタンスには、[API Key](/docs/manage-api-keys) または[ユーザー名とパスワードによる認証](/docs/cluster-credentials) を使用して安全にアクセスできます。

- ***Raw ベクトルの取得***

    検索結果の一部として受け取るには、[検索パラメーター](./single-vector-search#use-output-fields) でベクトルフィールドを指定します。

- ***JSON_CONTAINS フィルター***

    [JSON_CONTAINS 演算子](./json-filtering-operators) を使用すると、JSON フィールドの値に基づいてフィルター条件を指定でき、検索をさらに絞り込めます。

- ***エンティティ数***

    データ管理を改善するために、[ロード済みコレクション内のエンティティの総数](./single-vector-search#use-output-fields) をすばやく把握できます。

## 機能強化\{#enhancements}

全体的なユーザーエクスペリエンスを向上させるために、以下の機能強化も実施しました。

- ***RBAC の新しいロール***

    より円滑なコラボレーションのために、プロジェクトのコラボレーターに Project Member [ロール](/docs/manage-platform-roles) を付与できます。

- ***請求の最適化***

    合理化されたプロセスにより、より効率的な請求管理を実現できます。

- ***高度な [Pricing Calculator*](https://zilliz.com/pricing#calculator)**

    プライマリキー、ベクトルフィールド、文字列フィールドを組み合わせた包括的な見積もりにより、より正確な価格の概要を取得できます。

- ***セルフサービスによるアカウント削除***

    プロフィールをより細かく制御できるように、自分のアカウントや[組織](/docs/organization-settings)を簡単に削除できます。

- ***安定性の向上***

    サービスの信頼性を高めるために、既知の問題に対応しました。

イノベーションとパフォーマンスが融合する Zilliz Cloud をお選びいただき、ありがとうございます。
