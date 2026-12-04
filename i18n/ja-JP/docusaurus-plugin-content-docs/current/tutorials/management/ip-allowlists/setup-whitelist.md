---
title: "クラスター IP 許可リストの設定 | Cloud"
slug: /setup-whitelist
sidebar_label: "クラスター IP 許可リストの設定"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Cloud のクラスター IP 許可リストは、プロジェクトレベルで強力なセキュリティレイヤーとして機能し、指定したプロジェクト内のすべてのクラスターにそのメリットをもたらします。IP 許可リストを導入すると、プロジェクトのクラスターへのアクセスを特定の IP アドレス群に効果的に絞り込み、悪意のある攻撃のリスクを大幅に軽減できます。 | Cloud"
type: origin
token: FnS1wY0iuia4qgkMycVclZyHnOf
sidebar_position: 2
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# クラスター IP 許可リストの設定

Zilliz Cloud のクラスター IP 許可リストは、プロジェクトレベルで強力なセキュリティレイヤーとして機能し、指定したプロジェクト内のすべてのクラスターにそのメリットをもたらします。IP 許可リストを導入することで、プロジェクトのクラスターへのアクセスを特定の IP アドレス群に効果的に絞り込み、悪意のある攻撃のリスクを大幅に軽減できます。

## 事前準備\{#before-you-start}

続行する前に、以下の前提条件を満たしていることを確認してください。

- Zilliz Cloud にサインアップ済みであること。アカウントの登録方法については、Zilliz Cloud への登録を参照してください。

- クラスター IP 許可リストを設定する組織またはプロジェクトのオーナーであること。ロールと権限の詳細については、[プラットフォームユーザーの管理](./manage-platform-users) を参照してください。

## 手順\{#procedure}

![「+ IP Address」ボタンがある空のクラスター IP 許可リストページ](https://zdoc-images.s3.us-west-2.amazonaws.com/empty-cluster-ip-allowlist-page-with-the-ip-address-button.png "「+ IP Address」ボタンがある空のクラスター IP 許可リストページ")

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインします。

1. 許可リストを設定する対象の組織とプロジェクトに移動します。

1. 左側のナビゲーションペインで、**Security** > **クラスター IP 許可リスト** を選択します。

1. **Add IP Address** をクリックします。

1. 表示されるダイアログボックスで、**IP Address/CIDR Notation** と **Description** を指定します。

    ![IP/CIDR と説明のフィールドがある Add IP Address ダイアログ](https://zdoc-images.s3.us-west-2.amazonaws.com/add-ip-address-dialog-with-ipcidr-and-description-fields.png "IP/CIDR と説明のフィールドがある Add IP Address ダイアログ")

    各フィールドの説明は次のとおりです。

    | **フィールド** | **説明** |
    | --- | --- |
    | IP Address/CIDR Notation | 許可リストに追加する IP アドレスまたは CIDR ブロックです。追加できる CIDR ブロックは最大 100 個です。値の例：192.168.1.1/20. |
    | Description | 許可リストに追加する IP アドレスまたは CIDR ブロックの説明です。 |

1. **Add** をクリックします。

</Procedures>

<Admonition type="info" title="Notes">

- 許可リストにエントリがない場合、Zilliz Cloud は任意の IP アドレスからのアクセスを許可します。

- CIDR ブロックを追加すると、クラスターへのアクセスはそのブロック内の IP アドレスだけに制限されます。

- 0.0.0.0/0 を追加することは、許可リストを空にしておくことと同じです。

</Admonition>

## 関連トピック\{#related-topics}

- [API キー](./manage-api-keys)

- [クラスターの認証情報（コンソール）](./cluster-credentials)

- [PrivateLink の設定（AWS）](./setup-a-private-link-aws)

- [Private Service Connect の設定（GCP）](./setup-a-private-link-gcp)

- [Private Link の設定（Azure）](./setup-a-private-link-azure)
