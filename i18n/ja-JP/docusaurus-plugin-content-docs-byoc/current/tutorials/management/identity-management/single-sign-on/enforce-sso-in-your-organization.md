---
title: "組織で SSO を強制する | BYOC"
slug: /enforce-sso-in-your-organization
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "組織でメンバーが ID プロバイダー（IdP）経由でサインインすることを求めている場合、シングルサインオン（SSO）を設定するだけではその要件を満たせません。メンバーは、email/password または Google や GitHub などのサードパーティーアカウントを使用して Zilliz Cloud にログインできます。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-enforce-sso-in-your-organization
sidebar_label: "組織で SSO を強制する"
sidebar_position: 124
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/enforce-sso-in-your-organization/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 組織で SSO を強制する

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Enterprise プラン以上かつ BYOC デプロイでのみ利用できます。

</FeatureNote>

組織でメンバーが ID プロバイダー（IdP）経由でサインインすることを求めている場合、シングルサインオン（SSO）を設定するだけではその要件を満たせません。メンバーは、email/password または Google や GitHub などのサードパーティーアカウントを使用して Zilliz Cloud にログインできます。

コンソールへのアクセスに SSO を必須とするには、SSO の強制を有効にします。この要件は、Organization Owner を含むすべてのメンバーに適用することも、Organization Owner に他のログイン方法の使用を許可することもできます。

## Owner 例外\{#owner-exemption}

SSO の強制を有効にすると、Organization Owner も SSO を使用する必要があるかどうかを選択できます。Owner 例外を許可すると、SSO ログインが失敗した場合に、Owner がコンソールへアクセスして組織を管理できる代替手段が提供されます。

組織の認証要件に合ったポリシーを選択してください。

| ポリシー | 内容 |
| --- | --- |
| **Allow Owner exemption**（デフォルト） | Organization Owner は、email/password またはサードパーティーアカウントを使用してログインできます。これにより、SSO 設定の問題を解決するためにコンソールへアクセスできます。他のメンバーは SSO を使用する必要があります。 |
| **Require SSO for everyone** | Organization Owner を含むすべてのメンバーが、ID プロバイダー経由で認証する必要があります。組織で Owner の例外を設けずに SSO を必須とする場合は、このポリシーを使用します。 |

<Admonition type="warning" title="Warning">

Organization Owner に SSO を必須とする前に、SSO 経由で正常にログインできることを確認してください。SSO の設定エラーにより全員がログインできなくなった場合は、アクセスを復元するためにサポートへ連絡する必要があります。

</Admonition>

組織ですでに SSO の強制が有効になっていた場合、この更新後も Owner 例外は有効なままです。Organization Owner は自動的に SSO への切り替えを求められることはありません。

複数の組織に所属している場合、1 つの組織で例外が適用されていても、必ずしも SSO なしでログインできるわけではありません。別の組織で SSO が強制されており、その組織で Organization Owner でない場合は、引き続き SSO を使用する必要があります。その組織で Owner 例外が許可されていない場合も同様です。

<details>

<summary>Owner 例外が複数の組織にわたって適用される仕組み</summary>

SSO なしでログインできるのは、所属している **SSO の強制が有効なすべての組織**で、次の条件を満たす場合だけです。

- **Organization Owner** である必要があります。

- 組織で Organization Owner に SSO なしのログインが許可されている必要があります。

いずれかの条件を満たしていない場合は、アクセスする予定の組織にかかわらず、SSO を使用する必要があります。

| ロールと組織の設定 | SSO なしでログインできますか？ |
| --- | --- |
| SSO の強制が有効なすべての組織で Owner であり、それらすべてで Owner 例外が許可されています。 | はい |
| SSO の強制が有効な組織の少なくとも 1 つで一般メンバーです。 | いいえ |
| SSO の強制が有効なすべての組織で Owner ですが、少なくとも 1 つの組織で Owner 例外が許可されていません。 | いいえ |

SSO の強制が有効でない組織では、この制限は追加されません。そのような組織で Owner であっても、別の組織のポリシーの適用対象外にはなりません。

