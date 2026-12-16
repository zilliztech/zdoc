---
title: "FAQ: ユーザーとロール | Cloud"
slug: /faq-users-and-roles
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このトピックでは、Zilliz Cloud でユーザー、ロール、アクセスに関して発生する可能性のある問題と、その解決策を一覧表示します。 | Cloud"
type: origin
displayed_sidebar: default
token: cloud-faq-users-and-roles
sidebar_label: "FAQ: ユーザーとロール"
sidebar_position: 17
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/faq-users-and-roles/source.md"

---

# FAQ: ユーザーとロール

このトピックでは、Zilliz Cloud でユーザー、ロール、アクセスに関して発生する可能性のある問題と、その解決策を一覧表示します。

## 目次\{#contents}

- [組織を脱退できますか？](#can-i-leave-my-organization)
- [組織名を変更するにはどうすればよいですか？](#how-can-i-edit-my-organization-name)
- [同僚やチームメンバーを共同作業者として招待するにはどうすればよいですか？](#how-can-i-invite-a-colleague-or-teammate-to-collaborate)
- [特定の権限またはカスタム権限グループを持つロールを作成できますか？](#can-i-create-a-role-with-specific-privileges-or-custom-privilege-groups)

## よくある質問\{#faqs}

### 組織を脱退できますか？\{#can-i-leave-my-organization}

組織のメンバーである場合は、自由に組織を脱退できます。

組織のオーナーは、自身が組織内で最後のオーナーでない場合に限り、組織を脱退できます。組織には少なくとも 1 人のオーナーが必要であり、組織内で唯一のオーナーである場合は脱退できません。

### 組織名を変更するにはどうすればよいですか？\{#how-can-i-edit-my-organization-name}

1. 組織を選択します。

1. 左側のナビゲーションで **Settings** をクリックします。

1. **Organization** **Settings** ページの **Organization Information** セクションで、**Edit** をクリックします。

1. 新しい組織名を入力し、**Confirm** をクリックします。

1. 組織名が正常に変更されたことを示すメッセージが表示されます。

### 同僚やチームメンバーを共同作業者として招待するにはどうすればよいですか？\{#how-can-i-invite-a-colleague-or-teammate-to-collaborate}


組織のオーナーである場合は、組織にユーザーを招待できます。詳細な手順については、[プラットフォームユーザーの管理](/docs/manage-platform-users) を参照してください。



組織のメンバーである場合は、他のユーザーを招待するよう組織のオーナーに連絡できます。


さらに、Zilliz Cloud ではプロジェクトへのユーザー招待もサポートしています。プロジェクト管理者である場合は、他のプロジェクトユーザーをプロジェクトに招待できます。詳細な手順については、[プラットフォームユーザーの管理](/docs/manage-platform-users) を参照してください。



### 特定の権限またはカスタム権限グループを持つロールを作成できますか？\{#can-i-create-a-role-with-specific-privileges-or-custom-privilege-groups}

はい。この機能を有効化できるよう、まず[サポートチケットを作成](http://support.zilliz.com)してください。この機能が有効になったら、SDK を使用してこのタスクを完了できます。詳細については、[権限と権限グループ](./cluster-privileges#custom-privilege-groups) を参照してください。
