---
title: "機能の提供状況 | Cloud"
slug: /feature-availability
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "最終更新日 2025年10月13日 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-feature-availability
sidebar_label: "機能の提供状況"
sidebar_position: 14
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/feature-availability/source.md"

---

import Admonition from '@theme/Admonition';

# 機能の提供状況

*最終更新日: 2025年10月13日*

機能の**提供フェーズ**は、Zilliz Cloud におけるその機能の成熟度、安定性、および推奨される使用方法を示します。以下では、機能のライフサイクルの各段階の概要と、それがユーザーにとって何を意味するかについて説明します。

![YBh6wiorGhbetoba42DchATjnVm](https://zdoc-images.s3.us-west-2.amazonaws.com/YBh6wiorGhbetoba42DchATjnVm.png)

- **プライベートプレビュー:**

    - **定義:** プライベートプレビューの機能は活発に開発中であり、変更される可能性があります。Zilliz Cloud 内で実装およびテストされていますが、完全なユーザビリティ、安定性、およびコーナーケースへの対応はまだ備わっていない場合があります。

    - **アクセス**: デフォルトでは利用できません。アクセスをリクエストするには、[Zilliz サポート](http://support.zilliz.com) にお問い合わせください。

    - **使用方法**: 本番ワークロードを対象としていません。

- **パブリックプレビュー:**

    - **定義:** パブリックプレビューの機能は本番環境で利用できる状態に近づいており、一般提供（GA）に到達する前に大幅に変更される可能性はほとんどありません。

    - **アクセス**: 通常、クラスターの Milvus バージョンをアップグレードするとデフォルトで有効になります。クラスターが古いバージョンの Milvus を実行している場合、一部の機能にアクセスできないことがあります。その場合は、クラスターをアップグレードするために [サポート](http://support.zilliz.com) にお問い合わせください。

    - **使用方法:** 本番環境での使用は推奨されません。

- **一般提供（GA）:**

    - <strong>定義:</strong> GA 機能は完全にリリースされ、本番環境に対応しており、積極的にサポートされています。

    - **アクセス**: ほとんどのユーザーに対してデフォルトで有効になります。ただし、料金面の検討が必要なエンタープライズ機能など、一部の機能については、有効化するために[営業担当者への問い合わせ](https://zilliz.com/contact-sales) が必要です。

    - **使用方法**: 本番環境での使用を目的としています。

- **非推奨のお知らせ:**

    - <strong>定義:</strong> このフェーズの機能は引き続き動作し、アクセスできますが、重大なバグの修正を除き、活発な開発は行われていません。

    - **アクセス**: 引き続き利用できますが、正式な非推奨の告知がメールで送信されています。

    - **使用方法**: この機能は将来の日付で削除される予定であるため、新しいソリューションへの移行を開始するには、[専門家に相談してください](https://zilliz.com/contact-sales)。

- **非推奨:**

    - <strong>定義:</strong> この機能は Zilliz Cloud から完全に削除されており、アクセスもサポートも提供されていません。

    - **アクセス**: 利用できません。

## 機能の提供フェーズを特定する方法\{#how-to-identify-a-features-availability-phase}

各機能の提供フェーズは、Zilliz Cloud ドキュメント内の対応するラベルで示されます。特に明記されていない限り、機能は一般提供（GA）であると見なされます。

## 現在の機能提供状況\{#current-feature-availability}

### プライベートプレビュー\{#private-preview}

- [バックアップファイルをエクスポートする](./export-backup-files)

- Azure リージョンの外部ボリューム。

<Admonition type="info" title="Notes">

これらの機能にアクセスするには、[Zilliz サポート](http://support.zilliz.com) に問い合わせてください。

</Admonition>

### パブリックプレビュー\{#public-preview}

<Admonition type="info" title="Notes">

以下の機能にアクセスするには、クラスターの Milvus バージョンをアップグレードしてください。詳細は、[プレビュー機能向けにクラスターをアップグレードする](/docs/manage-cluster#upgrade-cluster-for-preview-features) を参照してください。

</Admonition>

- [クエリ](/docs/get-and-scalar-query) および [検索](/docs/single-vector-search) での ORDER BY

- [クエリ集約](/docs/get-and-scalar-query)

- [検索集約](/docs/search-aggregation)

- [正規表現フィルタリング](/docs/pattern-match)

- [Membership Match フィルタリング](/docs/membership-match)

- [MinHash 関数](/docs/minhash-function)

- [`TEXT`](/docs/use-text-field)[ データ型](/docs/use-text-field)

- [既存のコレクションに Function とそのフィールドを追加する](/docs/add-fields-to-an-existing-collection)

- [フィールドと Function を削除する](/docs/add-fields-to-an-existing-collection)

- [StructArray の要素レベルの検索](/docs/use-array-of-structs)

- [StructArray のマッチフィルター](/docs/struct-array-filtering)

- [エンティティレベルの TTL](/docs/set-collection-ttl)

### 非推奨のお知らせ\{#deprecation-notice}

- [NumPy ファイルからデータをインポートする](./data-import-numpy)

- [RESTful APIs (V1)](/reference/restful/v1)

### 非推奨\{#deprecated}

- Pipelines
