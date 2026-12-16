---
title: "監査ログのコスト | Cloud"
slug: /audit-log-cost
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "監査ログを有効にすると、Zilliz Cloud はログサービスをデプロイします。これらのログの収集、処理、転送には追加のシステムリソースが消費されるため、対応する料金が発生します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-audit-log-cost
sidebar_label: "監査ログ"
sidebar_position: 125
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/audit-log-cost/source.md"

---

# 監査ログのコスト

[監査ログ](./audit-logs)を有効にすると、Zilliz Cloud はログサービスをデプロイします。これらのログの収集、処理、転送には追加のシステムリソースが消費されるため、対応する料金が発生します。

監査ログ機能の使用にかかる合計コストは、次のコンポーネントの合計です。

- [監査ログの CU コスト](./audit-log-cost#audit-logs-cu-cost)：監査ログのコレクションと処理で消費されるコンピューターリソースのコストです。

- [データ転送コスト](./audit-log-cost#data-transfer-cost)：ログをオブジェクトストレージに転送するコストです。

## 監査ログの CU コスト\{#audit-logs-cu-cost}

```plaintext
Audit Logs CU Cost = Audit Logs CU Unit Price x Total Number of Query CU x Audit Logs Runtime
```

- **監査ログ CU 単価**：クラスターのリージョンとプロジェクトプランによって決まります。詳細な料金については、[Zilliz Cloud Pricing Guide](https://zilliz.com/pricing/pricing-guide) を参照してください。

- **クエリ CU の合計数**：レプリカを考慮した、クラスター内のクエリ CU の合計数です。

    ```plaintext
    Total Number of Query CU = Query CU × Replica Count
    ```

    たとえば、クエリ CU が 2つ、レプリカが 2つあるクラスターの合計は 4 CU です。

- **監査ログの実行時間**：監査ログ機能が有効になっている合計時間です。実行時間は `Disable Time Point − Enable Time Point` で計算されます。クラスターが **Suspended** ステータスである場合、または監査ログ機能が **Abnormal** ステータスである場合、停止中は監査ログ機能によってコンピューティングリソースが消費されないため、その時間は計算から除外されます。実行時間の計算例については、[例](./audit-log-cost#example) を参照してください。

## データ転送コスト\{#data-transfer-cost}

監査ログは、オブジェクトストレージバケットに転送できます。現在、Zilliz Cloud では、クラスターと同じクラウドリージョンに作成されたオブジェクトストレージバケットへのログ転送のみをサポートしています。

リージョン内のデータ転送には、現在追加料金は発生しません。

データ転送の料金の詳細については、[Data Transfer](/docs/data-transfer-cost) を参照してください。

## 例\{#example}

クラスター構成が次のとおりであるとします。

- **プロジェクトプラン：** Enterprise

- **クラスターのデプロイオプション：** Dedicated

- **クラウドプロバイダーとリージョン：** AWS us-east-1（バージニア）

- **CU サイズ：** 8 CU

- **レプリカ数：** 2

- **監査ログの実行時間：**

    ![JKGIwkjiyhRr2ebq4eKcUsZOn8d](https://zdoc-images.s3.us-west-2.amazonaws.com/JKGIwkjiyhRr2ebq4eKcUsZOn8d.png)

    上図に示すように、

    - 監査ログは 2025 年 8 月 1 日 12:00 に有効になりました。

    - クラスターは 2025 年 8 月 1 日 24:00 に停止されました。

    - クラスターは 2025 年 8 月 2 日 12:00 に再開され、2025 年 8 月 3 日 12:00 に削除されるまで実行されました。

    合計実行時間は `(24 − 12) + 24 = 36 hours` です。

プロジェクトプラン、クラウドプロバイダー、リージョンの情報に基づき、[料金ガイドページ](https://zilliz.com/pricing/pricing-guide) で確認できる監査ログの単価は **&#36;0.031/hour**.

CU サイズとレプリカ数の情報から、クエリ CU の合計サイズは `8 CU x 2 Replica = 16 CU` です。

監査ログの CU コストの合計は `$0.031 x 16 x 36 = $17.856` です。

データ転送コストは、同一リージョン内での転送であるため **&#36;0** です。

監査ログの合計コストは `$17.856 + $0.00 = $17.856` です。

## FAQ\{#faqs}

1. **クラスターが停止している場合、監査ログの料金は発生しますか？**
いいえ。監査ログの CU 料金は、機能が有効でクラスターがアクティブに実行されている場合にのみ適用されます。"Suspended" 状態の時間は除外されます。

1. **監査ログを転送する際にデータ転送料金はかかりますか？**
リージョン内転送は無料です。リージョン間転送（現在はサポートされていません）では追加料金が発生する場合があります。

1. **監査ログが有効になっていても、実際にログが生成されない場合、料金は発生しますか？**
はい。監査ログの CU 料金は、ログが生成されるかどうかに関係なく、機能が有効な間のクラスターのクエリ CU サイズと実行時間に基づいて計算されます。ログが生成されない場合、データ転送コストは &#36;0 になる場合があります。

1. **料金は、生成されるログの実際の量（例：高 QPS と低 QPS のワークロード）によって変わりますか？**
 いいえ。監査ログの CU コストは、クラスターのクエリ CU サイズと実行時間のみに依存し、生成されるログの量には依存しません。
