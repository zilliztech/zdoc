---
title: "リリースノート（2025年1月27日） | Cloud"
slug: /release-notes-2130
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud は Milvus 2.5 をサポートするようになり、セマンティック検索を補完する全文検索を導入しました。この機能では、効率的な保存と検索を実現する BM25 メトリクスとスパースベクトルを使用し、テキストを変換せずに直接クエリできます。また、今回のアップデートにより、Private Link を使用して BYOC デプロイメントのセキュリティを強化し、コンプライアンス対応を容易にし、ネットワーク設定を簡素化しています。さらに、AWS CloudFormation による自動デプロイメントがサポートされるようになり、大規模な小容量ファイルのインポート処理が最適化され、データ取り込みが高速化されました。 | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-2130
sidebar_label: "2025年1月27日"
sidebar_position: 20
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-2130/source.md"

---

# リリースノート（2025年1月27日）

Zilliz Cloud は Milvus 2.5 をサポートするようになり、セマンティック検索を補完する全文検索を導入しました。この機能では、効率的な保存と検索を実現する BM25 メトリクスとスパースベクトルを使用し、テキストを変換せずに直接クエリできます。また、今回のアップデートにより、Private Link を使用して BYOC デプロイメントのセキュリティを強化し、コンプライアンス対応を容易にし、ネットワーク設定を簡素化しています。さらに、AWS CloudFormation による自動デプロイメントがサポートされるようになり、大規模な小容量ファイルのインポート処理が最適化され、データ取り込みが高速化されました。

## Milvus 互換性\{#milvus-compatibility}

このリリースは **Milvus v2.4.x** と互換性があります。

クラスターをアップグレードする場合は、アップグレード後に **Milvus 2.5.x** の機能を利用できます。利用可能な機能の詳細を確認するには、Zilliz Cloud コンソールの **クラスター Details** ページで **Try Preview Features** をクリックしてください。

![KkqKbUfwwomTRBxKSwTcVjv0nLf](https://zdoc-images.s3.us-west-2.amazonaws.com/kkqkbufwwomtrbxkswtcvjv0nlf.png "KkqKbUfwwomTRBxKSwTcVjv0nLf")

## Zilliz Cloud が Milvus 2.5 をサポートし、全文検索を導入\{#zilliz-cloud-now-supports-milvus-25-in-public-preview-introducing-full-text-search}

Zilliz Cloud は Milvus 2.5 と互換性を持つようになりました。このアップデートでは、**全文検索**という主要な新機能が導入されています。これは、レキシカル検索またはキーワード検索とも呼ばれます。検索を始めたばかりの場合でも、全文検索を使用すれば、ドキュメント内の特定の単語やフレーズを探してドキュメントを見つけることができます。これは、Google で検索する場合と同様です。これは、単に単語の完全一致を探すのではなく、意味を理解することに重点を置く既存の**セマンティック検索**機能を補完します。

この実装では、ドキュメント類似性のために **業界標準の BM25** メトリックを使用し、**スパースベクトル** をベースとしているため、効率的な保存と検索が可能です。簡単に言うと、スパースベクトルはほとんどの値がゼロになる形でテキストを表現します。大きなスプレッドシートの中で、いくつかのセルにだけ数値が入り、残りは空である状態を想像してください。この効率性は、ベクトルを検索の基盤とする Milvus の中核思想に沿ったものです。

このアプローチの大きな利点は、**事前に手動でスパースベクトルに変換する必要なく、直接テキストを挿入してクエリできることです。** これにより、Zilliz Cloud は非構造化データ処理の完全なサポートにさらに一歩近づきます。

詳細については、[全文検索](./full-text-search) を参照してください。

## BYOC - セキュリティ強化とデプロイの簡素化\{#byoc-enhanced-security-and-simplified-deployment}

このリリースにより、**Zilliz Cloud は現在、Private Link を介したデータプレーンとコントロールプレーン間の通信をサポート**し、BYOC デプロイメントに対して **より強力なセキュリティとより容易なコンプライアンス対応** を提供します。

- **より強力なセキュリティ**: Private Link により、コントロールプレーン（Zilliz Cloud でホスト）とデータプレーン（お客様の VPC にデプロイ）間のすべての通信が **プライベートネットワーク内** にとどまり、パブリックインターネットを完全に経由しません。これにより、**サイバー脅威への露出が低減** され、**データ傍受のリスクが排除** されます。

- **より容易なコンプライアンス対応**: 多くの企業では、規制基準を満たすために **厳格なデータレジデンシーとネットワーク分離** が求められます。Private Link を使用することで、**機密データがプライベート環境の外に出ない** ことを保証でき、**GDPR、HIPAA、その他のセキュリティフレームワーク** への準拠が容易になります。

- **ネットワーク設定の簡素化**: Private Link により、**複雑なファイアウォールルール、VPN、またはパブリックエンドポイント** が不要になり、運用負荷が軽減され、BYOC デプロイメントが **よりシンプルで管理しやすく** なります。

さらに、**Zilliz Cloud BYOC は現在、AWS CloudFormation による自動デプロイをサポート**しており、データプレーンのセットアップと管理がさらに容易になりました。

詳細については、[AWS への BYOC デプロイ](/docs/byoc/deploy-byoc-aws) を参照してください。

## 機能強化\{#enhancements}

**大規模な小容量ファイルのインポートのサポート**: 多数の小さなファイルを含むインポート処理が改善され、より高速で効率的なデータ取り込みが可能になりました。
