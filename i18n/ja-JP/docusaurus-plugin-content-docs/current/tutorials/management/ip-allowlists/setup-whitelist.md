---
title: "クラスター IP 許可リストを設定する | Cloud"
slug: /setup-whitelist
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Zilliz Cloud のクラスター IP 許可リストは、プロジェクトレベルで堅牢なセキュリティレイヤーとして機能し、指定したプロジェクト内のすべてのクラスターにその利点をもたらします。IP 許可リストを実装すると、プロジェクト内のクラスターへのアクセスを特定の IP アドレス群に効果的に絞り込み、悪意のある攻撃のリスクを大幅に軽減できます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-setup-whitelist
sidebar_label: "クラスター IP 許可リストを設定する"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/setup-whitelist/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# クラスター IP 許可リストを設定する

Zilliz Cloud のクラスター IP 許可リストは、プロジェクトレベルで堅牢なセキュリティレイヤーとして機能し、指定したプロジェクト内のすべてのクラスターにその利点をもたらします。IP 許可リストを実装すると、プロジェクト内のクラスターへのアクセスを特定の IP アドレス群に効果的に絞り込み、悪意のある攻撃のリスクを大幅に軽減できます。

## 事前準備\{#before-you-start}

作業を進める前に、次の前提条件を満たしていることを確認してください。

- Zilliz Cloud にサインアップ済みであること。アカウントの登録方法については、Zilliz Cloud への登録を参照してください。

- クラスター IP 許可リストを設定する組織またはプロジェクトのオーナーであること。ロールと権限については、[プラットフォームユーザーの管理](./manage-platform-users) を参照してください。

## 手順\{#procedure}

![空のクラスター IP 許可リストページ（+ IP Address ボタン）](https://zdoc-images.s3.us-west-2.amazonaws.com/empty-cluster-ip-allowlist-page-with-the-ip-address-button.png "空のクラスター IP 許可リストページ（+ IP Address ボタン）")

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインします。

1. 許可リストを構成する特定の組織とプロジェクトに移動します。

1. 左側のナビゲーションペインで、**Security** > **クラスター IP Allowlist** を選択します。

1. **Add IP Address** をクリックします。

1. 表示されたダイアログボックスで、**IP Address/CIDR Notation** と **Description** を指定します。

    ![IP/CIDR と説明のフィールドがある IP アドレスの追加ダイアログ](https://zdoc-images.s3.us-west-2.amazonaws.com/add-ip-address-dialog-with-ipcidr-and-description-fields.png "IP/CIDR と説明のフィールドがある IP アドレスの追加ダイアログ")

    次の表では、各フィールドについて説明します。

    | **フィールド** | **説明** |
    | --- | --- |
    | IP Address/CIDR Notation | 許可リストに追加する IP アドレスまたは CIDR ブロックです。最大 100 個の CIDR ブロックを追加できます。値の例：192.168.1.1/20. |
    | Description | 許可リストに追加する IP アドレスまたは CIDR ブロックの説明です。 |

1. **Add** をクリックします。

</Procedures>

<Admonition type="info" title="Notes">

- 許可リストにエントリがない場合、Zilliz Cloud は任意の IP アドレスからのアクセスを許可します。

- CIDR ブロックを追加すると、クラスターへのアクセスはそのブロック内の IP アドレスにのみ制限されます。

- 0.0.0.0/0 を追加することは、許可リストが空であることと同じです。

</Admonition>

## 関連トピック\{#related-topics}

- [API キー](./manage-api-keys)

- [クラスター認証情報（コンソール）](/docs/cluster-credentials)

- [PrivateLink の設定（AWS）](./setup-a-private-link-aws)

- [Private Service Connect の設定（GCP）](./setup-a-private-link-gcp)

- [Private Link の設定（Azure）](./setup-a-private-link-azure)
