---
title: "FAQ: コレクション | BYOC"
slug: /faq-collection
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このトピックでは、Zilliz Cloud のコレクションを使用する際に発生する可能性のある問題と、それに対応する解決策を一覧表示します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-faq-collection
sidebar_label: "FAQ: コレクション"
sidebar_position: 8
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-collection/source.md"

---

# FAQ: コレクション

このトピックでは、Zilliz Cloud のコレクションを使用する際に発生する可能性のある問題と、それに対応する解決策を一覧表示します。

## 目次\{#contents}



- [1つのクラスターでは何個のコレクションが許可されていますか？](#how-many-collections-are-allowed-in-a-single-cluster)
- [クラスターを再起動した後、コレクションを手動で再ロードする必要はありますか？](#do-i-need-to-reload-the-collections-manually-after-i-restart-one-of-my-clusters)
- [コレクション作成時に dynamic field を無効にしていた場合、後から有効にできますか？](#if-dynamic-field-was-disabled-when-the-collection-was-created-can-i-enable-it-later)
- [Zilliz Cloud でサポートされているインデックス作成メトリックタイプは何ですか？](#what-are-the-indexing-metric-types-supported-by-zilliz-cloud)
- [作成済みのコレクションの TTL（time to live）プロパティを設定するにはどうすればよいですか？](#how-to-set-the-ttl-time-to-live-property-of-a-created-collection)
- [コレクションのロードリクエストの同時実行数はいくつですか？同時リクエスト数を増やすにはどうすればよいですか？](#what-is-the-concurrency-for-collection-loading-requests-how-can-i-increase-the-number-of-concurrent-requests)
- [コレクションのロードに失敗するのはなぜですか？どうすればよいですか？](#why-do-i-fail-to-load-collections-what-can-i-do)
- [コレクションに追加できる field 数に制限はありますか？](#is-there-any-limit-to-the-number-of-fields-i-can-add-in-a-collection)
- [partition と partition key の違いは何ですか？](#whats-the-difference-between-partitions-and-partition-keys)
- [コレクション内の shard 数を変更できますか？](#can-i-modify-the-number-of-shards-in-a-collection)
- [partition 名にルールはありますか？](#is-there-any-rules-for-partition-names)


## FAQs\{#faqs}

### 1つのクラスターでは何個のコレクションが許可されていますか？\{#how-many-collections-are-allowed-in-a-single-cluster}



クラスターで許可されるコレクション数は、クラスターの CU サイズによって異なります。詳細については、[Zilliz Cloud Limits](/docs/byoc/limits) を参照してください。


ベクトルデータベースで許可されているコレクションの最大数に達した場合は、次の操作を実行できます。



1. ベクトルデータベースをより多くのクエリ CU に[スケール](/docs/byoc/manage-cluster)します。


1. 使用していないコレクションを[削除](./drop-collection)します。

1. コレクションの代わりに [partition](./manage-partitions) を作成してみてください。

### クラスターを再起動した後、コレクションを手動で再ロードする必要はありますか？\{#do-i-need-to-reload-the-collections-manually-after-i-restart-one-of-my-clusters}

いいえ。クラスターの再起動前にコレクションがロードされていれば、再起動が成功すると自動的にロードされます。

### コレクション作成時に dynamic field を無効にしていた場合、後から有効にできますか？\{#if-dynamic-field-was-disabled-when-the-collection-was-created-can-i-enable-it-later}

はい。コレクションの作成後でも dynamic field を有効にできます。詳細については、[Modify コレクション](./modify-collections) を参照してください。

### Zilliz Cloud でサポートされているインデックス作成メトリックタイプは何ですか？\{#what-are-the-indexing-metric-types-supported-by-zilliz-cloud}

Zilliz Cloud は以下の種類のメトリックをサポートしています。

1. **Euclidean (L2)** は、平面上の 2 つのベクトル間の距離を測定します。結果が小さいほど、2 つのベクトルはより類似しています。

1. **Inner Product (IP)** は、2 つのベクトルを乗算します。結果がより正であるほど、2 つのベクトルはより類似しています。

1. **Cosine** は、2 つのベクトル間の角度の cosine 値を測定します。

1. **Jaccard** は、データセット間の非類似度を測定し、JACCARD 類似度係数を 1 から引くことで求められます。

1. **Hamming** は、バイナリデータ文字列を測定します。同じ長さの 2 つの文字列間の距離は、ビットが異なるビット位置の数です。

### 作成済みのコレクションの TTL（time to live）プロパティを設定するにはどうすればよいですか？\{#how-to-set-the-ttl-time-to-live-property-of-a-created-collection}

SDK を使用して、パラメータ **コレクション.ttl.seconds** の値を指定することで、コレクションの TTL を設定できます。詳細については、[Set コレクション TTL](./set-collection-ttl) を参照してください。

次の例では、TTL を 1800 秒に設定しています。

```python
collection.set_properties(properties={"collection.ttl.seconds": 1800})
```

### コレクションのロードリクエストの同時実行数はいくつですか？同時リクエスト数を増やすにはどうすればよいですか？\{#what-is-the-concurrency-for-collection-loading-requests-how-can-i-increase-the-number-of-concurrent-requests}

現在、Zilliz Cloud におけるコレクションのロードリクエストのレート制限は 1 秒あたり 1 件です。これは 1 CU クラスターに対する推奨値です。同時リクエスト数を増やす必要がある場合は、[リクエストを送信](https://support.zilliz.com/hc/en-us)してください。

### コレクションのロードに失敗するのはなぜですか？どうすればよいですか？\{#why-do-i-fail-to-load-collections-what-can-i-do}



この失敗は、クラスターのメモリ不足が原因です。クラスターをより大きい CU サイズに[スケールアップ](/docs/byoc/auto-scaling)してみてください。


### コレクションに追加できる field 数に制限はありますか？\{#is-there-any-limit-to-the-number-of-fields-i-can-add-in-a-collection}

はい。1つのコレクションに追加できる field は最大 64 個です。

### partition と partition key の違いは何ですか？\{#whats-the-difference-between-partitions-and-partition-keys}

partition はコレクションのサブセットです。各 partition は親コレクションと同じデータ構造を共有しますが、コレクション内のデータの一部だけを含みます。partition は、特定の基準に基づいてデータを整理するために使用されます。

partition key は、partition に基づく検索最適化ソリューションです。特定のスカラーフィールドを partition key に指定し、検索時に partition key に基づくフィルタリング条件を指定することで、検索範囲を複数の partition に絞り込み、検索効率を向上させることができます。

違いは、partition ではデータが物理的に分離される一方、partition key ではデータが論理的にグループ化される点です。また、partition は手動で作成および管理する必要がありますが、partition key を有効にすると 16 個の partition が自動的に作成され、同じ partition key 値を持つデータは同じ partition にルーティングされます。

詳細については、[Manage Partitions](./manage-partitions) および [Use Partition Key](./use-partition-key) を参照してください。

### コレクション内の shard 数を変更できますか？\{#can-i-modify-the-number-of-shards-in-a-collection}



はい。シャード数を変更するには、"[コレクションの複製](/docs/byoc/manage-collections-console)" 機能を使用します。


1. 対象コレクションの **Overview** ページに移動します。

1. **Actions** ドロップダウンで **Clone** を選択します。

1. ダイアログで、以下を行います。

    - コレクション名を入力します。

    - **Clone scope** を **コレクションのスキーマとデータ** に設定します。

    - **Settings** を展開し、必要な shard 数を指定します。

    - **Clone** をクリックします。

1. clone されたコレクションが作成されたら、アプリケーションコードを更新して新しく clone されたコレクションを使用します。

### partition 名にルールはありますか？\{#is-there-any-rules-for-partition-names}

はい。partition 名には、文字、数字、アンダースコア（“_”）、ハイフン（“-”）のみを使用でき、数字またはハイフンで始めることはできません。