これらのルールは、SSO 以外のログインを使用できるかどうかを判断するためのものです。各組織の SSO を通じて個別にサインインすることを求めるものではありません。

</details>

## 事前準備\{#before-you-start}

SSO の強制を有効にする前に、以下の点を確認してください。

- 対象組織で **Organization Owner** であること。

- 組織の SSO を設定して有効にしたうえで、SSO ログインが成功することを確認すること。設定手順については、[Okta（OIDC）](./openid-connect) など、使用する ID プロバイダーの設定ガイドを参照してください。

- 対象となるすべてのメンバーを ID プロバイダーの SSO アプリケーションに割り当て、SSO 経由で正常にログインできることを確認すること。Owner 例外を無効にする前に、**自身も SSO 経由でログインできること**を確認してください。

- 組織メンバーを ID プロバイダー経由でプロビジョニングする準備をすること。強制を有効にすると、組織メンバーの直接招待が無効になります。プロジェクトレベルの招待は、既存の組織メンバーに限定されます。



- 多要素認証（MFA）が必要な場合は、ID プロバイダーで設定すること。Zilliz Cloud 上の組織で有効になっている [MFA](/docs/byoc/multi-factor-auth) は、SSO の強制を有効にすると自動的に無効になります。


## SSO の強制を有効にする\{#enable-sso-enforcement}

<Admonition type="warning" title="Warning">

SSO の強制を有効にすると、SSO 経由で認証されたセッションを含め、例外の対象でないメンバーのアクティブなセッションがすべて即座に無効になります。影響を受けるメンバーは、SSO 経由で再度ログインする必要があります。Owner 例外を無効にした場合は、ご自身を含む Organization Owner にも適用されます。

</Admonition>

<Supademo id="cml4tlban34cozsadvi68n666" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインし、SSO の強制を有効にする組織に移動します。

1. 左側のナビゲーションパネルで、**Settings** をクリックします。

1. **Single Sign-On (SSO)** セクションを見つけます。SSO が設定され、有効になっていることを確認します。

1. **Enforce SSO Login** をオンにします。**Enable SSO Enforcement** ダイアログが開きます。

1. **Allow Organization Owners to log in without SSO** を設定します。オンにしたままにすると、他の組織のポリシーに従うことを条件として Owner 例外が許可されます。オフにすると、Organization Owner を含むすべてのメンバーに SSO が必須になります。

1. 続行する前に影響を確認します。例外の対象でないメンバーは、SSO 経由でログインした場合でもすべてログアウトされます。Owner 例外を無効にした場合は、ご自身もログアウトされます。**Enable** をクリックして設定を適用します。

</Procedures>

選択した Owner 例外の設定で SSO の強制が有効になりました。例外の対象でないメンバーは、SSO 経由でログインする必要があります。Zilliz Cloud は、**SSO Login URL** を含むメールを Organization Owner に送信します。

## SSO の強制を無効にする\{#disable-sso-enforcement}

<Procedures>

1. Zilliz Cloud コンソールで **Settings** に移動し、**Single Sign-On (SSO)** セクションを見つけます。

1. **Enforce SSO Login** トグルをオフにします。

1. クリックして確定します。

</Procedures>

SSO の強制を無効にすると、この組織で SSO を使用する要件が解除されます。メンバーは、所属する他の組織で Owner 例外のルールに基づいて SSO の使用が求められていない場合に限り、既存の SSO 以外のログイン方法を使用できます。

## FAQ\{#faq}

**SSO の強制を有効にした後にログインできない場合はどうすればよいですか？**

組織の SSO Login URL を使用して再度ログインしてください。Organization Owner は、強制が有効になったときにこの URL をメールで受け取ります。

Owner 例外が無効になっており、ID プロバイダーの設定が正しくないために全員がログインできない場合は、アクセスの復元についてサポートに連絡してください。この場合、Organization Owner は email/password やサードパーティーアカウントを使用して強制を回避することはできません。
