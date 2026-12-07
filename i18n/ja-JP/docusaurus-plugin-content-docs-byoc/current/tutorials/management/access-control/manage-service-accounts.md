---
title: "サービスアカウントを管理する | BYOC"
slug: /manage-service-accounts
sidebar_label: "サービスアカウントを管理する"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このガイドでは、Zilliz Cloud でサービスアカウントを作成および管理する方法について説明します。 | BYOC"
type: origin
token: UxGmwzyqLiJhkRkSFHNcv0HBnOc
sidebar_position: 5
displayed_sidebar: default

---

import Admonition from '@theme/Admonition';


import Procedures from '@site/src/components/Procedures';

# サービスアカウントを管理する

このガイドでは、Zilliz Cloud でサービスアカウントを作成および管理する方法について説明します。

## 概要\{#overview}

サービスアカウントは、アプリケーションまたは自動化されたワークロード用の非人間 ID です。割り当てられたロールによって、Zilliz Cloud リソースへのアクセス権が決まります。API キーはサービスアカウントを認証し、そのアクセス権限を共有します。キーの作成とローテーションの詳細については、[API キー](./manage-api-keys) を参照してください。

<Admonition type="info" title="Note">

サービスアカウントを作成または管理するには、該当する組織またはプロジェクト内で、サービスアカウント、ロールの割り当て、および API キー管理に対応する権限が必要です。

</Admonition>

## サービスアカウントを作成する\{#create-a-service-account}

サービスアカウントは、組織レベルまたはプロジェクトレベルで作成できます。組織のサービスアカウントは、選択したプロジェクトに割り当てることができます。プロジェクトのサービスアカウントは現在のプロジェクト用に作成され、別のプロジェクトには割り当てられません。

### 組織のサービスアカウントを作成する\{#create-an-organization-service-account}

アプリケーションに組織レベルのアクセス、または 1つ以上のプロジェクトへのアクセスが必要な場合は、組織のサービスアカウントを作成します。次の画像は、基本設定とユースケースの選択を示しています。

