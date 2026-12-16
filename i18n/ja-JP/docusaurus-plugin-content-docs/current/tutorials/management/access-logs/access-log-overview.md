---
title: "アクセスログの概要 | Cloud"
slug: /access-log-overview
beta: PUBLIC
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "アクセスログは、クラスター上の検索およびクエリのアクティビティを記録します。独自の分析ツールと組み合わせて使用することで、リクエストのパフォーマンスやアプリケーションによるデータの利用状況を把握できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-access-log-overview
sidebar_label: "アクセスログの概要"
sidebar_position: 5
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/access-log-overview/source.md"

---

import Admonition from '@theme/Admonition';

# アクセスログの概要

アクセスログは、クラスター上の検索およびクエリのアクティビティを記録します。独自の分析ツールと組み合わせることで、リクエストのパフォーマンスと、アプリケーションによるデータの利用状況を把握できます。

## アクセスログを使用する場合\{#when-to-use-access-logs}

- **頻繁に返されるエンティティを特定します。** 検索結果とクエリ結果で最も頻繁に現れるエンティティを確認します。

- **リクエストのパフォーマンスを調査します。** 記録されたリクエストの所要時間を比較し、低速な検索およびクエリのパターンを見つけます。

- **検索結果のスコアを確認します。** Search リクエストと HybridSearch リクエストで返された結果に関連付けられたスコアを分析します。

## アクセスログの仕組み\{#how-access-logs-work}

Zilliz Cloud が記録する内容と、ログの送信先を制御できます。

1. **記録する内容を選択します。** Search、HybridSearch、Query の各操作から選択します。サンプリングを調整してログ量を制御し、分析に必要なリクエストと結果の詳細を選択します。

1. **ログを転送します。** クラスターのプロジェクトでオブジェクトストレージまたは HTTPS Endpoint の統合を準備し、アクセスログ転送を有効にします。統合を作成するだけでは転送は開始されません。

1. **独自のシステムで分析します。** 受信側のサービスまたは分析ツールを使用して、配信されたログを保存、クエリ、可視化します。

## 考慮すべき点\{#what-to-consider}

- **ログの件数が不完全になる場合があります。** サンプリングと破棄されたエントリにより、記録されたアクティビティに欠落が生じることがあります。リクエスト数や傾向を解釈する際は、これらの欠落を考慮してください。

- **返される結果は、データアクセスの一部のみを示します。** 返されたエンティティを数えることでわかるのは、それらが記録された結果にどのくらいの頻度で現れるかであり、リクエストの実行中に各エンティティがどのくらいの頻度で検査されたかではありません。

<Admonition type="info" title="Note">

アクセスログと監査ログは、同じクラスターで同時に有効にすることはできません。スローログは個別に設定します。所要時間のしきい値を超えるリクエストのみを調査する場合は、[スローログ](./configure-slow-logs) を参照してください。

</Admonition>

## 料金\{#billing}

この機能は現在パブリックプレビュー中であり、無料で利用できます。

## はじめに\{#get-started}

- [アクセスログを設定する](./configure-access-logs) — 前提条件を確認し、転送を設定して、ログが到着することを検証します。

- [Access Log Reference](./access-log-reference) — ログのフィールドとその意味を調べます。
