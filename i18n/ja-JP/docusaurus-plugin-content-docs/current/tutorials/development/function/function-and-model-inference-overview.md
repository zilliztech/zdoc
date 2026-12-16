---
title: "Function の概要 | Cloud"
slug: /function-and-model-inference-overview
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud は、セマンティック検索、レキシカル検索、ハイブリッド検索、インテリジェントな再ランキングを含む、モダンな検索システムを構築するための統合検索アーキテクチャを提供します。Zilliz Cloud は、これらの機能を個別の機能として公開するのではなく、単一の中核抽象化である **Function** を中心に構成します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-function-and-model-inference-overview
sidebar_label: "概要"
sidebar_position: 27
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/function-and-model-inference-overview/source.md"

---

# Function の概要

Zilliz Cloud は、セマンティック検索、レキシカル検索、ハイブリッド検索、インテリジェントな再ランキングを含む、モダンな検索システムを構築するための統合検索アーキテクチャを提供します。Zilliz Cloud は、これらの機能を個別の機能として公開するのではなく、単一の中核抽象化である **Function** を中心に構成します。

## Function とは何か\{#what-is-a-function}

Zilliz Cloud では、**Function** は、検索ワークフローの定義された段階で特定の操作を適用する、設定可能な実行単位です。

Function は、実務上の次の3つの問いに答えます。

- **この操作はいつ実行されますか？** 検索前または検索後です。

- **どの入力に対して動作しますか？** 生のテキスト、ベクトル表現、または取得された候補結果です。

- **どのような出力を生成しますか？** 検索に使用されるベクトル埋め込み、またはユーザーに返される並べ替え済みの結果です。

ワークフローの観点では、Function は検索の2つの異なる段階に関与します。

- **Pre-search**: Function は検索前に実行され、テキストをベクトル表現に変換します。これらのベクトルによって、取得される候補が決まります。

- **Post-search**: Function は候補の取得後に実行され、候補セットを変更せずに結果の順序を調整します。

次の図は、検索ワークフローにおける Function の動作を抽象化して示しています。

![TEJLwDIKnhCDydbS6hTcFJVGnZd](https://zdoc-images.s3.us-west-2.amazonaws.com/TEJLwDIKnhCDydbS6hTcFJVGnZd.png)

すべての検索リクエストは、同じ高レベルのフローに従います。

1. **Pre-search Function** は、入力テキストからベクトル表現を生成します。

1. 検索エンジンは、これらのベクトルに基づいて候補結果を取得します。

1. （任意）**Post-search Function** は、取得された候補を再ランキングします。

## Function のカテゴリ\{#function-categories}

Zilliz Cloud の Function は、**検索ワークフロー内で実行されるタイミング**と**果たす役割**に基づいて分類されます。大まかに言うと、Function は2つのグループに分かれます。

- **Pre-search Functions**: テキストをベクトル埋め込みに変換し、候補の取得を決定します。

- **Post-search Functions**: 取得された候補の順序を調整します。

### Pre-search Functions: テキストをベクトル埋め込みに変換する\{#pre-search-functions-convert-text-to-vector-embeddings}

**Pre-search Functions** は、候補の取得前に実行されます。その役割は、生のテキスト（保存済みのドキュメントと受信クエリの両方）を、検索エンジンが関連する候補を特定するために使用するベクトル表現に変換することです。

Pre-search Functions は種類ごとに異なる埋め込みを生成し、検索の実行方法に直接影響します。

次の表に、利用可能な Pre-search Functions の概要を示します。

| Function の種類 | ベクトルの種類 | 説明 | 一般的なシナリオ |
| --- | --- | --- | --- |
| BM25 Function | Sparse embeddings | 用語の一致、用語の頻度、ドキュメント長の正規化に基づいて、レキシカルな関連性を計算します。<br/>ローカルメカニズムとしてデータベースエンジン内で完全に実行され、**[モデル推論](./function-and-model-inference-overview) は不要です**。 | キーワード駆動の全文検索、ドキュメント検索およびコード検索、ならびに用語の一致、低レイテンシー、決定論的な動作が重要なワークロード。 |
| Model-based Embedding Functions | Dense embeddings | 機械学習モデルを使用してテキストの意味内容をエンコードし、完全一致のキーワードを超えた類似性ベースの取得を可能にします。<br/>ホスト型モデルまたはサードパーティのモデルサービスを介して、**[モデル推論](./function-and-model-inference-overview) が必要です**。 | セマンティック検索、自然言語クエリ、Q&A および RAG パイプライン、用語の文字どおりの重複よりも概念的な類似性が重要なユースケース。 |

すべての Pre-search Functions は、ドキュメントデータとクエリテキストの両方に一貫して適用され、同じ表現空間内で取得が実行されることを保証します。

### Post-search Functions: 候補結果を再ランキングする\{#post-search-functions-rerank-candidate-results}

Post-search Functions は、**候補の取得後**に適用されます。その目的は、候補セットに項目を追加または削除することなく、**取得された候補のランキングを調整する**ことです。

これらの Function は、検索段階で返された結果のみを対象として動作し、結果の品質を向上させるために追加のランキングロジックまたは関連性シグナルを適用します。これらは、インデックス作成、取得、フィルタリングの動作には**影響しません**。影響するのは、結果の最終的な順序のみです。

次の表に、利用可能な Post-search Functions の概要を示します。

| Function の種類 | 操作対象 | 説明 | 一般的なシナリオ |
| --- | --- | --- | --- |
| Hybrid Search Rankers | ハイブリッド検索から取得された複数の結果セット | [重み付きランキング](./reranking-weighted-reranker) や [逆順位融合](./reranking-rrf)（RRF）などの手法を使用して、異なる検索戦略から取得された結果を統合し、バランスを再調整します。 | セマンティック検索とレキシカル検索を組み合わせ、バランスの取れた結果の融合を必要とするハイブリッド検索シナリオ。 |
| Rule-based Rankers | 単一ベクトル検索またはハイブリッド検索からの候補結果 | [ブースティング](./boost-ranker) や [減衰ベース](./decay-ranker-oveview) のスコアリングなど、事前定義されたルールまたは数値シグナルに基づいてランキングを調整します。 | ビジネス主導のランキングロジック、鮮度または人気度に基づくブースト、予測可能な非 ML 再ランキングを必要とするシナリオ。 |
| Model-based Rankers | 単一ベクトル検索またはハイブリッド検索からの候補結果 | 機械学習モデルを使用して関連性を評価し、学習済みのシグナルまたはセマンティックなシグナルに基づいて結果を並べ替えます。 | インテリジェントな再ランキング、セマンティック理解を用いた関連性の調整、LLM ベースの関連性評価。 |

Post-search Functions は取得済みの候補のみを対象として動作するため、結果の順序には影響しても取得範囲には影響しない調整ステップです。