![Qg9Uwc7eKhP7tVbL8YYc8reLnqf](https://zdoc-images.s3.us-west-2.amazonaws.com/Qg9Uwc7eKhP7tVbL8YYc8reLnqf.png)

<Procedures>

1. Zilliz Cloud コンソールで、対象の組織に移動します。

1. **Access Control** をクリックし、**Service Account** タブに切り替えます。

1. **+ Service Account** をクリックします。

1. **Name** と任意の **Description** を入力します。

1. 必要なアクセスに合ったユースケースを選択します。 

    プロジェクトレベルのアクセスには **Project Management and Data Access** を選択するか、適切な組織レベルの管理オプションを選択します。

    プロジェクトレベルのアクセスでは、**Next** をクリックしてプロジェクトを選択し、必要に応じて各プロジェクトのプロジェクトロールを割り当てます。ロールはここで割り当てることも、後で Project Admin に割り当ててもらうこともできます。

1. 設定を確認し、**Create** をクリックします。

</Procedures>

<Admonition type="info" title="Note">

ワークロードに必要なアクセスのみを割り当てます。サービスアカウントのロールを変更すると、既存の API キーを使用しているアプリケーションに影響します。

</Admonition>

### プロジェクトのサービスアカウントを作成する\{#create-a-project-service-account}

アプリケーションが現在のプロジェクト内のアクセスのみを必要とする場合は、プロジェクトのサービスアカウントを作成します。次の画像は、プロジェクトレベルの作成フォームを示しています。

![AvvbwijXVhrGNgbqjsHcWsHznGh](https://zdoc-images.s3.us-west-2.amazonaws.com/AvvbwijXVhrGNgbqjsHcWsHznGh.png)

<Procedures>

1. Zilliz Cloud コンソールで、対象のプロジェクトを開きます。

1. **Access Control** をクリックし、**Service Account** タブに切り替えます。

1. **+ Service Account** をクリックします。

1. **Name** と任意の **Description** を入力します。

1. **Assign Roles in Current Project** で、ワークロードに適したプロジェクトロールを選択します。

1. **Create** をクリックします。

</Procedures>

<Admonition type="info" title="Note">

プロジェクトで作成されたサービスアカウントは、そのプロジェクトに限定されます。後から別のプロジェクトに割り当てることはできません。

</Admonition>

## サービスアカウントを管理する\{#manage-service-accounts}

### サービスアカウントを表示する\{#view-service-accounts}

サービスアカウントのリストを使用して、ステータス、アクセス、API キー、作成の詳細を確認します。

![UR0QwFqmfhvhutbMSSjctkE0nVU](https://zdoc-images.s3.us-west-2.amazonaws.com/UR0QwFqmfhvhutbMSSjctkE0nVU.png)

<Procedures>

1. Zilliz Cloud コンソールで、組織または対象のプロジェクトを開きます。

1. **Access Control** をクリックし、**Service Account** タブを選択します。

1. 検索フィールドまたはフィルターを使用してサービスアカウントを探します。ステータス、ロール、プロジェクトアクセス、作成レベル、その他の詳細を確認します。

1. 関連付けられた API キーを表示するには、**API Keys** 列の数値をクリックします。

</Procedures>

### サービスアカウントを編集する\{#edit-a-service-account}

説明またはアクセスを変更する必要がある場合は、サービスアカウントを編集します。使用可能な設定は、権限とサービスアカウントの作成レベルによって異なります。

![HcLiwz3PZhHaFbbivbwcyFRdnrf](https://zdoc-images.s3.us-west-2.amazonaws.com/HcLiwz3PZhHaFbbivbwcyFRdnrf.png)

<Procedures>

1. 組織またはプロジェクトで **Access Control** に移動し、**Service Account** タブを選択します。

1. サービスアカウントを探し、**Actions** 列の **Edit** をクリックします。

1. 使用可能な設定を更新します。アクセスを変更するには、適切なユースケースを選択し、該当する場合はそのプロジェクトロールを構成します。

1. 変更を確認し、**Save** をクリックします。

</Procedures>

<Admonition type="info" title="Note">

サービスアカウントのアクセスを変更すると、既存の有効な API キーに適用されます。ロールまたはプロジェクトアクセスを変更する前に、そのアカウントを使用しているワークロードを確認してください。

</Admonition>

### サービスアカウントを無効化または有効化する\{#disable-or-enable-a-service-account}

サービスアカウントを無効にすると、その API キーによる認証ができなくなります。再び有効にすると、引き続き有効なキーを再び使用できるようになります。

![RREQw7aGbh8t2vb7CkJcb7jenxe](https://zdoc-images.s3.us-west-2.amazonaws.com/RREQw7aGbh8t2vb7CkJcb7jenxe.png)

<Procedures>

1. **Access Control** に移動し、**Service Account** タブを選択します。

1. サービスアカウントを探し、**Actions** 列の **...** をクリックします。

1. 必要に応じて **Disable** または **Enable** を選択し、確認のプロンプトに従います。

</Procedures>

使用可能なアクションは、権限とサービスアカウントの作成レベルによって異なります。

### サービスアカウントを削除する\{#delete-a-service-account}

サービスアカウントが不要になったら削除します。 

サービスアカウントを削除する前に、関連付けられたすべての API キーを削除する必要があります。

![RwQDwMYjNhuW6rbK2Tcc9SYOn8e](https://zdoc-images.s3.us-west-2.amazonaws.com/RwQDwMYjNhuW6rbK2Tcc9SYOn8e.png)

<Procedures>

1. **Access Control** に移動し、**Service Account** タブを選択します。

1. サービスアカウントを探し、**Actions** 列の **...** をクリックします。

1. **Delete** を選択します。アクションを使用できない場合は、コンソールに表示される前提条件を満たします。

1. 削除を確認して実行します。

</Procedures>

<Admonition type="info" title="Note">

サービスアカウントを削除すると、関連付けられた認証情報が無効になり、それらを使用しているアプリケーションが中断される可能性があります。削除する前に、依存するワークロードが別の ID に移行済みであることを確認してください。

</Admonition>

## 既存のカスタマイズ済み API キー\{#existing-customized-api-keys}

移行後、既存のカスタマイズ済み API キーはそれぞれサービスアカウントとして表されます。一部のレガシーロールの組み合わせは、新しいサービスアカウントインターフェースでは編集できない場合があります。既存のアクセスを確認し、置き換え用のサービスアカウントを作成する必要がある場合は、コンソールのガイダンスに従ってください。
