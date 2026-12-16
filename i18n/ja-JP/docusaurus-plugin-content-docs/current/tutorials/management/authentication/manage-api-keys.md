---
title: "API キー | Cloud"
slug: /manage-api-keys
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "API キーは、Zilliz Cloud にリクエストを送信するユーザーとアプリケーションを認証します。このガイドでは、利用可能なキーの種類とその管理方法について説明します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-manage-api-keys
sidebar_label: "API キー"
sidebar_position: 58
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/manage-api-keys/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# API キー

API キーは、Zilliz Cloud にリクエストを送信するユーザーとアプリケーションを認証します。このガイドでは、利用可能なキーの種類とその管理方法について説明します。

## 概要\{#overview}

個人用 API キーは個々のユーザーを表し、そのユーザーのアクセス権を継承します。

サービスアカウント API キーは、アプリケーションをそのサービスアカウントとして認証します。権限はサービスアカウントのロールによって決まり、アカウントに属するすべてのキーがその権限を共有します。

アプリケーションと自動化されたワークロードには、サービスアカウント API キーを使用してください。詳細については、[サービスアカウントの管理](./manage-service-accounts) を参照してください。

## サービスアカウント API キーを管理する\{#manage-service-account-api-keys}

サービスアカウント API キーは、関連付けられたサービスアカウントとして認証します。キーを作成する前に、[サービスアカウントを作成](./manage-service-accounts#create-a-service-account) して、必要なロールを付与してください。

### API キーを作成する\{#create-an-api-key}

各 API キーはサービスアカウントに属します。キーのシークレットは表示されたときに保存してください。後から取得することはできません。

<Procedures>

1. Zilliz Cloud コンソールで、対象の組織またはプロジェクトを開きます。

1. **Access Control** をクリックし、**Service Account** タブに切り替えます。

1. サービスアカウントを探し、**Actions** の **...** をクリックします。次に、**Manage API Keys** を選択します。

    ![YdetwTqS9hX51Jblueicub4Nntb](https://zdoc-images.s3.us-west-2.amazonaws.com/YdetwTqS9hX51Jblueicub4Nntb.png)

1. API キーを作成し、必要に応じて名前と有効期限の設定を指定します。

    ![Rbkxwgqxkhacx3bKrUdc5sMxnyd](https://zdoc-images.s3.us-west-2.amazonaws.com/Rbkxwgqxkhacx3bKrUdc5sMxnyd.png)

1. キーをコピーまたはダウンロードし、安全に保管します。

    ![GtvKbGwfuoM9L1xrULacdb5Pn6d](https://zdoc-images.s3.us-west-2.amazonaws.com/gtvkbgwfuom9l1xrulacdb5pn6d.png "GtvKbGwfuoM9L1xrULacdb5Pn6d")

</Procedures>

### API キーの詳細を表示する\{#view-api-key-details}

![Xv9ywvdrKh8mFEbKErucJYyvnwh](https://zdoc-images.s3.us-west-2.amazonaws.com/Xv9ywvdrKh8mFEbKErucJYyvnwh.png)

<Procedures>

1. **Service Account** タブで、対象のサービスアカウントを探します。

1. **API Keys** 列の数値をクリックして、API キーの一覧を開きます。

1. 利用可能なキーの詳細とステータスを確認します。

    ![XKGjblgBeo4ei9xYBBCcoXiVnxh](https://zdoc-images.s3.us-west-2.amazonaws.com/xkgjblgbeo4ei9xybbccoxivnxh.png "XKGjblgBeo4ei9xYBBCcoXiVnxh")

</Procedures>

<Admonition type="info" title="Note">

キーのシークレットは作成時にのみ表示され、一覧から取得することはできません。

</Admonition>

### API キーをローテーションする\{#rotate-an-api-key}

アプリケーションが中断なく切り替えられるよう、現在のキーを削除する前に代替キーを作成します。

<Procedures>

1. 同じサービスアカウントで新しい API キーを作成し、そのシークレットを保存します。

1. 現在のキーを使用しているアプリケーションを、新しいキーを使用するように更新します。

1. アプリケーションが新しいキーで動作することを確認します。

1. 依存するすべてのアプリケーションが切り替わった後で、古いキーを削除します。

</Procedures>

どちらのキーも、有効な間はサービスアカウントの権限を使用します。古いキーを削除すると、そのキーを引き続き使用しているアプリケーションでは、そのキーが無効になります。

### API キーを削除する\{#delete-an-api-key}

キーを削除する前に、そのキーに依存しているアプリケーションがないことを確認してください。

<Procedures>

1. サービスアカウントの API キー一覧を開きます。

    ![SdQfwvvuNhoInbb5CDMczWBgn2e](https://zdoc-images.s3.us-west-2.amazonaws.com/SdQfwvvuNhoInbb5CDMczWBgn2e.png)

1. キーを探し、削除アクションを選択します。

    ![MXsZbkVdAoODGWxfAM8cyCHpn4b](https://zdoc-images.s3.us-west-2.amazonaws.com/mxszbkvdaoodgwxfam8cychpn4b.png "MXsZbkVdAoODGWxfAM8cyCHpn4b")

1. 警告を確認し、削除を確定します。

</Procedures>

<Admonition type="warning" title="Warning">

削除されたキーを使用しているアプリケーションは、そのキーで認証できなくなります。

</Admonition>

## 個人用 API キーを管理する\{#manage-your-personal-api-key}

個人用 API キーはユーザーアカウントに紐付けられ、そのアクセス権を継承します。

新しいユーザーは、必要に応じて個人用 API キーを作成できます。自動的には作成されません。

本番アプリケーションには、サービスアカウント API キーを使用してください。

### 個人用 API キーを作成する\{#create-a-personal-api-key}

![CRvKbFbkWogcMIx9V7icJmxsnmc](https://zdoc-images.s3.us-west-2.amazonaws.com/crvkbfbkwogcmix9v7icjmxsnmc.png "CRvKbFbkWogcMIx9V7icJmxsnmc")

<Procedures>

1. Zilliz Cloud コンソールで、組織を開きます。

1. **Access Control** をクリックし、**Personal Key** タブを選択します。

1. **+ Create My Personal Key** をクリックします。

1. 個人用キーのシークレットをコピーします。

</Procedures>

### 個人用 API キーの詳細を表示する\{#view-personal-api-key-details}

利用可能なメタデータを確認するには、個人用キーの設定を開きます。

![TvP3brmaCogx3TxFYefcR4ktnNb](https://zdoc-images.s3.us-west-2.amazonaws.com/tvp3brmacogx3txfyefcr4ktnnb.png "TvP3brmaCogx3TxFYefcR4ktnNb")

<Procedures>

1. Zilliz Cloud コンソールで、組織を開きます。

1. **Access Control** をクリックし、**Personal Key** タブを選択します。

1. **Actions** の **...** をクリックします。

1. **View Details** をクリックします。

</Procedures>

### 個人用 API キーをリセットする\{#reset-a-personal-api-key}

代替キーが必要な場合は、個人用キーの設定でリセットアクションを使用してください。古いキーを使用しているツールやアプリケーションを更新してください。

<Procedures>

1. Zilliz Cloud コンソールで、組織を開きます。

1. **Access Control** をクリックし、**Personal Key** タブを選択します。

1. **Actions** の **...** をクリックします。

1. **Reset** をクリックします。

    ![M1vJbyE0foMswxxEqMBc4Bf2nrc](https://zdoc-images.s3.us-west-2.amazonaws.com/m1vjbye0fomswxxeqmbc4bf2nrc.png "M1vJbyE0foMswxxEqMBc4Bf2nrc")

1. ダイアログボックスで「reset」と入力し、**Reset** をクリックします。

    ![NlaobrF9Ho3G5Rxddc9cOv48nIg](https://zdoc-images.s3.us-west-2.amazonaws.com/nlaobrf9ho3g5rxddc9cov48nig.png "NlaobrF9Ho3G5Rxddc9cOv48nIg")

</Procedures>

## 既存のカスタマイズ済み API キー\{#existing-customized-api-keys}

既存のカスタマイズ済み API キーは、サービスアカウントに移行されます。既存のキーは、引き続き関連付けられたサービスアカウントとして認証され、そのアカウントが対応するアクセス権を持ちます。

一部の従来の組織とプロジェクトのロールの組み合わせは、新しいインターフェースで編集できない場合があります。エントリを編集できない場合は、そのアクセス権を確認し、コンソールのガイダンスに従って代替のサービスアカウントを作成してください。

## FAQ\{#faq}

### キーのシークレットを後から取得できますか？\{#can-i-retrieve-a-key-secret-later}

いいえ。シークレットは最初に表示されたときに保存してください。サービスアカウントのキーを紛失した場合は、代替キーを作成し、依存するアプリケーションを更新して、古いキーを削除してください。

### サービスアカウントのロールが変更されるとどうなりますか？\{#what-happens-when-a-service-accounts-roles-change}

有効なキーは同じアカウントとして認証され、更新されたアクセス権を使用します。権限を変更する前に、そのアカウントを使用しているすべてのワークロードを確認してください。

### 個人用 API キーを本番環境で使用できますか？\{#can-i-use-my-personal-api-key-in-production}

本番アプリケーションには、サービスアカウント API キーを使用してください。個人用キーは個人に紐付けられているため、そのユーザーが組織を離れるとアクセス権を失う可能性があります。
