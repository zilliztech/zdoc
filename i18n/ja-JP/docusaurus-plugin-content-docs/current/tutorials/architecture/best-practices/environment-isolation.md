---
title: "環境の分離 | Cloud"
slug: /environment-isolation
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "エンタープライズアプリケーションの開発とデプロイでは、適切な環境の分離とアクセス制御が不可欠です。Zilliz Cloud は、組織、プロジェクト、クラスターの階層構造により、柔軟な分離を提供します。このガイドでは、運用、セキュリティ、財務の要件に基づいて、最適な戦略を選択できるよう説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-environment-isolation
sidebar_label: "環境の分離"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/environment-isolation/source.md"

---

# 環境の分離

エンタープライズアプリケーションの開発とデプロイでは、適切な環境の分離とアクセス制御が不可欠です。Zilliz Cloud は、**組織**、**プロジェクト**、**クラスター**の階層構造により、柔軟な分離を提供します。このガイドでは、運用、セキュリティ、財務の要件に基づいて、最適な戦略を選択できるよう説明します。


## 組織レベルの分離\{#organization-level-isolation}

組織レベルの分離は、最も安全なオプションです。

**最適な用途：**

- 別々の請求アカウント（例：複数の異なる AWS サブスクリプションアカウント）

- 独立した請求書とコスト管理

- 環境間の厳格なユーザーアクセス境界

**実装方法：**

- 環境ごとに別個の[組織](/docs/organization-settings)を作成します（例：本番、開発、テスト）

- 各組織は、固有の[支払い方法](/docs/payment-billing)にリンクできます

- デフォルトでは、Zilliz Cloud がサポートする組織は 1 つだけです。複数の組織が必要な場合は、[サポートポータル](https://support.zilliz.com/hc/en-us) でリクエストを送信してください。


## プロジェクトレベルの分離\{#project-level-isolation}

このオプションは、請求の分離が不要なほとんどのエンタープライズグレードの本番デプロイに推奨されます。

**最適な用途：**


- 単一の支払い方法で環境間の請求を共有する場合

- 環境ごとにリソースの[使用量](/docs/analyze-cost)を追跡する場合

- 中程度の分離でユーザーの[ロール](/docs/manage-platform-roles)を管理する場合



**メリット：**


- [プロジェクト](/docs/manage-projects)レベルでのきめ細かなユーザーアクセス制御



- 環境ごとの使用量追跡を備えた一元化された請求

- ほとんどのエンタープライズユースケースに対応できる十分な分離

## クラスターレベルの分離\{#cluster-level-isolation}

これは、最も機動的で軽量なオプションです。

**最適な用途：**

- 迅速な反復開発に注力する小規模チーム

- 最小限のアクセス制御ニーズ

- 基本的なワークロード分離

**機能：**

- 同じプロジェクト内の複数の[クラスター](./manage-cluster)

- 各クラスターには、ワークロード分離のための専用の compute/storage リソースがあります。


- 運用と管理を容易にする一元化された[監視](/docs/metrics-alerts-reference)



## 適切な分離戦略を選択する\{#choosing-the-right-isolation-strategy}

意思決定には、次のフローを使用してください。

1. **請求または請求書を分離する必要がありますか？**
 → はい：**組織レベルの分離**を使用します

1. **環境ごとにロールベースのアクセス制御が必要ですか？**
 → はい：**プロジェクトレベルの分離**を使用します

1. **どちらも当てはまりませんか？**
 → シンプルにするには、**クラスターレベルの分離**を使用します

お客様に合わせた推奨事項については、[Zilliz Cloud サポートチーム](https://support.zilliz.com/hc/en-us) にお問い合わせください。
