---
title: "FAQ: モニターとメトリクス | Cloud"
slug: /faq-monitors-and-metrics
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このトピックでは、Zilliz Cloud で発生する可能性があるモニターとメトリクスに関する問題と、その解決策を一覧表示します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-faq-monitors-and-metrics
sidebar_label: "FAQ: モニターとメトリクス"
sidebar_position: 18
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-monitors-and-metrics/source.md"

---

# FAQ: モニターとメトリクス

このトピックでは、Zilliz Cloud で発生する可能性があるモニターとメトリクスに関する問題と、その解決策を一覧表示します。

## 目次\{#contents}

- [頻繁な挿入および削除操作中に、クラスターの CU 容量とストレージ使用量が一時的に増加するのはなぜですか？](#why-does-the-clusters-cu-capacity-and-storage-usage-increase-temporarily-during-frequent-insert-and-delete-operations)
- [クラスターのメモリクォータが枯渇し、その結果データを挿入できない場合はどうすればよいですか？](#what-can-i-do-if-my-cluster-memory-quota-has-been-exhausted-and-i-cannot-insert-data-as-a-result)
- [コレクションを削除してもメモリ消費量が減少しないのはなぜですか？](#why-doesnt-the-memory-consumption-decrease-even-if-i-dropped-a-collection)

## よくある質問\{#faqs}

### 頻繁な挿入および削除操作中に、クラスターの CU 容量とストレージ使用量が一時的に増加するのはなぜですか？\{#why-does-the-clusters-cu-capacity-and-storage-usage-increase-temporarily-during-frequent-insert-and-delete-operations}

頻繁な挿入および削除操作では、*[Compaction](https://milvus.io/blog/2022-2-21-compact.md)* と呼ばれる内部プロセスがトリガーされます。

- **挿入の場合**: Compaction により小さいセグメントがより大きいセグメントに統合され、検索パフォーマンスが大幅に向上する場合があります。

- **削除の場合**: データはすぐには削除されず、削除対象としてマークされ、Compaction 後にのみ削除されます。

Compaction 中は新しいセグメントが一時的に作成されるため、ストレージ使用量と CU 容量が一時的に増加する可能性があります。ガベージコレクション（GC）が行われると古いセグメントが削除され、ストレージと CU 容量の両方が想定されるレベルまで減少します。

この動作は正常であり、システムパフォーマンスに影響しません。

### クラスターのメモリクォータが枯渇し、その結果データを挿入できない場合はどうすればよいですか？\{#what-can-i-do-if-my-cluster-memory-quota-has-been-exhausted-and-i-cannot-insert-data-as-a-result}

次の2つの方法を試すことができます。


1. クラスターをより大きい CU サイズに[スケールアップ](/docs/manage-cluster)します。CU サイズが大きいクラスターは、より多くのデータを処理できます。



1. メモリ使用量を節約するために、頻繁に使用されていないロード済みのコレクションを解放します。

### コレクションを削除してもメモリ消費量が減少しないのはなぜですか？\{#why-doesnt-the-memory-consumption-decrease-even-if-i-dropped-a-collection}

削除されたコレクションのデータは、24 時間後にクリーンアップされます。24 時間経過してもメモリ消費量が減少しない場合は、[リクエストを送信](https://support.zilliz.com/hc/en-us) してください。
