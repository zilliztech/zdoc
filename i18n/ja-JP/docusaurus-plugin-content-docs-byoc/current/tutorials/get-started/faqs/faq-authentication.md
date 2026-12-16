---
title: "FAQ: 認証 | BYOC"
slug: /faq-authentication
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このトピックでは、Zilliz Cloud で ID を認証する際に発生する可能性のある問題と、対応する解決方法について説明します。 | BYOC"
type: origin
displayed_sidebar: default
token: cloud-faq-authentication
sidebar_label: "FAQ: 認証"
sidebar_position: 20
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-authentication/source.md"

---

# FAQ: 認証

このトピックでは、Zilliz Cloud で ID を認証する際に発生する可能性のある問題と、対応する解決方法について説明します。

## 目次\{#contents}

- [Zilliz Cloud クラスターへの接続に使用するパスワードを忘れた場合はどうすればよいですか？](#what-can-i-do-if-i-forget-the-password-used-to-connect-to-my-zilliz-cloud-cluster)
- [Zilliz Cloud コンソールからサインアウトされたのはなぜですか？](#why-was-i-signed-out-of-the-zilliz-cloud-console)

## FAQ\{#faqs}


BYOC デプロイでは、データプレーン RESTful API エンドポイントを呼び出す際に、対象クラスターのユーザー名とパスワードをコロンで区切ったもの（例：`username:password`）を認証トークンとして使用します。


### Zilliz Cloud クラスターへの接続に使用するパスワードを忘れた場合はどうすればよいですか？\{#what-can-i-do-if-i-forget-the-password-used-to-connect-to-my-zilliz-cloud-cluster}



パスワードを忘れた場合は、パスワードをリセットできます。ただし、デフォルトユーザーのパスワードを忘れた場合は、新しいパスワードを設定した新しいユーザーを作成できます。詳細については、[クラスター認証情報（コンソール）](/docs/byoc/cluster-credentials) および [クラスター認証情報（コンソール）](/docs/byoc/cluster-credentials) を参照してください。


### Zilliz Cloud コンソールからサインアウトされたのはなぜですか？\{#why-was-i-signed-out-of-the-zilliz-cloud-console}



セキュリティのため、Zilliz Cloud コンソールのセッションは 6 時間操作がない場合に期限切れになります。セッションの有効期限が切れた場合は、再度サインインしてコンソールの使用を続けてください。詳細については、[コンソールセッション](/docs/byoc/email-accounts) を参照してください。

