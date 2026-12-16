---
title: "環境分離 | BYOC"
slug: /environment-isolation
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "エンタープライズアプリケーションの開発とデプロイでは、適切な環境分離とアクセス制御が不可欠です。Zilliz Cloud は、組織、プロジェクト、クラスターの階層構造を通じて柔軟な分離を提供します。このガイドでは、運用、セキュリティ、財務の要件に基づいて最適な戦略を選択する方法を説明します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-environment-isolation
sidebar_label: "環境分離"
sidebar_position: 4
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/environment-isolation/source.md"

---

# 環境分離

エンタープライズアプリケーションの開発とデプロイでは、適切な環境分離とアクセス制御が不可欠です。Zilliz Cloud は、**組織**、**プロジェクト**、**クラスター**の階層構造を通じて柔軟な分離を提供します。このガイドでは、運用、セキュリティ、財務の要件に基づいて、最適な戦略を選択するのに役立ちます。


## プロジェクトレベルの分離\{#project-level-isolation}

このオプションは、請求の分離が必須でない、ほとんどのエンタープライズグレードの本番デプロイに推奨されます。

**最適な用途:**



- 中程度の分離でユーザーの [ロール](/docs/byoc/manage-platform-roles) を管理する場合


**メリット:**



- [プロジェクト](/docs/byoc/manage-projects) レベルでのきめ細かなユーザーアクセス制御


- 環境別の使用量を追跡できる統合請求

- ほとんどのエンタープライズユースケースに対応する十分な分離

## クラスターレベルの分離\{#cluster-level-isolation}

これは最も俊敏かつ軽量なオプションです。

**最適な用途:**

- 迅速な反復開発に重点を置く小規模チーム

- アクセス制御のニーズが最小限

- 基本的なワークロード分離

**機能:**

- 同じプロジェクト内の複数の[クラスター](./manage-cluster)

- 各クラスターは、ワークロードを分離するための専用の compute/storage リソースを備えています。



- 運用と管理を容易にする一元化された[モニタリング](/docs/byoc/metrics-alerts-reference)


## 適切な分離戦略の選択\{#choosing-the-right-isolation-strategy}

判断の指針として、次のフローを使用してください。

1. **請求や請求書を分ける必要がありますか？**
 → はい：**組織レベルの分離**を使用します

1. **環境ごとのロールベースアクセス制御が必要ですか？**
 → はい：**プロジェクトレベルの分離**を使用します

1. **上記のいずれにも該当しませんか？**
 → シンプルにするには、**クラスターレベルの分離**を使用します

個別の推奨事項については、[Zilliz Cloud サポートチーム](https://support.zilliz.com/hc/en-us) にお問い合わせください。
