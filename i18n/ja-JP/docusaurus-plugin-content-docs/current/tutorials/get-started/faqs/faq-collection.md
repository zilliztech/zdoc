---
title: "FAQ: コレクション | Cloud"
slug: /faq-collection
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このトピックでは、Zilliz Cloud のコレクションを使用する際に発生する可能性のある問題と、それに対応する解決策を説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-faq-collection
sidebar_label: "FAQ: コレクション"
sidebar_position: 8
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-collection/source.md"

---

# FAQ: コレクション

このトピックでは、Zilliz Cloud のコレクションを使用する際に発生する可能性のある問題と、それに対応する解決策を説明します。

## 目次\{#contents}


- [1 つのクラスターで作成できるコレクションの数はいくつですか？](#how-many-collections-are-allowed-in-a-single-cluster)
- [クラスターの 1 つを再起動した後、コレクションを手動で再ロードする必要がありますか？](#do-i-need-to-reload-the-collections-manually-after-i-restart-one-of-my-clusters)
- [コレクションの作成時に動的フィールドが無効になっていた場合、後から有効にできますか？](#if-dynamic-field-was-disabled-when-the-collection-was-created-can-i-enable-it-later)
- [Zilliz Cloud でサポートされているインデックスのメトリックタイプは何ですか？](#what-are-the-indexing-metric-types-supported-by-zilliz-cloud)
- [作成済みのコレクションの TTL（time to live）プロパティを設定するにはどうすればよいですか？](#how-to-set-the-ttl-time-to-live-property-of-a-created-collection)
- [コレクションのロードリクエストの同時実行数はいくつですか？同時リクエスト数を増やすにはどうすればよいですか？](#what-is-the-concurrency-for-collection-loading-requests-how-can-i-increase-the-number-of-concurrent-requests)
- [コレクションのロードに失敗するのはなぜですか？どうすればよいですか？](#why-do-i-fail-to-load-collections-what-can-i-do)
- [1 つのコレクションに追加できるフィールド数に制限はありますか？](#is-there-any-limit-to-the-number-of-fields-i-can-add-in-a-collection)
- [パーティションとパーティションキーの違いは何ですか？](#whats-the-difference-between-partitions-and-partition-keys)
- [コレクションのシャード数を変更できますか？](#can-i-modify-the-number-of-shards-in-a-collection)
- [パーティション名にはどのようなルールがありますか？](#is-there-any-rules-for-partition-names)
- [異なるモデルプロバイダーごとにカスタムパラメーターを構成できますか？](#can-i-configure-custom-parameters-for-different-model-providers)



## FAQ\{#faqs}

### 1 つのクラスターで作成できるコレクションの数はいくつですか？\{#how-many-collections-are-allowed-in-a-single-cluster}


無料クラスターでは、最大5つのコレクションを作成できます。上限に達し、さらにコレクションを作成する必要がある場合は、[クラスターのデプロイオプションをアップグレード](/docs/manage-cluster)してください。

Serverless クラスターでは、最大 100 個のコレクションを作成できます。

Dedicated クラスターで作成できるコレクションの数は、クラスターの CU サイズによって異なります。詳細については、[Zilliz Cloud の制限](/docs/limits) を参照してください。



ベクトルデータベースで作成できるコレクションの最大数に達した場合は、次の操作を実行できます。


1. [ベクトルデータベースをスケール](/docs/manage-cluster)して、クエリ CU の数を増やします。



1. 未使用のコレクションを[削除](./drop-collection)します。

1. コレクションの代わりに[パーティション](./manage-partitions)を作成してみてください。

### クラスターの 1 つを再起動した後、コレクションを手動で再ロードする必要がありますか？\{#do-i-need-to-reload-the-collections-manually-after-i-restart-one-of-my-clusters}

いいえ。クラスターを再起動する前にコレクションがロードされていた場合、再起動が成功するとコレクションは自動的にロードされます。

### コレクションの作成時に動的フィールドが無効になっていた場合、後から有効にできますか？\{#if-dynamic-field-was-disabled-when-the-collection-was-created-can-i-enable-it-later}

はい。コレクションの作成後に動的フィールドを有効にすることもできます。詳細については、[コレクションの変更](./modify-collections) を参照してください。

### Zilliz Cloud でサポートされているインデックスのメトリックタイプは何ですか？\{#what-are-the-indexing-metric-types-supported-by-zilliz-cloud}

Zilliz Cloud は、次のタイプのメトリクスをサポートしています。

1. **Euclidean (L2)** は、平面上の 2 つのベクトル間の距離を測定します。結果が小さいほど、2 つのベクトルはより類似しています。

1. **Inner Product (IP)** は、2 つのベクトルを乗算します。結果が大きい正の値であるほど、2 つのベクトルはより類似しています。

1. **Cosine** は、2 つのベクトル間の角度のコサイン値を測定します。

1. **Jaccard** は、データセット間の非類似度を測定し、1 から JACCARD 類似度係数を減算することで求められます。

1. **Hamming** は、バイナリデータ文字列を測定します。同じ長さの 2 つの文字列間の距離は、ビットが異なるビット位置の数です。

### 作成済みのコレクションの TTL（time to live）プロパティを設定するにはどうすればよいですか？\{#how-to-set-the-ttl-time-to-live-property-of-a-created-collection}

SDK を使用してパラメーター **collection.ttl.seconds** の値を指定することで、コレクションの TTL を設定できます。詳細については、[コレクション TTL の設定](./set-collection-ttl) を参照してください。

次の例では、TTL を 1800 秒に設定します。

```python
collection.set_properties(properties={"collection.ttl.seconds": 1800})
```

### コレクションのロードリクエストの同時実行数はいくつですか？同時リクエスト数を増やすにはどうすればよいですか？\{#what-is-the-concurrency-for-collection-loading-requests-how-can-i-increase-the-number-of-concurrent-requests}

現在、Zilliz Cloud におけるコレクションのロードリクエストのレート制限は 1 秒あたり 1 回です。これは 1 CU クラスターの推奨値です。同時リクエスト数を増やす必要がある場合は、[リクエストを送信](https://support.zilliz.com/hc/en-us)してください。

### コレクションのロードに失敗するのはなぜですか？どうすればよいですか？\{#why-do-i-fail-to-load-collections-what-can-i-do}


失敗は、クラスターのメモリ不足が原因で発生します。クラスターをより大きな CU サイズに[スケールアップ](/docs/auto-scaling)してみてください。



### 1 つのコレクションに追加できるフィールド数に制限はありますか？\{#is-there-any-limit-to-the-number-of-fields-i-can-add-in-a-collection}

はい。1 つのコレクションに最大 64 個のフィールドを追加できます。

### パーティションとパーティションキーの違いは何ですか？\{#whats-the-difference-between-partitions-and-partition-keys}

パーティションはコレクションのサブセットです。各パーティションは親コレクションと同じデータ構造を共有しますが、コレクション内のデータのサブセットのみを含みます。パーティションは、特定の基準に基づいてデータを整理するために使用されます。

パーティションキーは、パーティションに基づく検索最適化ソリューションです。特定のスカラーフィールドをパーティションキーとして指定し、検索時にパーティションキーに基づくフィルタリング条件を指定することで、検索範囲を複数のパーティションに絞り込み、検索効率を向上させることができます。

違いは、パーティションではデータが物理的に分離されるのに対し、パーティションキーはデータを論理的にグループ化する点です。また、パーティションは手動で作成および管理する必要がありますが、パーティションキーを有効にすると、16 個のパーティションが自動的に作成され、同じパーティションキー値を持つデータは同じパーティションにルーティングされます。

詳細については、[パーティションの管理](./manage-partitions) および [パーティションキーの使用](./use-partition-key) を参照してください。

### コレクションのシャード数を変更できますか？\{#can-i-modify-the-number-of-shards-in-a-collection}


はい。シャード数を変更するには、「[コレクションのクローン](/docs/manage-collections-console)」機能を使用します。



1. 対象コレクションの **Overview** ページに移動します。

1. **Actions** ドロップダウンで **Clone** を選択します。

1. ダイアログで、次の設定を行います。

    - コレクション名を入力します。

    - **Clone scope** を **Collection schema and data**（コレクションのスキーマとデータ）に設定します。

    - **Settings** を展開し、目的のシャード数を指定します。

    - **Clone** をクリックします。

1. クローンされたコレクションが作成されたら、アプリケーションコードを更新して、新しくクローンされたコレクションを使用します。

### パーティション名にはどのようなルールがありますか？\{#is-there-any-rules-for-partition-names}

はい。パーティション名には、英字、数字、アンダースコア（"_"）、およびハイフン（"-"）のみを使用でき、数字またはハイフンで始めることはできません。


### 異なるモデルプロバイダーごとにカスタムパラメーターを構成できますか？\{#can-i-configure-custom-parameters-for-different-model-providers}

はい、異なるモデルプロバイダーに対してカスタムパラメーターがサポートされています。サポートされているパラメーターの完全なリストについては、各プロバイダーの公式ドキュメントを参照してください：

- [OpenAI](https://platform.openai.com/docs/api-reference/embeddings)

- [Cohere](https://docs.cohere.com/reference/embed)

- [Voyage AI](https://docs.voyageai.com/docs/embeddings)

