---
title: "環境分離 | Cloud"
slug: /environment-isolation
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "エンタープライズアプリケーションの開発とデプロイでは、適切な環境分離とアクセス制御が不可欠です。Zilliz Cloud は、組織、プロジェクト、クラスターの階層構造を通じて柔軟な分離を提供します。このガイドは、運用、セキュリティ、財務の要件に基づいて最適な戦略を選択するのに役立ちます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-environment-isolation
sidebar_label: "環境分離"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/environment-isolation/source.md"

---

# 環境分離

エンタープライズアプリケーションの開発とデプロイでは、適切な環境分離とアクセス制御が不可欠です。Zilliz Cloud は、**組織**、**プロジェクト**、**クラスター**の階層構造を通じて柔軟な分離を提供します。このガイドは、運用、セキュリティ、財務の要件に基づいて最適な戦略を選択するのに役立ちます。


## 組織レベルの分離\{#organization-level-isolation}

組織レベルの分離は、最も安全なオプションです。

**最適な用途:**

- 請求アカウントの分離（例：複数の異なる AWS サブスクリプションアカウント）

- 請求書とコスト管理の独立

- 環境間での厳格なユーザーアクセス境界

**実装方法:**

- 環境ごとに個別の [組織](/docs/organization-settings) を作成します（例：本番、開発、テスト）。

- 各組織には、専用の [支払い方法](/docs/payment-billing) をリンクできます。

- デフォルトでは、Zilliz Cloud でサポートされる組織は 1 つのみです。複数の組織が必要な場合は、[Support Portal](https://support.zilliz.com/hc/en-us) でリクエストを送信してください。


## プロジェクトレベルの分離\{#project-level-isolation}

このオプションは、請求の分離が必須でない、ほとんどのエンタープライズグレードの本番デプロイに推奨されます。

**最適な用途:**


- 単一の支払い方法による環境間の請求の共有

- 環境ごとのリソース [使用量](/docs/analyze-cost) の追跡

- 適度な分離を備えたユーザー [ロール](/docs/manage-platform-roles) の管理



**メリット:**


- [プロジェクト](/docs/manage-projects) レベルでのきめ細かなユーザーアクセス制御



- 環境ごとの使用量追跡を伴う請求の一元化

- ほとんどのエンタープライズユースケースに十分な分離

## クラスターレベルの分離\{#cluster-level-isolation}

これは、最も俊敏かつ軽量なオプションです。

**最適な用途:**

- 迅速なイテレーションに注力する小規模チーム

- 最小限のアクセス制御ニーズ

- 基本的なワークロード分離

**機能:**

- 同じプロジェクト配下の複数の [クラスター](./manage-cluster)

- 各クラスターは、ワークロードを分離するための専用のコンピュート/storage リソースを備えています。


- 運用と管理を容易にする一元化された [モニタリング](/docs/metrics-alerts-reference)



## 適切な分離戦略の選択\{#choosing-the-right-isolation-strategy}

意思決定の指針として、次のフローを使用してください。

1. **請求や請求書を分離する必要がありますか？**
 → はい：**組織レベルの分離**を使用します

1. **環境ごとにロールベースのアクセス制御が必要ですか？**
 → はい：**プロジェクトレベルの分離**を使用します

1. **上記のいずれにも該当しませんか？**
 → シンプルにするには、**クラスターレベルの分離**を使用します

個別の推奨事項については、[Zilliz Cloud サポートチーム](https://support.zilliz.com/hc/en-us) までお問い合わせください。
