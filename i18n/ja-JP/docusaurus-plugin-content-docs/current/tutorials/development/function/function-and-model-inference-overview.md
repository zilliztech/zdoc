---
title: "Function の概要 | Cloud"
slug: /function-and-model-inference-overview
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud は、セマンティック検索、語彙検索、ハイブリッド検索、インテリジェントな再ランキングを含む、モダンな検索システムを構築するための統合検索アーキテクチャを提供します。これらの機能を個別の機能として公開するのではなく、Zilliz Cloud はそれらを単一の中核抽象である Function を中心に構成しています。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-function-and-model-inference-overview
sidebar_label: "概要"
sidebar_position: 27
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/function-and-model-inference-overview/source.md"

---

# Function の概要

Zilliz Cloud は、セマンティック検索、語彙検索、ハイブリッド検索、インテリジェントな再ランキングを含む、モダンな検索システムを構築するための統合検索アーキテクチャを提供します。これらの機能を個別の機能として公開するのではなく、Zilliz Cloud はそれらを単一の中核抽象である **Function** を中心に構成しています。

## Function とは何ですか？\{#what-is-a-function}

Zilliz Cloud では、**Function** は、検索ワークフローの定義された段階で特定の操作を適用する、設定可能な実行ユニットです。

Function は、実務上の次の 3 つの問いに答えます。

- **この操作はいつ実行されますか？** 検索前または検索後です。

- **どのような入力で動作しますか？** 生テキスト、ベクトル表現、または取得された候補結果です。

- **どのような出力を生成しますか？** 検索に使用されるベクトル埋め込み、またはユーザーに返される並べ替え済みの結果です。

ワークフローの観点では、Function は検索の 2 つの異なる段階に関与します。

- **検索前**: Function は検索前に実行され、テキストをベクトル表現に変換します。このベクトル表現によって、取得される候補が決まります。

- **検索後**: Function は候補取得後に実行され、候補セットを変更せずに結果の順序を調整します。

次の図は、検索ワークフローにおける Function の動作を抽象化して示したものです。

![TEJLwDIKnhCDydbS6hTcFJVGnZd](https://zdoc-images.s3.us-west-2.amazonaws.com/TEJLwDIKnhCDydbS6hTcFJVGnZd.png)

すべての検索リクエストは、同じ高レベルのフローに従います。

1. **Pre-search Function** が入力テキストからベクトル表現を生成します。

1. 検索エンジンが、それらのベクトルに基づいて候補結果を取得します。

1. （任意）**Post-search Function** が取得された候補を再ランキングします。

## Function のカテゴリ\{#function-categories}

Zilliz Cloud の Function は、**検索ワークフロー内でいつ実行されるか** と **どのような役割を果たすか** に基づいて分類されます。大まかに、Function は次の 2 グループに分かれます。

- **Pre-search Functions**: テキストをベクトル埋め込みに変換し、候補の取得を決定します。

- **Post-search Functions**: 取得された候補の順序を調整します。

### Pre-search Functions: テキストをベクトル埋め込みに変換する\{#pre-search-functions-convert-text-to-vector-embeddings}

**Pre-search Functions** は候補取得前に実行されます。その役割は、生テキスト（保存済みのドキュメントと受信したクエリの両方）を、検索エンジンが関連候補を特定するために使用するベクトル表現に変換することです。

Pre-search Functions の種類によって生成される埋め込みが異なり、取得の実行方法に直接影響します。

次の表は、利用可能な Pre-search Functions をまとめたものです。

| Function の種類 | ベクトルの種類 | 説明 | 代表的なシナリオ |
| --- | --- | --- | --- |
| BM25 Function | スパース埋め込み | 用語の一致、用語頻度、ドキュメント長の正規化に基づいて、語彙的な関連性を計算します。<br/>ローカルな仕組みとしてデータベースエンジン内で完全に実行されます。**[モデル推論](./function-and-model-inference-overview) は不要です**。 | キーワード主導の全文検索、ドキュメント検索およびコード検索、ならびに用語の一致、低レイテンシー、決定論的な動作が重要なワークロードです。 |
| Model-based Embedding Functions | 高密度埋め込み | 機械学習モデルを使用してテキストの意味をエンコードし、完全一致のキーワードを超えた類似性ベースの取得を可能にします。<br/>**ホスト型モデルまたはサードパーティのモデルサービスを介した[モデル推論](./function-and-model-inference-overview)が必要です**。 | セマンティック検索、自然言語クエリ、Q&A および RAG パイプライン、ならびに文字どおりの用語の重なりよりも概念的類似性が重要なユースケースです。 |

すべての Pre-search Functions は、ドキュメントデータとクエリテキストの両方に一貫して適用されるため、検索は同じ表現空間内で実行されます。

### Post-search Functions: 候補結果を再ランキングする\{#post-search-functions-rerank-candidate-results}

Post-search Functions は、**候補取得後** に適用されます。その目的は、候補セットに項目を追加または削除することなく、**取得された候補のランキングを調整すること** です。

これらの Function は、検索段階で返された結果だけを対象に動作し、結果品質を向上させるために追加のランキングロジックまたは関連性シグナルを適用します。インデックス作成、取得、フィルタリングの動作には**影響せず**、最終的な結果の順序にのみ影響します。

次の表は、利用可能な Post-search Functions をまとめたものです。

| Function の種類 | 対象 | 説明 | 代表的なシナリオ |
| --- | --- | --- | --- |
| Hybrid Search Rankers | ハイブリッド検索から取得された複数の結果セット | [重み付きランキング](./reranking-weighted-reranker) や [reciprocal rank fusion](./reranking-rrf)（RRF）などの手法を使用して、異なる検索戦略から取得された結果を組み合わせ、再バランスします。 | セマンティック検索と語彙検索を組み合わせ、バランスの取れた結果の統合が必要なハイブリッド検索シナリオです。 |
| Rule-based Rankers | 単一ベクトル検索またはハイブリッド検索からの候補結果 | [ブースティング](./boost-ranker) や [減衰ベースの](./decay-ranker-oveview)スコアリングなど、事前定義されたルールまたは数値シグナルに基づいてランキングを調整します。 | ビジネス主導のランキングロジック、鮮度や人気度のブースト、および予測可能で ML を使用しない再ランキングが必要なシナリオです。 |
| Model-based Rankers | 単一ベクトル検索またはハイブリッド検索からの候補結果 | 機械学習モデルを使用して関連性を評価し、学習済みのシグナルまたは意味的なシグナルに基づいて結果を並べ替えます。 | インテリジェントな再ランキング、意味理解を使用した関連性の調整、および LLM ベースの関連性評価です。 |

Post-search Functions は取得済みの候補だけを対象に動作するため、結果の順序には影響するものの、取得範囲には影響しない調整ステップです。
