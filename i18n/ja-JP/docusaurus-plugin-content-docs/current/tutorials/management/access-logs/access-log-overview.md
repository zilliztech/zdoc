---
title: "アクセスログの概要 | Cloud"
slug: /access-log-overview
beta: PUBLIC
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "アクセスログは、クラスターでの検索およびクエリのアクティビティを記録します。独自の分析ツールでアクセスログを使用して、リクエストのパフォーマンスとアプリケーションによるデータの使用状況を把握できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-access-log-overview
sidebar_label: "アクセスログの概要"
sidebar_position: 5
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/access-log-overview/source.md"

---

import Admonition from '@theme/Admonition';

# アクセスログの概要

アクセスログは、クラスターでの検索およびクエリのアクティビティを記録します。独自の分析ツールでアクセスログを使用して、リクエストのパフォーマンスとアプリケーションによるデータの使用状況を把握できます。

## アクセスログを使用する場合\{#when-to-use-access-logs}

- **頻繁に返されるエンティティを特定します。** 検索結果とクエリ結果に最も頻繁に現れるエンティティを確認できます。

- **リクエストのパフォーマンスを調査します。** 記録されたリクエストの所要時間を比較し、検索やクエリが遅くなるパターンを特定します。

- **検索結果のスコアを確認します。** Search リクエストおよび HybridSearch リクエストで返された結果に関連するスコアを分析します。

## アクセスログの仕組み\{#how-access-logs-work}

Zilliz Cloud に記録させる内容とログの送信先は、ご自身で制御できます。

1. **記録する内容を選択します。** Search、HybridSearch、Query の各オペレーションから選択します。サンプリングを調整してログの量を制御し、分析に必要なリクエストおよび結果の詳細を選択します。

1. **ログを転送します。** クラスターのプロジェクトでオブジェクトストレージまたは HTTPS Endpoint との統合を準備し、アクセスログの転送を有効にします。統合を作成するだけでは、転送は開始されません。

1. **独自のシステムで分析します。** 受信側のサービスまたは分析ツールを使用して、配信されたログの保存、クエリ、可視化を行います。

## 留意事項\{#what-to-consider}

- **ログの件数が不完全になる場合があります。** サンプリングやエントリの欠落により、記録されたアクティビティに欠落が生じる可能性があります。リクエスト数や傾向を解釈する際は、こうした欠落を考慮してください。

- **返された結果は、データアクセスの一部のみを表します。** 返されたエンティティを数えると、それらが記録済みの結果に現れる頻度はわかりますが、リクエストの実行中にすべてのエンティティが検査された頻度はわかりません。

<Admonition type="info" title="Note">

アクセスログと監査ログは、同じクラスターで同時に有効にできません。スローログは別途構成します。所要時間のしきい値を超えたリクエストのみを調査する必要がある場合は、[スローログ](./configure-slow-logs) を参照してください。

</Admonition>

## 課金\{#billing}

この機能は現在パブリックプレビューであり、無料で利用できます。

## はじめに\{#get-started}

- [アクセスログを構成する](./configure-access-logs) — 前提条件を確認し、転送を設定して、ログが届くことを確認します。

- [Access Log Reference](./access-log-reference) — ログのフィールドとその意味を確認します。
