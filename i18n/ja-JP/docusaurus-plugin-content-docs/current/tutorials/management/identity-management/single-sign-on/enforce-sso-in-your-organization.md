---
title: "組織で SSO を適用する | Cloud"
slug: /enforce-sso-in-your-organization
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "組織のメンバーが ID プロバイダー（IdP）経由でサインインすることを組織が求めている場合、シングルサインオン（SSO）を構成するだけではその要件を満たせません。メンバーは引き続き、email/password または Google、GitHub などのサードパーティアカウントを使用して Zilliz Cloud にログインできます。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-enforce-sso-in-your-organization
sidebar_label: "組織で SSO を適用する"
sidebar_position: 124
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/enforce-sso-in-your-organization/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# 組織で SSO を適用する

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

この機能は、Enterprise プラン以上および BYOC デプロイでのみ利用できます。

</FeatureNote>

組織のメンバーが ID プロバイダー（IdP）経由でサインインすることを組織が求めている場合、シングルサインオン（SSO）を構成するだけではその要件を満たせません。メンバーは引き続き、email/password または Google、GitHub などのサードパーティアカウントを使用して Zilliz Cloud にログインできます。

コンソールへのアクセスに SSO を必須とするには、SSO の適用を有効にします。この要件を Organization Owner を含むすべてのメンバーに適用することも、Organization Owner に他のログイン方法の使用を許可することもできます。

## オーナーの例外\{#owner-exemption}

SSO の適用では、Organization Owner も SSO を使用する必要があるかどうかを決定できます。オーナーの例外を許可すると、SSO ログインに失敗した場合に、オーナーがコンソールにアクセスして組織を管理するための代替手段が提供されます。

組織の認証要件を満たすポリシーを選択してください。

| ポリシー | 意味 |
| --- | --- |
| **オーナーの例外を許可**（デフォルト） | Organization Owner は、email/password またはサードパーティアカウントを使用してログインできます。これにより、SSO の構成に関する問題を解決するためにコンソールへアクセスできます。他のメンバーは SSO を使用する必要があります。 |
| **全員に SSO を必須とする** | Organization Owner を含むすべてのメンバーは、お使いの IdP を介して認証する必要があります。組織がオーナーの例外なしで SSO を必須とする場合は、このポリシーを使用してください。 |

<Admonition type="warning" title="Warning">

Organization Owner に SSO を必須とする前に、SSO 経由で正常にログインできることを確認してください。SSO 構成のエラーにより全員がログインできなくなった場合は、アクセスを復元するためにサポートに連絡する必要があります。

</Admonition>

組織で SSO の適用がすでに有効になっている場合、この更新後もオーナーの例外は有効なままです。Organization Owner は自動的に SSO への切り替えを必須とされることはありません。

複数の組織に所属している場合でも、1つの組織で例外が適用されていれば、SSO なしでログインできるとは限りません。別の組織で SSO が適用されていて、その組織で Organization Owner でない場合は、引き続き SSO を使用する必要があります。その組織がオーナーの例外を許可していない場合も同様です。

<details>

<summary>複数の組織でのオーナーの例外の仕組み</summary>

所属する **SSO の適用が有効なすべての組織** で、次の条件を満たす場合にのみ、SSO なしでログインできます。

- **Organization Owner** であること。

- 組織が Organization Owner による SSO なしでのログインを許可していること。

いずれかの条件を満たさない場合は、アクセスする予定の組織にかかわらず、SSO を使用する必要があります。

| ロールと組織の設定 | SSO なしでログインできますか？ |
| --- | --- |
| SSO が適用されたすべての組織でオーナーであり、それらすべてがオーナーの例外を許可しています。 | はい |
| SSO が適用された少なくとも1つの組織で一般メンバーです。 | いいえ |
| SSO が適用されたすべての組織でオーナーですが、少なくとも1つの組織がオーナーの例外を許可していません。 | いいえ |

SSO の適用がない組織では、この制限は追加されません。そのような組織でオーナーであっても、別の組織のポリシーから免除されることはありません。

