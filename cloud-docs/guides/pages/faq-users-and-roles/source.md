---
title: "FAQ: Users & Roles"
description: "This topic lists the possible issues about users, roles, and access that you may encounter on Zilliz Cloud and the corresponding solution."
---

# FAQ: Users & Roles

This topic lists the possible issues about users, roles, and access that you may encounter on Zilliz Cloud and the corresponding solution.

## Contents

- [Can I leave my organization?](#can-i-leave-my-organization)
- [How can I edit my organization name?](#how-can-i-edit-my-organization-name)
- [How can I invite a colleague or teammate to collaborate?](#how-can-i-invite-a-colleague-or-teammate-to-collaborate)
- [Can I create a role with specific privileges or custom privilege groups?](#can-i-create-a-role-with-specific-privileges-or-custom-privilege-groups)

## FAQs

### Can I leave my organization?{#can-i-leave-my-organization}

If you are an organization member, you can freely leave the organization.

If you are an organization owner, you can only leave the organization when you are not the last owner in the organization. An organization has to have at least one owner and the only owner in the organization cannot leave it.

### How can I edit my organization name?{#how-can-i-edit-my-organization-name}

1. Select the organization.

1. Click **Settings** on the left navigation.

1. Under the **Organization Information** section on the **Organization** **Settings** Page, click **Edit**.

1. Enter the new organization name and click **Confirm**.

1. You will receive a message that your organization name has been successfully changed.

### How can I invite a colleague or teammate to collaborate?{#how-can-i-invite-a-colleague-or-teammate-to-collaborate}

<include target="saas">

If you are an organization owner, you can invite users to your organization. Refer to [Manage Platform Users](/docs/manage-platform-users) for more detailed instructions.

</include>

<include target="paas">

If you are an organization owner, you can invite users to your organization. Refer to [Manage Platform Users](/docs/byoc/manage-platform-users) for more detailed instructions.

</include>

If you are an organization member, you can contact your organization owner to invite other users.

<include target="saas">

Additionally, Zilliz Cloud also supports inviting users to projects. If you are a project admin, you can invite other project users to your project. Refer to [Manage Platform Users](/docs/manage-platform-users) for more detailed instructions.

</include>

<include target="paas">

Additionally, Zilliz Cloud also supports inviting users to projects. If you are a project admin, you can invite other project users to your project. Refer to [Manage Platform Users](/docs/byoc/manage-platform-users) for more detailed instructions.

</include>

### Can I create a role with specific privileges or custom privilege groups?{#can-i-create-a-role-with-specific-privileges-or-custom-privilege-groups}

Yes. You need to [create a support ticket](http://support.zilliz.com) first so that we can enable this feature for you. Once this feature is enabled, you can then use the SDKs to complete this task. For details, refer to [Privileges & Privilege Groups](./cluster-privileges#custom-privilege-groups).
