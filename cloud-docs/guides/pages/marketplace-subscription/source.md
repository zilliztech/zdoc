---
title: "Marketplace Subscription"
description: "You can subscribe to Zilliz Cloud through supported cloud marketplaces and receive Zilliz Cloud charges through your existing cloud billing account."
---

# Marketplace Subscription

You can subscribe to Zilliz Cloud through supported cloud marketplaces and receive Zilliz Cloud charges through your existing cloud billing account.

<Admonition type="info" title="Note">

To manage payment method and subscriptions, you must be an **Organization Owner** or **Organization Billing Admin**.

</Admonition>

Zilliz Cloud supports subscriptions through the following marketplaces:

- AWS Marketplace

- Google Cloud Marketplace

- Microsoft Marketplace

## Subscription options

Each marketplace may support multiple subscription options:

<include target="saas">

- Marketplace Free trial

</include>

- Marketplace Public offer

- Marketplace Private offer

The following table compares the subscription options.

<include target="saas">

| **Subscription option** | **Description** | **Best for** | **Commercial terms** | **Availability** |
| --- | --- | --- | --- | --- |
| Marketplace Free Trial | A trial subscription that lets you evaluate Zilliz Cloud through a cloud marketplace before moving to a paid subscription. | Initial evaluation and short-term testing. | The trial lasts 30 days. If you start it after automatic conversion is enabled, it [converts to a paid subscription](./subscribe-on-aws-marketplace-free-trial#upgrade-to-paid-subscription) unless you cancel before the trial ends. | Available only for Zilliz Cloud **SaaS** deployments through **AWS** Marketplace. |
| Marketplace Public Offer | The standard Zilliz Cloud listing available on a cloud marketplace. | Self-service subscription with standard pricing and terms. | Uses the public pricing, contract terms, and billing rules shown on the marketplace listing page. | Available only for Zilliz Cloud **SaaS** deployments through **AWS, Google Cloud, Mircosoft** Marketplace. |
| Marketplace Private Offer | A custom offer created by Zilliz for your organization. | Enterprise procurement, discounts, committed spend, custom terms, or BYOC purchases. | Can include negotiated pricing, custom contract duration, payment schedule, and other commercial terms. | Available for both Zilliz Cloud **SaaS** and **BYOC** deployments through **AWS, Google Cloud, Mircosoft** Marketplace. |

</include>

<include target="paas">

| **Subscription option** | **Description** | **Best for** | **Commercial terms** | **Availability** |
| --- | --- | --- | --- | --- |
| Marketplace Public Offer | The standard Zilliz Cloud listing available on a cloud marketplace. | Self-service subscription with standard pricing and terms. | Uses the public pricing, contract terms, and billing rules shown on the marketplace listing page. | Available only for Zilliz Cloud **SaaS** deployments through **AWS, Google Cloud, Mircosoft** Marketplace. |
| Marketplace Private Offer | A custom offer created by Zilliz for your organization. | Enterprise procurement, discounts, committed spend, custom terms, or BYOC purchases. | Can include negotiated pricing, custom contract duration, payment schedule, and other commercial terms. | Available for both Zilliz Cloud **SaaS** and **BYOC** deployments through **AWS, Google Cloud, Mircosoft** Marketplace. |

</include>

<include target="saas">

<Admonition type="info" title="Note">

An AWS Marketplace Free Trial is started and managed through AWS Marketplace. After automatic conversion, AWS Marketplace bills you for usage at the paid rates shown in the offer. This option is suitable for teams that want procurement and billing through AWS Marketplace.

A Zilliz Cloud Free Trial is started directly from the Zilliz Cloud console and is managed within Zilliz Cloud. After the trial, you can choose to add a [credit card](./subscribe-by-adding-credit-card), a [marketplace subscription](./marketplace-subscription), or [advance pay](./advance-pay) as the payment method. This option is suitable for users who want to try Zilliz Cloud directly before setting up external billing.

</Admonition>

</include>

## Considerations

A Marketplace subscription is only a payment method. It does not determine the cloud provider where you create projects, clusters, and relevant resources. For example, after subscribing through AWS Marketplace, you can still create Zilliz Cloud projects and clusters on AWS, Google Cloud, or Azure, as long as the selected cloud provider and region are supported.

<DocCardList />
