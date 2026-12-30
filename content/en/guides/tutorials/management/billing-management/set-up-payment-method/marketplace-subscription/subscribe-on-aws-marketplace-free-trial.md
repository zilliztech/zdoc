---
title: "Subscribe to a Free Trial on AWS Marketplace | Cloud"
slug: /subscribe-on-aws-marketplace-free-trial
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "This guide provides a step-by-step walkthrough of the subscription process. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-subscribe-on-aws-marketplace-free-trial
sidebar_label: "AWS Marketplace (Free Trial)"
sidebar_position: 13
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/subscribe-on-aws-marketplace-free-trial/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# Subscribe to a Free Trial on AWS Marketplace

This guide provides a step-by-step walkthrough of the subscription process.

## Before you start\{#before-you-start}

- If you start your trial after automatic conversion is enabled, it converts to a paid subscription when the trial ends unless you cancel before then. Review the paid pricing terms before subscribing. If you cancel during the trial, you won't be charged for trial usage.

- To subscribe through a [private offer](./subscribe-on-aws-marketplace-private-offer), contact Zilliz. You must accept the offer separately. It does not apply automatically when the trial ends.

- Ensure you have an AWS Marketplace account.

- Set your AWS Buyer ID's default payment method to the Invoicing Plan. [Learn how to change your default payment method](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/manage-payment-method.html).

- If your AWS account is part of an organization, you need to have permissions such as the `AWSMarketplaceManageSubscriptions` managed policy to make purchases.

## Subscribe to a free trial\{#subscribe-to-a-free-trial}

