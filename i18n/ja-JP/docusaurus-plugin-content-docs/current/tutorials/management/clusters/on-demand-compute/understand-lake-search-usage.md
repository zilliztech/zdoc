---
title: "Lake-Search の使用量を理解する | Cloud"
slug: /understand-lake-search-usage
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Lake-Search の使用量の詳細は、請求書に含まれるクエリおよびインデックス作成のコンピュート使用量を理解するのに役立ちます。既存の請求書の使用量の詳細を CSV ファイルとしてダウンロードし、請求書と照らし合わせて確認できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-understand-lake-search-usage
sidebar_label: "Lake-Search の使用量を理解する"
sidebar_position: 120
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/understand-lake-search-usage/source.md"

---

import Procedures from '@site/src/components/Procedures';

# Lake-Search の使用量を理解する

Lake-Search の使用量の詳細では、請求書に含まれるクエリおよびインデックス作成のコンピュート使用量を把握できます。既存の請求書の使用量の詳細を CSV ファイルとしてダウンロードし、請求書と照らし合わせて確認できます。

## Lake-Search の使用量\{#lake-search-usage}

Lake-Search には 2 種類のコンピュート使用量があります。

- **Query CU 使用量**は、Lake-Search クラスターがアクティブな間に消費するコンピュートリソースを測定します。

- **Indexing CU 使用量**は、マネージドコレクションと外部コレクションのインデックス構築ワークロードが消費するコンピュートリソースを測定します。

使用量の詳細は CU-minutes 単位で表されます。料金は使用量と適用される単価に応じて決まります。コストの計算方法と請求のルールについては、[Lake-Search のコスト](/docs/lake-search-cost) を参照してください。

## 使用量の詳細をダウンロードする\{#download-usage-details}

<Procedures>

1. Zilliz Cloud コンソールで、使用量を確認する請求書を開きます。

1. Compute Cost セクションで、**Download Usage Details** をクリックします。

    ![JQGVbK7ggoQaDKxraIpcMhyBnph](https://zdoc-images.s3.us-west-2.amazonaws.com/jqgvbk7ggoqadkxraipcmhybnph.png "JQGVbK7ggoQaDKxraIpcMhyBnph")

1. Query CU または Indexing CU を選択します。

    ![Hry1bsQTEoEmkBxPtWAcD04knag](https://zdoc-images.s3.us-west-2.amazonaws.com/hry1bsqteoemkbxptwacd04knag.png "Hry1bsQTEoEmkBxPtWAcD04knag")

</Procedures>

このファイルには、選択した種類と請求書の使用量が含まれます。その種類の使用量がない場合、CSV には列ヘッダーのみが含まれます。

## Query CU 使用量を理解する\{#understand-query-cu-usage}

Query CU の CSV には、請求間隔ごとに 1 行が含まれます。

| フィールド | 説明 |
| --- | --- |
| 請求書 ID と請求書明細項目 ID | 請求書と、関連する明細項目を識別します。 |
| 請求期間の開始と終了 | UTC での請求期間の開始と終了です。開始は含み、終了は含みません。 |
| リージョン ID、プロジェクト ID、インスタンス ID | 使用量に関連するリージョン、プロジェクト、Lake-Search クラスターを識別します。 |
| セッション ID | 請求間隔を識別します。 |
| 開始時刻と終了時刻 | UTC での請求間隔の開始と終了です。秒単位の精度で記録されます。 |
| CU | 請求間隔で使用された Query CU 容量です。 |
| 請求対象の分数 | 請求間隔に対して請求される分数です。 |
| CU-minutes | CU と請求対象の分数から計算された、請求間隔の Query CU 使用量です。 |
| 計算 | 使用量の計算方法の説明です。 |

各請求間隔は 1 分単位で切り上げられます。エクスポートされた開始時刻と終了時刻は秒単位の精度であるため、これらのタイムスタンプから計算した期間は、元の請求対象の分数を再現できない場合があります。請求対象の使用量を確認するときは、エクスポート内の **Billable Minutes** と **CU-minutes** の値を使用してください。

請求セッション ID は請求間隔を識別します。これはクラスター監視ビューで使用される実行 ID とは異なるため、1 対 1 で対応すると想定しないでください。実行はコンピュートアクティベーションに関連するリクエストをグループ化しますが、CSV は請求対象の使用量を報告します。実行の詳細については、[Lake-Search の監視](./monitor-lake-search-clusters) を参照してください。

## Indexing CU 使用量を理解する\{#understand-indexing-cu-usage}

Indexing CU の CSV には、請求書の明細項目内のコレクションごとに 1 行が含まれます。

| フィールド | 説明 |
| --- | --- |
| 請求書 ID と請求書明細項目 ID | 請求書と、関連する明細項目を識別します。 |
| 請求期間の開始と終了 | UTC での請求期間の開始と終了です。開始は含み、終了は含みません。 |
| リージョン ID、プロジェクト ID、インスタンス ID | 使用量に関連するリージョン、プロジェクト、コンピュートインスタンスを識別します。 |
| データベース ID とデータベース名 | コレクションに関連するデータベースを識別します。 |
| コレクション ID とコレクション名 | 請求対象の使用量がその行に集計されているコレクションを識別します。 |
| CU-minutes | コレクションについて集計された、請求対象のインデックス作成使用量です。 |
| 計算 | 使用量の計算方法の説明です。 |

各行はコレクションの請求対象使用量を要約したものであり、個々のインデックス作成ジョブを表すものではありません。請求金額については、請求書が正式な情報源です。

## ダウンロードのトラブルシューティング\{#troubleshoot-downloads}

| 問題 | 対処方法 |
| --- | --- |
| 使用量の詳細が不完全であるか、請求書と一致しません。 | 請求書が更新されてから再試行するか、サポートにお問い合わせください。部分的なファイルは提供されません。 |
| 使用量の詳細がダウンロード上限を超えています。 | 完全なエクスポートについてサポートにお問い合わせください。 |
| 進行中のエクスポートリクエストが多すぎます。 | 後で再試行してください。 |
| ネットワーク、権限、またはセッションの問題により、ダウンロードが失敗します。 | 接続とアクセス権を確認してから、再試行してください。 |
