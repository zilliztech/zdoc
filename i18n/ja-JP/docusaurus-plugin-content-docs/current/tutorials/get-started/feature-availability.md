---
title: "機能の提供状況 | Cloud"
slug: /feature-availability
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "最終更新日：2025年10月13日 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-feature-availability
sidebar_label: "機能の提供状況"
sidebar_position: 14
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/feature-availability/source.md"

---

import Admonition from '@theme/Admonition';

# 機能の提供状況

*最終更新日：2025年10月13日*

機能の**提供フェーズ**は、Zilliz Cloud におけるその成熟度、安定性、推奨される使用方法を示します。以下では、機能のライフサイクルステージの概要と、ユーザーにとっての意味を説明します。

![YBh6wiorGhbetoba42DchATjnVm](https://zdoc-images.s3.us-west-2.amazonaws.com/YBh6wiorGhbetoba42DchATjnVm.png)

- **プライベートプレビュー：**

    - **定義：** プライベートプレビューの機能は活発に開発中であり、変更される可能性があります。Zilliz Cloud 内で実装およびテストされていますが、使いやすさ、安定性、コーナーケースのカバレッジが完全ではない場合があります。

    - **アクセス：** デフォルトでは利用できません。アクセスをリクエストするには、[Zilliz サポート](http://support.zilliz.com) にお問い合わせください。

    - **用途：** 本番環境のワークロードを対象としていません。

- **パブリックプレビュー：**

    - **定義：** パブリックプレビューの機能は本番環境に対応する準備がほぼ整っており、一般提供（GA）に到達する前に大幅に変更される可能性は低いです。

    - **アクセス：** 通常、最新バージョンの Milvus を使用するクラスターではデフォルトで有効になっています。クラスターが古いバージョンで実行されている場合、一部の機能にアクセスできない場合があります。その場合は、Milvus v3.0.x 以降のクラスターにアップグレードするか、[サポート](http://support.zilliz.com) にお問い合わせください。

    - **用途：** 本番環境での使用は推奨されません。

- **一般提供（GA）：**

    - <strong>定義：</strong> GA の機能は完全にリリースされており、本番環境に対応し、積極的にサポートされています。

    - **アクセス：** ほとんどのユーザーに対してデフォルトで有効になっています。ただし、価格に関する考慮事項があるエンタープライズ機能など、一部の機能は、有効化するために[営業担当者へのお問い合わせ](https://zilliz.com/contact-sales)が必要です。

    - **用途：** 本番環境で使用するためのものです。

- **非推奨のお知らせ：**

    - <strong>定義：</strong> このフェーズの機能は引き続き動作し、アクセスできますが、重大なバグ修正を除き、活発な開発は行われていません。

    - **アクセス：** 引き続き利用できますが、正式な非推奨の告知がメールで送信されています。

    - **用途：** この機能は将来削除される予定であるため、新しいソリューションへの移行を開始するには、[当社の専門家にご相談ください](https://zilliz.com/contact-sales)。

- **非推奨：**

    - <strong>定義：</strong> この機能は Zilliz Cloud から完全に削除されており、アクセスもサポートも提供されていません。

    - **アクセス：** 利用できません。

## 機能の提供フェーズを識別する方法\{#how-to-identify-a-features-availability-phase}

各機能の提供フェーズは、Zilliz Cloud のドキュメントで対応するラベルによって示されます。特に明記されていない限り、機能は一般提供（GA）であると見なされます。

## 現在の機能の提供状況\{#current-feature-availability}

### プライベートプレビュー\{#private-preview}

- [バックアップファイルのエクスポート](./export-backup-files)

- Azure リージョンでの外部ボリューム。

<Admonition type="info" title="Notes">

これらの機能へのアクセスをリクエストするには、[Zilliz サポート](http://support.zilliz.com) にお問い合わせください。

</Admonition>

### パブリックプレビュー\{#public-preview}

- [アクセスログ](./access-log-overview)

### 非推奨のお知らせ\{#deprecation-notice}

- [NumPy ファイルからのデータインポート](./data-import-numpy)

- [RESTful APIs (V1)](/reference/restful/v1)

### 非推奨\{#deprecated}

- Pipelines
