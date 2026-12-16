---
title: "リリースノート（2024年5月15日） | Cloud"
slug: /release-notes-280
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "今回の Zilliz Cloud のアップデートでは、Serverless プランが BETA で導入されます。このプランは、クエリ量が変動するアプリケーション向けに設計されており、最小限の構成でシームレスなスケーラビリティを提供します。このプランは現在、GCP us-west1（Oregon）で利用可能で、BETA 期間中は無料トライアルが含まれます。さらに、Dedicated クラスターで新しいリージョンがサポートされます。Azure では Germany West Central（Frankfurt）、GCP では europe-west3（Frankfurt）と us-east-4（Virginia）です。今回のリリースでは、モニタリングメトリクス、検索精度制御、インポートジョブに関するいくつかの機能強化も導入されています。 | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-280
sidebar_label: "2024年5月15日"
sidebar_position: 27
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-280/source.md"

---

# リリースノート（2024年5月15日）

今回の Zilliz Cloud のアップデートでは、Serverless プランが BETA で導入されます。このプランは、クエリ量が変動するアプリケーション向けに設計されており、最小限の構成でシームレスなスケーラビリティを提供します。このプランは現在、**GCP us-west1（Oregon）** で利用可能で、BETA 期間中は無料トライアルが含まれます。さらに、Dedicated クラスターでは、Azure 向けの **Germany West Central（Frankfurt）**、GCP 向けの **europe-west3（Frankfurt）** と **us-east-4（Virginia）** という新しいリージョンがサポートされます。今回のリリースでは、モニタリングメトリクス、検索精度制御、インポートジョブに関するいくつかの機能強化も導入されています。

### Milvus 互換性\{#milvus-compatibility}

このリリースは **Milvus 2.3.x** と互換性があります。

## Serverless ベータ\{#serverless-beta}

Serverless プランは、クエリ量が変動する、または散発的なアプリケーション向けに調整されており、構成と最適化の負担を最小限に抑えながら、シームレスなスケーラビリティを提供します。ワークロードの需要に合わせて自動スケーリングする Serverless クラスターを備え、使いやすさと迅速なセットアップを実現します。

Serverless は現在 **BETA** で提供され、**GCP us-west1（Oregon）** で利用できます。無料トライアルでは、支払い方法を追加することなく、Serverless クラスターを最大 1 つ作成できます。

詳細については、[デプロイとプランの比較](/docs/select-zilliz-cloud-service-plans) を参照してください。

## 利用可能なリージョンの追加\{#more-available-regions}

新しい Azure リージョン：

- Germany West Central（Frankfurt）

新しい GCP リージョン：

- europe-west3（Frankfurt）

- us-east-4（Virginia）

利用可能なすべてのクラウドリージョンについては、[クラウドプロバイダーとリージョン](/docs/cloud-providers-and-regions) を参照してください。

## パイプライン\{#pipelines}

- テキストパイプライン

    ドキュメントをまとめて取り込むことに加えて、検索用に製品説明やドキュメントチャンクなどのテキスト文字列を取り込むこともできるようになりました。これにより、RAG やセマンティック検索の開発における柔軟性が高まります。

- 画像パイプライン

    画像検索のユースケースを実現するため、新たに追加された画像パイプラインは、ベクトル埋め込みを生成し、画像 URL をクエリ入力として受け取ることができます。これにより、画像を画像で検索する必要があるアプリケーションを実装できます。

- パイプラインを既存のコレクションで使用できるようになりました。REST API では、パイプラインのロジックが既存のコレクションのスキーマと一致していれば、create pipeline リクエストで既存のベクトルコレクションを宛先として指定できます（例：パイプラインが "publish_date" というフィールドの PRESERVE を指定した場合、そのフィールドもコレクションスキーマに存在している必要があります）。

## 機能強化\{#enhancements}

今回のリリースには、一連の機能強化も含まれています：

- クラスターを監視するための[メトリクス](/docs/metrics-alerts-reference)が増えました。

- 精度制御用の検索パラメーターが用意されており、再現率と検索パフォーマンスのトレードオフを調整する 5 つのレベルを提供します。詳細については、[level パラメーターについて](/docs/autoindex-explained) を参照してください。

- 1 つのコレクションで、実行中または保留中のインポートジョブを最大 10 個使用できます。
