---
title: "FAQ: リソースプランニング | Cloud"
slug: /faq-resource-planning
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このトピックでは、Zilliz Cloud でリソースを計画する際に発生する可能性がある問題と、対応する解決策を一覧で示します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-faq-resource-planning
sidebar_label: "FAQ: リソースプランニング"
sidebar_position: 15
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-resource-planning/source.md"

---

# FAQ: リソースプランニング

このトピックでは、Zilliz Cloud でリソースを計画する際に発生する可能性がある問題と、対応する解決策を一覧で示します。

## 目次\{#contents}


- [Compute Unit（CU）とは何ですか？](#what-is-a-compute-unit-cu)
- [vCU とは何ですか？どのように計算されますか？](#what-is-a-vcu-how-does-it-get-calculated)
- [未使用のクラスターで費用が発生するのを避けるにはどうすればよいですか？](#how-can-i-avoid-expenses-on-unused-clusters)
- [Zilliz Cloud の利用コストを見積もるにはどうすればよいですか？](#how-can-i-estimate-the-cost-of-using-zilliz-cloud)
- [Zilliz Cloud は Azure へのデプロイをサポートしていますか？](#does-zilliz-cloud-support-deployment-on-azure)
- [新しいクラウドリージョンをリクエストするにはどうすればよいですか？](#how-can-i-request-a-new-cloud-region)
- [利用中のプランを確認するにはどうすればよいですか？](#how-can-i-know-which-plan-i-am-on)
- [特定のコレクションには、いくつの Query CU が必要ですか？](#how-many-query-cus-do-i-need-for-a-given-collection)
- [どのタイプのクラスターを選択すればよいですか？](#which-type-of-cluster-should-i-pick)



## よくある質問\{#faqs}

### Compute Unit（CU）とは何ですか？\{#what-is-a-compute-unit-cu}

コンピュートユニット（CU）は、インデックスと検索リクエストを処理するためのハードウェアリソースのグループです。CU は、検索サービスをデプロイするためのフルマネージド物理ノードと単純に考えることができます。


詳細は、[適切な CU の選択](/docs/cu-types-explained) を参照してください。

### vCU とは何ですか？どのように計算されますか？\{#what-is-a-vcu-how-does-it-get-calculated}

vCU は、読み取り操作（検索やクエリなど）および書き込み操作（挿入、upsert、一括挿入、削除など）で消費されるリソースを測定するために使用される仮想コンピュートユニットです。書き込みまたは読み取りされるデータ量は、GB から vCU に変換されます。詳細は、[Serverless クラスターのコスト](/docs/serverless-cluster-cost) を参照してください。



### 未使用のクラスターで費用が発生するのを避けるにはどうすればよいですか？\{#how-can-i-avoid-expenses-on-unused-clusters}

コンピューティングコストを抑えるには、未使用のクラスターを一時停止することをお勧めします。必要になったら後で再開できます。


### Zilliz Cloud の利用コストを見積もるにはどうすればよいですか？\{#how-can-i-estimate-the-cost-of-using-zilliz-cloud}

[当社の計算ツール](https://zilliz.com/pricing) を使用してコストの見積もりを取得するか、詳細については [ストレージコスト](/docs/storage-cost) を参照してください。

### Zilliz Cloud は Azure へのデプロイをサポートしていますか？\{#does-zilliz-cloud-support-deployment-on-azure}

はい。Zilliz Cloud は現在、Azure へのデプロイをサポートしています。詳細は、[クラウドプロバイダーとリージョン](/docs/cloud-providers-and-regions) を参照してください。

### 新しいクラウドリージョンをリクエストするにはどうすればよいですか？\{#how-can-i-request-a-new-cloud-region}

Zilliz Cloud の新しいクラウドサービスプロバイダーリージョンをリクエストするには、[フォームに記入](https://zilliz.com/cloud-region-request)してください。

### 利用中のプランを確認するにはどうすればよいですか？\{#how-can-i-know-which-plan-i-am-on}

プランを表示するには、プロジェクト一覧に移動します。各プロジェクトのプランが表示されます。

![XMRtb3eYsoWUnsxQM0ecyjj2nqf](https://zdoc-images.s3.us-west-2.amazonaws.com/xmrtb3eysowunsxqm0ecyjj2nqf.png "XMRtb3eYsoWUnsxQM0ecyjj2nqf")


### 特定のコレクションには、いくつの Query CU が必要ですか？\{#how-many-query-cus-do-i-need-for-a-given-collection}

- Performance-optimized：最大 200 万個の 768 次元ベクトルをサポートします。

- Capacity-optimized：最大 800 万個の 768 次元ベクトルをサポートします。

- Tiered-storage：最大 4,000 万個の 768 次元ベクトルをサポートします。

これらの推定値は、プライマリキーのみを持つベクトルに基づいています。ID やラベルなどのスカラーフィールドを追加すると、容量が減少する可能性があります。正確に評価するには、独自のテストを実施することをお勧めします。

### どのタイプのクラスターを選択すればよいですか？\{#which-type-of-cluster-should-i-pick}

リアルタイムアプリケーション向けに即時検索結果と高い同時実行トラフィックが必要な場合は、Performance-optimized を選択してください。
信頼性の高い検索速度を維持しながら大規模なベクトルデータセットを処理する必要がある場合は、Capacity-optimized を選択してください。
超大規模でコストに敏感なワークロードを処理する必要がある場合は、Tiered-storage クラスターを選択してください。
