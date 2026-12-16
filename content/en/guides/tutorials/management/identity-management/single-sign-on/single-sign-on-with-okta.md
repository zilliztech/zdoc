---
title: "Okta (SAML 2.0) | Cloud"
slug: /single-sign-on-with-okta
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "This topic describes how to configure single sign-on (SSO) with Okta using the SAML 2.0 protocol. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-single-sign-on-with-okta
sidebar_label: "Okta (SAML 2.0)"
sidebar_position: 43
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/single-sign-on-with-okta/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# Okta (SAML 2.0)

<FeatureNote variant="plan" titleHref="/docs/select-zilliz-cloud-service-plans">

This feature is available only with the Enterprise plan or higher, and BYOC deployments.

</FeatureNote>

This topic describes how to configure single sign-on (SSO) with Okta using the SAML 2.0 protocol.

In this guide, Zilliz Cloud acts as the Service Provider (SP) and Okta acts as the Identity Provider (IdP). The following digram illustrates the necessary steps in Zilliz Cloud and Okta Admin Console.

![KywHwe7VIhcwsAbecTpcEsL3njb](https://zdoc-images.s3.us-west-2.amazonaws.com/KywHwe7VIhcwsAbecTpcEsL3njb.png)

## Before you start\{#before-you-start}

- Your Zilliz Cloud organization has at least one <strong>Dedicated (Enterprise)</strong> cluster.

- You have admin access to the Okta Admin Console. For more information, refer to [Okta official documentation](https://help.okta.com/en-us/content/topics/security/administrators-learn-about-admins.htm).

- You are the Organization Owner in the Zilliz Cloud organization where SSO is to be configured.

## Configuration steps\{#configuration-steps}

### Step 1: Access SP details in Zilliz Cloud console\{#step-1-access-sp-details-in-zilliz-cloud-console}

As the SP, Zilliz Cloud provides the **Audience URL (SP Entity ID)** and **Single sign-on URL** required when setting up your SAML app in Okta.

<Supademo id="cme6l0vit2298h3pyu26whujs" title="Step 1: Access service provider details in Zilliz Cloud console" />

<Procedures>

1. Log in to the [Zilliz Cloud console](https://cloud.zilliz.com/login) and go to the organization for which you want to configure SSO.

1. In the left-side navigation pane, click **Settings**.

1. On the **Settings** page, find the **Single Sign-On (SSO)** section and click **Configure**.

1. In the dialog box that appears, choose **Okta (SAML 2.0)** as your IdP and protocol.

1. In the **Service Provider Details** card, copy your **Audience URL (SP Entity ID)** and **Single sign-on URL**. These values will be required in [Step 2](./single-sign-on-with-okta#step-2-create-a-saml-app-in-okta-admin-console) when creating a SAML app in Okta Admin Console.

1. Once that's done, proceed to [Step 2](./single-sign-on-with-okta#step-2-create-a-saml-app-in-okta-admin-console).

</Procedures>

### Step 2: Create a SAML app in Okta Admin Console\{#step-2-create-a-saml-app-in-okta-admin-console}

In this step, you configure Okta (the IdP) with the SP details obtained from Zilliz Cloud.

<Supademo id="cmu6born30iqzqmctmmy8ynp6" title=""  />

<Procedures>

1. Log in to the [Okta Admin console](https://login.okta.com/).

1. In the left-side navigation pane, click **Applications and Resources**.

1. Click **Create App Integration**.

1. In the dialog box that appears, select **SAML 2.0** and click **Next**.

1. For simplicity, set **App name** to **zilliz**, then click **Next**.

1. In the **General** area of the **Configure SAML** step, configure the fields below:

    - **Single sign-on URL**:

        - Paste the **Single sign-on URL** you copied from Zilliz Cloud console in [Step 1](./single-sign-on-with-okta#step-1-access-sp-details-in-zilliz-cloud-console) here.

        - Be sure to **check the box** labeled **"Use this for Recipient URL and Destination URL"** to ensure correct routing during SAML requests.

    - **Audience URI (SP Entity ID)**: Paste the **Audience URL (SP Entity ID)** you copied from Zilliz Cloud console in [Step 1](./single-sign-on-with-okta#step-1-access-sp-details-in-zilliz-cloud-console) here.

1. Click **Next**, then click **Finish**. You will be redirected to the app page.

1. Back to the **Sign On** tab of the app page,

    1. Navigate to the **Attribute statements** area, expand the **Show legacy configuration**, click **Edit** next to **Profile attribute statements**, then add an attribute statement with the following settings:

        - **Name**: Set the value to **email**.

        - **Name format**: Keep the default value **Unspecified**.

        - **Value**: Select **user.email** from the drop-down list.

    1. After, navigate to the **SAML 2.0** card, get **Metadata URL**, then click **Copy**. This will be required in Zilliz Cloud console in [Step 3](./single-sign-on-with-okta#step-3-configure-idp-settings-in-zilliz-cloud-console).

    <Admonition type="info" title="Notes">

    Alternatively, click **More details** to get the following details:

    - **Sign on URL**: Copy the URL. It will be required in Zilliz Cloud console if the **Manual** mode is selected in [Step 3](./single-sign-on-with-okta#step-3-configure-idp-settings-in-zilliz-cloud-console).

    - **Signing Certificate**: Click **Download** to save the certificate to your local computer. It will be required in Zilliz Cloud console if the **Manual** mode is selected in [Step 3](./single-sign-on-with-okta#step-3-configure-idp-settings-in-zilliz-cloud-console).

    </Admonition>

</Procedures>

### Step 3: Configure IdP settings in Zilliz Cloud console\{#step-3-configure-idp-settings-in-zilliz-cloud-console}

In this step, you provide Okta’s IdP details back to Zilliz Cloud to complete the SAML trust relationship.

<Supademo id="cmdh2wk6b2y8q6n9nilbi2d19" title="Step 2: Configure Okta Settings in Zilliz Cloud Console" />

<Procedures>

1. Go back to the [Zilliz Cloud console](https://cloud.zilliz.com/login).

1. In the **Identity Provider Details** card of the **Configure Single Sign-On (SSO)** dialog box, paste the **Metadata URL** you copied from Okta Admin Console in [Step 2](./single-sign-on-with-okta#step-2-create-a-saml-app-in-okta-admin-console).

    <Admonition type="info" title="Notes">

    Alternatively, if you select the **Manual** mode for IdP detail configuration, configure:

    - **Sign On URL**: Paste the **Sign on URL** you copied from Okta Admin Console in [Step 2](./single-sign-on-with-okta#step-2-create-a-saml-app-in-okta-admin-console) here.

    - **Signing Certificate**: Upload the certificate you downloaded from Okta Admin Console in [Step 2](./single-sign-on-with-okta#step-2-create-a-saml-app-in-okta-admin-console) here. Make sure the entire certificate content, including the lines beginning with `-----BEGIN CERTIFICATE-----` and ending with `-----END CERTIFICATE-----`, is provided.

    </Admonition>

1. Once that's done, click **Save**.

</Procedures>

## Post-configuration tasks\{#post-configuration-tasks}

### Task 1: Assign SAML app to users\{#task-1-assign-saml-app-to-users}

<Supademo id="cmdh6fi1g32hv6n9nea0dz3e4" title="Task 1: Assign SAML App to Users" />

Before users can access Zilliz Cloud through SSO, you need to assign the Okta application to them:

<Procedures>

1. On the app details page of the [Okta Admin console](https://login.okta.com/), click **Assignments**.

1. Choose **Assign** > **Assign to People**.

1. Assign the SAML app to the user and save the changes.

1. Click **Save** **and** **Go Back**.

</Procedures>

Repeat for all users as needed. See [Okta documentation](https://help.okta.com/oie/en-us/content/topics/provisioning/lcm/lcm-assign-app-groups.htm) for more.

### Task 2: Invite users to your project\{#task-2-invite-users-to-your-project}

When users log in to Zilliz Cloud via SSO for the first time, they are registered as an **Organization Member** but have no access to any project by default.

- The **Organization Owner** must invite them into the appropriate projects.

- For step-by-step instructions on how to invite users to a project, refer to [Manage Platform Users](./manage-platform-users#invite-project-members).

After being invited to a project, the **Organization** **Owner** can share the Zilliz Cloud login URL with enterprise users so they can sign in through SSO.

If you encounter any issues during the setup or testing process, contact [Zilliz support](https://zilliz.com/contact-sales).

### Task 3: (Optional) Enable SSO enforcement\{#task-3-optional-enable-sso-enforcement}

After your SSO connection is fully configured and tested, you can optionally enable **SSO enforcement** to require all organization members to log in exclusively through SSO. When enabled, members can no longer sign in using email/password or third-party accounts (Google, GitHub).

<Admonition type="warning" title="Warning">

Enabling this feature will immediately log out all members who are currently signed in with a password and block non-SSO login methods.

</Admonition>

<Supademo id="cml4tlban34cozsadvi68n666" title=""  />

For more information, refer to [Enforce SSO in Your Organization](./enforce-sso-in-your-organization).

## FAQ\{#faq}

### What role is assigned to users who log in via SSO for the first time?\{#what-role-is-assigned-to-users-who-log-in-via-sso-for-the-first-time}

New users who do not already have a Zilliz Cloud account will be automatically created upon their first SSO login. These users are assigned the **Organization Member** role by default. You can modify their roles later in the Zilliz Cloud console. For detailed steps, refer to [Manage Platform Users](./manage-platform-users#invite-project-members).

### How do users access projects after SSO login?\{#how-do-users-access-projects-after-sso-login}

After logging in via SSO, users will have **Organization Member** role by default. To access specific projects, an **Organization Owner** or **Project Admin** must invite them to projects. For detailed steps, see [Manage Platform Users](./manage-platform-users#invite-project-members).

### What happens if a user already has a Zilliz Cloud account before logging in with SSO?\{#what-happens-if-a-user-already-has-a-zilliz-cloud-account-before-logging-in-with-sso}

If the user already exists in your Zilliz Cloud organization (based on their email), they will retain their original role and permissions when logging in via SSO. The system matches users by email address and does not overwrite existing accounts.

### Can I configure multiple SSO providers for the same organization?\{#can-i-configure-multiple-sso-providers-for-the-same-organization}

Currently, each Zilliz Cloud organization supports only **one active SAML SSO configuration** at a time.
