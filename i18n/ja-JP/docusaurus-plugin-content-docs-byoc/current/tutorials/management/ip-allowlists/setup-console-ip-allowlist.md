---
title: "コンソール IP 許可リストの設定 | BYOC"
slug: /setup-console-ip-allowlist
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "デフォルトでは、組織の Web コンソールには任意の IP アドレスからアクセスできます。アクセスを制限してセキュリティを強化するには、コンソール IP 許可リストを構成し、オフィスネットワークの IP など、指定したアドレスからのみ Web コンソールにアクセスできるようにします。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-setup-console-ip-allowlist
sidebar_label: "コンソール IP 許可リストの設定"
sidebar_position: 11
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/setup-console-ip-allowlist/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# コンソール IP 許可リストの設定

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Enterprise プラン以上および BYOC デプロイでのみ利用できます。

</FeatureNote>

デフォルトでは、組織の Web コンソールには任意の IP アドレスからアクセスできます。アクセスを制限してセキュリティを強化するには、コンソール IP 許可リストを構成し、オフィスネットワークの IP など、指定したアドレスからのみ Web コンソールにアクセスできるようにします。



コンソール IP 許可リストは組織の Web コンソールにのみ適用されます。プロジェクトのクラスターへのアクセスは制御しません。


## 制限事項\{#limits}


- Organization Owner であること。

- コンソール許可リストに追加できる IP は最大 100 個です。

## IP アドレスの追加\{#add-ip-address}

許可リストには、IPv4 アドレス（例：`192.168.0.0`）または CIDR ブロック（`192.168.0.0/24`）を追加できます。

ロックアウトを防ぐため、現在の IP と頻繁に使用する IP を追加することをおすすめします。

<Admonition type="info" title="Notes">

`0.0.0.0/0` は、任意の IP からのアクセスを許可します。

コンソール IP 許可リストへの更新は 30 秒以内に反映されます。

</Admonition>

次のデモでは、許可リストに IP アドレスを追加する方法を示します。

<Supademo id="cmi79l9ih4slqb7b4yi1x32r1" title=""  />

<Procedures>

1. **Organization Settings** ページに移動します。

1. **Console IP Allowlist** カードで **+ IP Address** をクリックします。

1. **+ Use Current IP** をクリックして、現在の IP アドレスを許可リストに追加します。

1. **+ Add New IP** をクリックして、許可リストにさらに IP アドレスを追加します。

1. IP アドレスまたは CIDR を入力します。

1. **Save** をクリックします。

</Procedures>

## IP アドレスの表示\{#view-ip-address}

許可リストを構成した後は、いつでも IP を確認できます。

次のデモでは、許可リスト内の IP アドレスを表示する方法を示します。

<Supademo id="cmi79trxa4tbsb7b44fnxlgik" title=""  />

<Procedures>

1. **Organization Settings** ページに移動します。

1. **Console IP Allowlist** カードで **\{n\} IP Address** ラベルをクリックします。

1. 許可リスト内の IP を表示します。

</Procedures>

## IP アドレスの削除\{#delete-ip-address}

IP または CIDR のエントリを削除すると、そのソースからのコンソールへのアクセスを拒否できます。すべてのエントリを削除すると、任意の IP からコンソールにアクセスできるようになります。

<Admonition type="info" title="Notes">

コンソール IP 許可リストへの更新は 30 秒以内に反映されます。

</Admonition>

次のデモでは、許可リストから IP アドレスを削除する方法を示します。

<Supademo id="cmi79zr2500s6z20jewbtd5xb" title=""  />

<Procedures>

1. **Organization Settings** ページに移動します。

1. **Console IP Allowlist** カードで **\{n\} IP Address** ラベルをクリックします。

1. **Actions** の下にある **...** をクリックします。

1. **Delete** をクリックします。

1. 確認のため IP アドレスまたは CIDR を入力し、**Delete** をクリックします。

</Procedures>

## よくある質問\{#faqs}

1. **ロックアウトされた場合はどうすればよいですか？**

    ロックアウトされると、以下の画面が表示されます。

    ![YGKLbTmW7oYJkIxuyx2cf6cvnwh](https://zdoc-images.s3.us-west-2.amazonaws.com/ygklbtmw7oyjkixuyx2cf6cvnwh.png "YGKLbTmW7oYJkIxuyx2cf6cvnwh")

    次の復旧オプションを試してください：

    - 許可リストに含まれる IP のネットワーク（オフィス VPN など）から接続します。

    - 引き続きアクセスできる Organization Owner に、新しい IP の追加を依頼します。

    - どのオーナーもコンソールにアクセスできない場合は、[サポート](http://support.zilliz.com) に問い合わせて支援を受けてください。

1. **コンソール IP 許可リストを更新すると、現在サインインしているユーザーはどうなりますか？**

    更新は新規のサインインに適用されます。既存のセッションは通常、期限切れになるかユーザーがサインアウトするまで継続します。許可リストを直ちに適用するには、組織のユーザーにログアウトして再ログインするよう依頼してください。

1. **SSO または MFA はコンソール IP 許可リストをバイパスしますか？**



    いいえ。[SSO](./single-sign-on)、[MFA](/docs/byoc/multi-factor-auth)、組織のコンソール IP 許可リストは個別の制御です。


1. **組織のコンソール IP 許可リストはクラスターへのアクセスに影響しますか？**



    いいえ。コンソール IP 許可リストは、Web コンソールへのアクセスのみを制限します。


1. **動的 IP を使用している場合はどうすればよいですか？**

    インターネットサービスプロバイダー（ISP）がアドレスをローテーションする場合は、範囲をカバーする小さな CIDR（例：`/29` または `/28`）の許可を検討してください。
