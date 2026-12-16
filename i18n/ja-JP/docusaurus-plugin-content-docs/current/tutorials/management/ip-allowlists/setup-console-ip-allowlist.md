---
title: "コンソール IP 許可リストを設定する | Cloud"
slug: /setup-console-ip-allowlist
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "デフォルトでは、組織の Web コンソールには任意の IP アドレスからアクセスできます。アクセスを制限してセキュリティを強化するには、ユーザーがオフィスネットワークの IP など、指定したアドレスからのみ Web コンソールにアクセスできるように、コンソール IP 許可リストを構成します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-setup-console-ip-allowlist
sidebar_label: "コンソール IP 許可リストを設定する"
sidebar_position: 11
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/setup-console-ip-allowlist/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# コンソール IP 許可リストを設定する

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Enterprise プラン以上または BYOC デプロイでのみ利用できます。

</FeatureNote>

デフォルトでは、組織の Web コンソールには任意の IP アドレスからアクセスできます。アクセスを制限してセキュリティを強化するには、ユーザーがオフィスネットワークの IP など、指定したアドレスからのみ Web コンソールにアクセスできるように、コンソール IP 許可リストを構成します。


コンソール IP 許可リストは、組織の Web コンソールにのみ適用されます。プロジェクトのクラスターへのアクセスは制御しません。クラスターへのアクセスを制限するには、[クラスター IP 許可リストを設定する](./setup-whitelist) を参照してください。



## 制限\{#limits}


- Zilliz Cloud 組織では、**Enterprise** プロジェクト内に **実行中の Dedicated** クラスターを少なくとも 1 つ用意する必要があります。

- 組織には有効な支払い方法が必要です。


- Organization Owner である必要があります。

- コンソール IP 許可リストに追加できる IP アドレスは、最大 100 個です。

## IP アドレスを追加する\{#add-ip-address}

許可リストには、IPv4 アドレス（例：`192.168.0.0`）または CIDR ブロック（`192.168.0.0/24`）を追加できます。

ロックアウトを避けるため、現在の IP アドレスと頻繁に使用する IP アドレスを追加することを推奨します。

<Admonition type="info" title="Notes">

`0.0.0.0/0` を指定すると、任意の IP アドレスからアクセスできます。

コンソール IP 許可リストへの更新は、30 秒以内に反映されます。

</Admonition>

次のデモでは、許可リストに IP アドレスを追加する方法を示します。

<Supademo id="cmi79l9ih4slqb7b4yi1x32r1" title=""  />

<Procedures>

1. **Organization Settings** ページに移動します。

1. **Console IP Allowlist** カードで **+ IP Address** をクリックします。

1. **+ Use Current IP** をクリックして、現在の IP アドレスを許可リストに追加します。

1. **+ Add New IP** をクリックして、許可リストに IP アドレスをさらに追加します。

1. IP アドレスまたは CIDR を入力します。

1. **Save** をクリックします。

</Procedures>

## IP アドレスを表示する\{#view-ip-address}

許可リストを構成した後は、いつでも IP アドレスを確認できます。

次のデモでは、許可リスト内の IP アドレスを表示する方法を示します。

<Supademo id="cmi79trxa4tbsb7b44fnxlgik" title=""  />

<Procedures>

1. **Organization Settings** ページに移動します。

1. **Console IP Allowlist** カードで、**\{n\} IP Address** ラベルをクリックします。

1. 許可リスト内の IP アドレスを確認します。

</Procedures>

## IP アドレスを削除する\{#delete-ip-address}

IP または CIDR のエントリを削除することで、そのソースからのコンソールアクセスを拒否できます。すべてのエントリを削除すると、任意の IP からコンソールにアクセスできるようになります。

<Admonition type="info" title="Notes">

コンソール IP 許可リストへの更新は、30 秒以内に反映されます。

</Admonition>

次のデモでは、許可リストから IP アドレスを削除する方法を示します。

<Supademo id="cmi79zr2500s6z20jewbtd5xb" title=""  />

<Procedures>

1. **Organization Settings** ページに移動します。

1. **Console IP Allowlist** カードで、**\{n\} IP Address** ラベルをクリックします。

1. **Actions** の下にある **...** をクリックします。

1. **Delete** をクリックします。

1. 確認のために IP アドレスまたは CIDR を入力し、**Delete** をクリックします。

</Procedures>

## よくある質問\{#faqs}

1. **ロックアウトされた場合はどうすればよいですか？**

    ロックアウトされると、以下の画面が表示されます。

    ![YGKLbTmW7oYJkIxuyx2cf6cvnwh](https://zdoc-images.s3.us-west-2.amazonaws.com/ygklbtmw7oyjkixuyx2cf6cvnwh.png "YGKLbTmW7oYJkIxuyx2cf6cvnwh")

    次の復旧オプションを試してください。

    - IP アドレスが許可リストに含まれているネットワーク（例：オフィス VPN）から接続します。

    - 引き続きアクセス権を持つ Organization Owner に、新しい IP アドレスの追加を依頼します。

    - オーナーが誰もコンソールにアクセスできない場合は、[サポート](http://support.zilliz.com) に問い合わせて支援を依頼してください。

1. **コンソール IP 許可リストを更新すると、現在サインインしているユーザーはどうなりますか？**

    更新内容は新規サインインに適用されます。既存のセッションは通常、有効期限が切れるか、ユーザーがサインアウトするまで継続します。許可リストを直ちに適用するには、組織のユーザーにログアウトして再ログインするよう依頼してください。

1. **SSO または MFA はコンソール IP 許可リストをバイパスしますか？**


    いいえ。[SSO](./single-sign-on)、[MFA](/docs/multi-factor-auth)、および組織のコンソール IP 許可リストは、それぞれ別のコントロールです。



1. **組織のコンソール IP 許可リストは、クラスターへのアクセスに影響しますか？**


    いいえ。コンソール IP 許可リストは、Web コンソールへのアクセスのみを制限します。クラスターへのアクセスを制限するには、[クラスター IP 許可リスト](./setup-whitelist) を構成してください。



1. **動的 IP を使用している場合はどうすればよいですか？**

    インターネットサービスプロバイダー（ISP）が IP アドレスをローテーションする場合は、対象範囲をカバーする小さな CIDR（例：`/29` または `/28`）を許可することを検討してください。