これらのルールは、SSO 以外のログインを使用できるかどうかを決定します。各組織の SSO を通じて個別にサインインする要件を追加するものではありません。

</details>

## 事前準備\{#before-you-start}

SSO の適用を有効にする前に、次の確認を完了してください。

- 対象組織の **Organization Owner** であることを確認してください。

- 組織の SSO を構成して有効にし、SSO ログインが成功することを確認してください。設定手順については、[Okta（OIDC）](./openid-connect) など、お使いの IdP の構成ガイドを参照してください。

- すべての対象メンバーを IdP の SSO アプリケーションに割り当て、SSO 経由で正常にログインできることを確認してください。オーナーの例外を無効にする前に、**SSO 経由でもログインできること**を確認してください。

- IdP を通じて組織メンバーをプロビジョニングする準備をしてください。適用を有効にすると、組織メンバーの直接招待が無効になります。プロジェクトレベルの招待は、既存の組織メンバーに限定されます。


- 多要素認証（MFA）が必要な場合は、IdP で構成してください。Zilliz Cloud 上の組織に対して有効になっている [MFA](/docs/multi-factor-auth) は、SSO の適用を有効にすると自動的に無効になります。



## SSO の適用を有効にする\{#enable-sso-enforcement}

<Admonition type="warning" title="Warning">

SSO の適用を有効にすると、SSO 経由で認証されたセッションを含め、例外の対象外であるメンバーのすべてのアクティブセッションが直ちに無効になります。影響を受けるメンバーは、SSO 経由で再度ログインする必要があります。オーナーの例外を無効にすると、自分自身を含む Organization Owner にもこのことが適用されます。

</Admonition>

<Supademo id="cml4tlban34cozsadvi68n666" title=""  />

<Procedures>

1. [Zilliz Cloud コンソール](https://cloud.zilliz.com/login) にログインし、SSO の適用を有効にする組織に移動します。

1. 左側のナビゲーションペインで **Settings** をクリックします。

1. **Single Sign-On (SSO)** セクションを見つけます。SSO が構成され、有効になっていることを確認します。

1. **Enforce SSO Login** をオンにします。**Enable SSO Enforcement** ダイアログが開きます。

1. **Allow Organization Owners to log in without SSO** を設定します。オンのままにすると、他の組織のポリシーに従うことを条件として、オーナーの例外が許可されます。オフにすると、Organization Owner を含むすべてのメンバーに SSO が必須になります。

1. 続行する前に影響を確認します。例外の対象外であるメンバーは、SSO 経由でログインした場合でも全員ログアウトされます。オーナーの例外を無効にした場合は、自分自身もログアウトされます。設定を適用するには、**Enable** をクリックします。

</Procedures>

選択したオーナーの例外設定で SSO の適用が有効になりました。例外の対象外であるメンバーは、SSO 経由でログインする必要があります。Zilliz Cloud は、**SSO Login URL** を含むメールを Organization Owner に送信します。

## SSO の適用を無効にする\{#disable-sso-enforcement}

<Procedures>

1. Zilliz Cloud コンソールで **Settings** に移動し、**Single Sign-On (SSO)** セクションを見つけます。

1. **Enforce SSO Login** トグルをオフにします。

1. クリックして確定します。

</Procedures>

SSO の適用を無効にすると、この組織で SSO を使用する要件が解除されます。メンバーは、所属する他の組織がオーナーの例外ルールに基づいて SSO の使用を求めていない場合に限り、既存の SSO 以外のログイン方法を使用できます。

## FAQ\{#faq}

**SSO の適用を有効にした後にログインできない場合はどうすればよいですか？**

組織の SSO Login URL を使用して再度ログインします。Organization Owner は、適用が有効になると、この URL をメールで受け取ります。

オーナーの例外が無効になっており、IdP の構成が正しくないために全員がログインできない場合は、アクセスの復元についてサポートに問い合わせてください。この場合、Organization Owner は email/password またはサードパーティアカウントを使用して適用を回避することはできません。
