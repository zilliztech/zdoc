---
title: "Credits | Cloud"
slug: /credits
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Credits can be used to cover Zilliz Cloud usage charges. You may receive credits when you register for Zilliz Cloud with a work email, participate in eligible Zilliz Cloud programs or events, or receive credits from Zilliz for a proof of concept (PoC). | Cloud"
type: origin
displayed_sidebar: default
token: cloud-credits
sidebar_label: "Credits"
sidebar_position: 33
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/credits/source.md"

---

import Admonition from '@theme/Admonition';
import Procedures from '@site/src/components/Procedures';

# Credits

Credits can be used to cover Zilliz Cloud usage charges. You may receive credits when you register for Zilliz Cloud with a work email, participate in eligible Zilliz Cloud programs or events, or receive credits from Zilliz for a proof of concept (PoC).


Credits help you try Zilliz Cloud or run evaluation workloads before setting up a long-term payment method.


<Admonition type="info" title="Note">

To manage credits and payment method, you must be an **Organization Owner** or **Organization Billing Admin**.

</Admonition>

## How credits work\{#how-credits-work}

Credits are applied automatically to usage charges before other [payment methods](./payment-billing#payment-methods).

If multiple payment methods or balances are available, Zilliz Cloud applies them in the following order:

1. Credits

1. Advance Pay balance

1. Credit card or Marketplace subscription

## Credit validity\{#credit-validity}

Credits have an expiration date. Expired credits cannot be used to cover future usage charges.

To avoid losing available credits:

- Check your remaining credit balance regularly.

- Check the number of days before your credits expire.

- Use credits before they expire.

- Add a valid payment method to extend your credit validity from 30 days to 1 year.

- Contact [Zilliz Support](http://support.zilliz.com) or your account executive if you have questions about credit validity.

## Credits and payment methods\{#credits-and-payment-methods}


Credits can be used together with either a credit card,  Advance Pay balance, or a Marketplace subscription.



However, credits are not a replacement for a long-term payment method. If your credits run out or expire and no other valid payment method is available, your organization will lose access to advanced features and will become frozen.

To continue using Zilliz Cloud after credits are used, set up one of the following payment methods:

- [Credit card](./subscribe-by-adding-credit-card)

- [Advance Pay](./advance-pay)

- [AWS Marketplace subscription](./subscribe-on-aws-marketplace)

- [Google Cloud Marketplace subscription](./subscribe-on-gcp-marketplace)

- [Microsoft Marketplace subscription](./subscribe-on-azure-marketplace)

## Apply for credits\{#apply-for-credits}

If you need more credits for PoC, please [contact sales](http://zilliz.com/contact-sales) or your account executive.

## View credit balance\{#view-credit-balance}

![Billing Overview page with the Credits card showing the remaining balance](https://zdoc-images.s3.us-west-2.amazonaws.com/billing-overview-page-with-the-credits-card-showing-the-remaining-balance.png "Billing Overview page with the Credits card showing the remaining balance")

To view your credit balance:

<Procedures>

1. Navigate to your organization on Zilliz Cloud .

1. Go to **Billing**.

1. Check the **Credits** section for your remaining balance.

</Procedures>

## Monitor credit alerts\{#monitor-credit-alerts}

Zilliz Cloud provides billing alerts that help you monitor credits and payment health.

| **Metric** | **Description** | **Recommended action** |
| --- | --- | --- |
| Credit Validity (days) | Number of days before free credits expire. | Use eligible credits before expiry or contact [Zilliz sales](http://zilliz.com/contact-sales) if you need to extend the credit expiration to fully complete your PoC. |
| Remaining Credits (&#36;) | Remaining credit balance. | Add or configure another payment method before credits run out. You can contact [Zilliz sales](http://zilliz.com/contact-sales) for more PoC credits. |