Visit [AWS Marketplace](https://aws.amazon.com/marketplace) and start subscribing to Zilliz Cloud as follows:

<Supademo id="cmpf98x1j009u0l0jk5t2s6j3" title=""  />

<Procedures>

1. Search for **Zilliz Cloud** in the search box, then click **Milvus Serving Cluster, Zilliz Cloud (Pay-as-you-go)**.

    Or you can directly visit [this page](https://aws.amazon.com/marketplace/pp/prodview-iqbidum7feuio?trk=8d276e92-b310-40ce-908f-23a198ca7ffc&sc_channel=el&source=zilliz).

    ![CGffbQ9Jro826Rxupwvc42Vmn1c](https://zdoc-images.s3.us-west-2.amazonaws.com/cgffbq9jro826rxupwvc42vmn1c.png "CGffbQ9Jro826Rxupwvc42Vmn1c")

1. Click **Try for free**.

    The free trial lasts 30 days. If you start your trial after automatic conversion is enabled, your subscription continues at the paid rates shown in the offer unless you cancel before the trial ends.

    ![KCGqbey5monHEdxTouNcJkIVneg](https://zdoc-images.s3.us-west-2.amazonaws.com/kcgqbey5monhedxtouncjkivneg.png "KCGqbey5monHEdxTouNcJkIVneg")

1. Review the trial duration and paid pricing terms, then scroll down and click **Subscribe**.

    ![PllVbyXrMo9ydWxOG2DcjHkZnGf](https://zdoc-images.s3.us-west-2.amazonaws.com/pllvbyxrmo9ydwxog2dcjhkzngf.png "PllVbyXrMo9ydWxOG2DcjHkZnGf")

1. Follow the prompt to **Set up your account** on Zilliz Cloud.

    ![set-up-account](https://zdoc-images.s3.us-west-2.amazonaws.com/set-up-account.png "set-up-account")

1. In the new tab, complete your subscription.

    1. If you already have a Zilliz Cloud account, simply log in. If not, choose a [sign-up option](./register-with-zilliz-cloud) and follow the process. Ensure all query strings in the URL are retained to link your AWS identity to your Zilliz Cloud account.

        <Admonition type="info" title="Notes">

        AWS Marketplace uses query strings in the URL to pass your identity information to Zilliz Cloud. Any sign-up failures may result in the loss of these query strings. As a result, Zilliz Cloud may fail to associate your AWS identity with your account registered with us. If this happens, simply return to AWS Marketplace and click <b>Set up your account</b> again.

        </Admonition>

    1. Link your subscription to an existing Zilliz Cloud organization.

        ![aws-marketplace-dialog](https://zdoc-images.s3.us-west-2.amazonaws.com/aws-marketplace-dialog.png "aws-marketplace-dialog")

    1. Complete authorization.

1. Go to **Billing** and verify that your AWS Marketplace free trial subscription is your payment method. During the trial, a `Free Trial` tag appears next to **AWS Marketplace Subscription** on the **Billing Overview** page.

    ![aws-marketplace-success](https://zdoc-images.s3.us-west-2.amazonaws.com/aws-marketplace-success.png "aws-marketplace-success")

    You can also view trial details in the banner at the top of the page.

    ![Free trial details in the Zilliz Cloud banner](https://zdoc-images.s3.us-west-2.amazonaws.com/ojtzbgmhaokoc7xlpqsceytdn0c.png "OJtZbGmhAoKOC7xlpQsceYtDn0c")

</Procedures>

<Admonition type="info" title="Note">

When your AWS Marketplace free trial starts, your Zilliz Cloud organization receives &#36;400 USD in credits. The credits are valid for 14 days.

</Admonition>

## Automatic conversion to a paid subscription\{#upgrade-to-paid-subscription}

If you start your AWS Marketplace free trial after automatic conversion is enabled, it converts to a paid subscription after 30 days unless you cancel before the trial ends. Usage after the trial ends is billed at the rates shown on the [Pricing](https://zilliz.com/pricing) page. You don't need to subscribe again or relink your Zilliz Cloud organization.

## Cancel free trial subscription\{#cancel-free-trial-subscription}

To avoid charges after the trial, cancel your subscription before the trial ends. If you cancel during the trial, you won't be charged for trial usage.

<Admonition type="info" title="Note">

After you cancel the subscription, your organization loses access to advanced Zilliz Cloud features. If your organization has no remaining credits, or if all credits have expired, it is frozen immediately.

</Admonition>

<Procedures>

1. Sign in to the AWS account that subscribed to the offer.

1. Open the AWS Marketplace console and go to **Manage subscriptions**.

1. Find your Zilliz Cloud subscription and click on the agreement ID.

1. Under **Agreement**, open the **Actions** list and choose **Cancel subscription**.

1. In the **Cancel subscription** dialog box, enter **confirm**, then choose **Yes, cancel subscription**.

</Procedures>

For details, refer to [Canceling product subscriptions](https://docs.aws.amazon.com/marketplace/latest/buyerguide/cancel-subscription.html).

## FAQ\{#faq}

**Will the AWS Marketplace Free Trial be automatically upgraded when it expires?**

Yes. If you start your trial after automatic conversion is enabled, your subscription continues at the offer's paid rates when the trial ends unless you cancel before then.

**Will I receive notifications when the AWS Marketplace Free Trial is expiring soon?**

Yes. AWS Marketplace sends reminder emails 3 days and 1 day before the 30-day trial ends. Each email explains how to cancel and goes to the email address associated with the AWS account that started the trial.

**How can I avoid charges after the free trial?**

Cancel your subscription before the trial ends. If you cancel during the trial, you won't be charged for trial usage.

**Can my free trial automatically convert to a private offer?**

No. Contact Zilliz and accept the private offer separately. For details, see [Subscribe to a Private Offer on AWS Marketplace](./subscribe-on-aws-marketplace-private-offer).

**What I can do if there is no organization available when linking a marketplace subscription to Zilliz Cloud?**

There could be several reasons.

- **Insufficient permissions**

    This can happen when you do not have sufficient privileges. You will see an **"Insufficient Permissions"** tag next to the unavailable organization.

    ![insufficient-permission-subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/insufficient-permission-subscription.png "insufficient-permission-subscription")

    To link an organization with a marketplace subscription, you must be an **Organization Owner** or an **Organization Billing Admin**. But if you are only an Organization Member, you do not have the required permissions. Please contact the organization owner for assistance.

- **All organizations have already been successfully linked to a Marketplace subscription**

    This can happen when all your organizations are already linked to Marketplace subscriptions. You will see a **"Marketplace Linked"** tag next to the unavailable organization.

    ![marketplace-already-linked-subscription](https://zdoc-images.s3.us-west-2.amazonaws.com/marketplace-already-linked-subscription.png "marketplace-already-linked-subscription")

    In this case,

    - If you need to update an existing marketplace subscription, please unlink the current subscription of the organization first and then set up a new subscription.

    - If you need multiple organizations for different Marketplace subscription, you can [create an organization](./organization-settings#create-an-organization).

- **No organizations in the list**

    - This can happen if your account has been closed or if you have left all organizations. Your UI will be similar to the following.

    ![no-organization-during-subcription](https://zdoc-images.s3.us-west-2.amazonaws.com/no-organization-during-subcription.png "no-organization-during-subcription")

    In this case, you can:

    - [Create a new organization](./organization-settings#create-an-organization).

    - Ask other users to [invite](./manage-platform-users#invite-organization-members) you to their organizations and grant you the role of an Organization Owner.
