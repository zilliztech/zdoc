---
title: "FAQ: モニターとメトリクス | Cloud"
slug: /faq-monitors-and-metrics
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このトピックでは、Zilliz Cloud で発生する可能性があるモニターとメトリクスに関する問題と、それに対応する解決策を一覧で示します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-faq-monitors-and-metrics
sidebar_label: "FAQ: モニターとメトリクス"
sidebar_position: 18
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-monitors-and-metrics/source.md"

---

# FAQ: モニターとメトリクス

このトピックでは、Zilliz Cloud で発生する可能性があるモニターとメトリクスに関する問題と、それに対応する解決策を一覧で示します。

## 目次\{#contents}

- [挿入と削除の操作を頻繁に行うと、クラスターの CU 容量とストレージ使用量が一時的に増加するのはなぜですか？](#why-does-the-clusters-cu-capacity-and-storage-usage-increase-temporarily-during-frequent-insert-and-delete-operations)
- [クラスターのメモリクォータを使い果たしてデータを挿入できなくなった場合はどうすればよいですか？](#what-can-i-do-if-my-cluster-memory-quota-has-been-exhausted-and-i-cannot-insert-data-as-a-result)
- [コレクションを削除してもメモリ消費量が減少しないのはなぜですか？](#why-doesnt-the-memory-consumption-decrease-even-if-i-dropped-a-collection)

## FAQ\{#faqs}

### 挿入と削除の操作を頻繁に行うと、クラスターの CU 容量とストレージ使用量が一時的に増加するのはなぜですか？\{#why-does-the-clusters-cu-capacity-and-storage-usage-increase-temporarily-during-frequent-insert-and-delete-operations}

挿入と削除の操作を頻繁に行うと、*[Compaction](https://milvus.io/blog/2022-2-21-compact.md)* と呼ばれる内部プロセスがトリガーされます。

- **挿入の場合**: Compaction は、小さなセグメントをより大きなセグメントに統合し、検索パフォーマンスを大幅に向上させることができます。

- **削除の場合**: データはすぐには削除されません。代わりに削除対象としてマークされ、Compaction の実行後にのみ削除されます。

Compaction 中は、新しいセグメントが一時的に作成されるため、ストレージ使用量と CU 容量が短期的に増加する可能性があります。ガベージコレクション（GC）が実行されると、古いセグメントが削除され、ストレージと CU 容量の両方が想定されるレベルまで減少します。

この動作は正常であり、システムパフォーマンスには影響しません。

### クラスターのメモリクォータを使い果たしてデータを挿入できなくなった場合はどうすればよいですか？\{#what-can-i-do-if-my-cluster-memory-quota-has-been-exhausted-and-i-cannot-insert-data-as-a-result}

次の 2 つの方法を試すことができます。


1. クラスターをより大きな CU サイズに[スケールアップ](/docs/manage-cluster)します。CU サイズが大きいクラスターは、より多くのデータを処理できます。



1. メモリ使用量を節約するには、頻繁に使用されていないロード済みコレクションを解放します。

### コレクションを削除してもメモリ消費量が減少しないのはなぜですか？\{#why-doesnt-the-memory-consumption-decrease-even-if-i-dropped-a-collection}

削除されたコレクション内のデータは、24 時間後にクリーンアップされます。24 時間経過してもメモリ消費量が減少しない場合は、[リクエストを送信](https://support.zilliz.com/hc/en-us)してください。
