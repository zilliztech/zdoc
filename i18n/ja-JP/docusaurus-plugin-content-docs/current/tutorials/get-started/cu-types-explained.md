---
title: "適切なクラスタータイプを選択する | Cloud"
slug: /cu-types-explained
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud でクラスターを作成する際、適切なコンピュートユニット（CU）を選択することは重要なステップです。CU はデータの並列処理に使用されるコンピュートリソースの基本単位であり、クラスタータイプによって CPU、メモリ、ストレージの組み合わせが異なります。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-cu-types-explained
sidebar_label: "クラスタータイプ"
sidebar_position: 9
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/cu-types-explained/source.md"

---

# 適切なクラスタータイプを選択する

Zilliz Cloud でクラスターを作成する際、適切なコンピュートユニット（CU）を選択することは重要なステップです。CU はデータの並列処理に使用されるコンピュートリソースの基本単位であり、クラスタータイプによって CPU、メモリ、ストレージの組み合わせが異なります。

## クラスタータイプを理解する\{#understand-cluster-types}

Zilliz Cloud では、**Performance-optimized**、**Capacity-optimized**、**Tiered-storage** のクラスタータイプを提供しています。

次の表では、3 つのクラスタータイプをさまざまな観点から簡単に比較します。クラスタータイプ間の容量とパフォーマンスの詳細な比較については、[最適なクラスタータイプを選択する](./cu-types-explained#select-an-optimal-cluster-type) を参照してください。


| クラスタータイプ | 検索 QPS | 検索レイテンシ | クエリ CU あたりの容量 | 100 万ベクトルあたりのコスト |
| --- | --- | --- | --- | --- |
| **Performance-optimized** | 500-1500 | 10 ms | 200 万個の 768 次元ベクトル | &#36;63/mo. から |
| **Capacity-optimized** | 100-300 | 50-100 ms | 800 万個の 768 次元ベクトル | &#36;16/mo. から |
| **Tiered-storage** | 10-50 | 100-1000 ms | 4,000 万個の 768 次元ベクトル | &#36;5/mo. から |



*&ast;上記の容量の見積もりは、768 次元ベクトルとデフォルトの Balanced `build_level` に基づいています。スカラーフィールドを追加すると、1 つの CU で収容できるベクトル数が減少する場合があります。実際のデータ構造とワークロードでテストして、必要な容量を確認してください。`build_level` が容量に与える影響の詳細については、[インデックスの構築レベル：容量と再現率](/docs/cost-optimization#index-build-level-capacity-vs-recall) を参照してください。*

### Performance-optimized クラスター\{#performance-optimized-cluster}

- 低レイテンシと高スループットを重視するシナリオに適しています。

- 生成 AI、レコメンデーションシステム、チャットボットなどのリアルタイムアプリケーションに最適です。

### Capacity-optimized クラスター\{#capacity-optimized-cluster}

- 大規模なデータセットの処理向けに設計されており、Performance-optimized クラスターの 4 倍のデータ容量を備える一方、検索パフォーマンスは抑えられています。

- 大規模な非構造化データ検索、著作権検出、本人確認に最適です。

### Tiered-storage クラスター\{#tiered-storage-cluster}

- 超大規模でコストを重視するワークロードに最適です。

- 大量のデータを低コストで保存する必要があるアプリケーションに最適です。Tiered-storage クラスターの容量は、Capacity-optimized クラスターの 5 倍です。

## 最適なクラスタータイプを選択する\{#select-an-optimal-cluster-type}

クラスタータイプを選択する際は、データ量、期待するパフォーマンス、予算を考慮してください。ベクトルデータの規模は、ベクトル数と次元数の両方の観点で、クラスターのリソース割り当てを決めるうえで重要な役割を果たします。

### 容量を評価する\{#assess-capacity}

クラスターに収容できるエンティティ数は、クラスターのクエリ CU 容量によって決まります。

データ量に必要なクエリ CU 数を見積もるには、[当社の計算ツール](https://zilliz.com/pricing#calculator) を使用してください。

### パフォーマンスを評価する\{#evaluate-performance}

パフォーマンスメトリクス、特にレイテンシと 1 秒あたりのクエリ数（QPS）が重要です。

Performance-optimized クラスターは、特に 10～250 の標準的な `top-k` 値において、レイテンシとスループットで Capacity-optimized クラスターを明確に上回ります。

次の表は、Performance-optimized クラスターと Capacity-optimized クラスターの QPS に関するテスト結果を示しています。

| top_k | Performance-optimized クラスターの QPS（768 次元 100 万ベクトル） | Capacity-optimized クラスターの QPS（768 次元 500 万ベクトル） |
| --- | --- | --- |
| 10 | 520 | 100 |
| 100 | 440 | 80 |
| 250 | 270 | 60 |
| 1000 | 150 | 40 |

次の表は、各クラスタータイプのレイテンシに関するテスト結果を示しています。

| top_k | Performance-optimized クラスターのレイテンシ（768 次元 100 万ベクトル） | Capacity-optimized クラスターのレイテンシ（768 次元 500 万ベクトル） |
| --- | --- | --- |
| 10 | < 10 ms | < 50 ms |
| 100 | < 10 ms | < 50 ms |
| 250 | < 10 ms | < 50 ms |
| 1000 | 10 - 20 ms | 50 - 100 ms |

## シナリオの内訳\{#scenario-breakdown}

800 万枚の画像を収録したライブラリを備える画像レコメンデーションアプリケーションを構築しているとします。ライブラリ内の各画像は、768 次元の埋め込みベクトルで表されます。目標は、1,000 QPS のレコメンデーションリクエストを迅速に処理し、30 ミリ秒未満で上位 100 件の画像レコメンデーションを提供することです。

この要件に合うクラスタータイプとクエリ CU を選択するには、次の手順に従ってください。

1. **レイテンシを評価する**: 30 ミリ秒のレイテンシ要件を満たすのは、Performance-optimized クラスターのみです。

1. **容量を評価する**: クエリ CU 1つを備えた Performance-optimized クラスター 1 台では、200 万個の 768 次元ベクトルを収容できます。800 万個のベクトルをすべて保存するには、少なくとも 4つのクエリ CU が必要です。

1. **スループットを確認する**: `top-k` を 100 に設定した場合、Performance-optimized クラスターでは 440 QPS を実現できます。1,000 QPS を継続的に維持するには、レプリカ数を 3 倍にする必要があります。

結論として、このシナリオに最適なのは Performance-optimized クラスターです。3 つのレプリカで構成し、各レプリカに 4つのクエリ CU を割り当てる構成であれば、このシナリオに完全に対応できるはずです。
